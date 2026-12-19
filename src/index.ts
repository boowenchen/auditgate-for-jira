import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';
import {
  buildRemediationUpdate,
  evaluate,
  isPolicyId,
  isRiskLabel,
  POLICY_PRESETS,
  reviewerControlName,
  revision,
  type Issue,
  type PolicyId,
  type Project,
  type RemediationOptions,
  type Reviews,
} from './controls';
import { current, packet, prior } from './chain';
import {
  getIssue,
  getProject,
  projectIssues,
  requireEditor,
  requireProjectAdmin,
  updateIssue,
} from './jira';
import {
  append,
  exclusive,
  readLedger,
  readPolicy,
  reviewKey,
  reviewsFor,
  writePolicy,
} from './storage';
import { clean, demoIssues, seed } from './demo';

type Input = { issueKey?: string; projectKey?: string; fingerprint?: string };
type Identity = { accountId?: string; principal?: { accountId?: string } };

const MAX_LEDGER_ENTRIES_RETURNED = 50;

function actor(ctx: Identity) {
  const id = ctx?.accountId ?? ctx?.principal?.accountId;
  if (!id) throw new Error('An authenticated Jira user is required.');
  return id;
}

async function inspect(issue: Issue) {
  const [reviews, demos, policyId] = await Promise.all([
    kvs.get<Reviews>(reviewKey(issue.id)),
    demoIssues(issue.fields.project.id),
    readPolicy(issue.fields.project.id),
  ]);
  return evaluate(
    issue,
    reviews,
    demos.some((s) => s.id === issue.id),
    policyId,
  );
}

export async function audit_check_issue(input: Input) {
  const { check, attestation, priorAttestation, drifted, integrity } = await audit_generate_packet(input);
  return { ...check, attested: !!attestation, priorAttestation, drifted, integrity };
}

export async function audit_generate_packet({ issueKey }: Input) {
  const issue = await getIssue(issueKey);
  const [check, ledger] = await Promise.all([inspect(issue), readLedger(issue.fields.project.id)]);
  return packet(check, ledger);
}

export async function audit_verify_chain({ projectKey }: Input) {
  const project = await getProject(projectKey);
  return (await readLedger(project.id)).status;
}

async function update(
  issueKey: unknown,
  ctx: Identity,
  operation: 'sign' | 'attest',
  expected?: string,
) {
  const user = actor(ctx);
  const issue = await getIssue(issueKey);
  const project = issue.fields.project.id;
  return exclusive('project:' + project, async () => {
    await requireEditor(issue.id);
    const check = await inspect(issue);
    if (expected !== undefined && expected !== check.fingerprint)
      throw new Error('The change or its reviews have changed. Refresh before signing.');
    if (operation === 'sign') {
      if (
        check.approvals.some((a) => a.accountId === user) ||
        check.approvals.length >= check.requiredReviewers
      )
        throw new Error('This review is already recorded or all required reviewers have signed.');
      await kvs.set<Reviews>(reviewKey(issue.id), {
        revision: check.revision,
        approvals: [
          ...check.approvals,
          { accountId: user, at: new Date().toISOString(), simulated: false },
        ],
      });
      return { message: 'Review recorded.' };
    }
    if (!check.ready) throw new Error('Missing controls — ' + check.missing.join(', '));
    const ledger = await readLedger(project);
    const existing = current(check, ledger);
    if (existing) return { message: 'Already attested.', entry: existing };
    return { message: 'Attestation recorded.', entry: await append(check, user, ledger) };
  });
}

export function audit_record_attestation({ issueKey, fingerprint }: Input, context: Identity) {
  return update(issueKey, context, 'attest', fingerprint);
}

async function remediate(
  issueKey: unknown,
  ctx: Identity,
  options: RemediationOptions,
  expected?: string,
) {
  actor(ctx);
  const initial = await getIssue(issueKey);
  const project = initial.fields.project.id;
  return exclusive('project:' + project, async () => {
    // Re-fetch inside the project write lease so concurrent Jira edits cannot be clobbered.
    const freshIssue = await getIssue(issueKey);
    await requireEditor(freshIssue.id);
    const check = await inspect(freshIssue);
    if (expected !== undefined && expected !== check.fingerprint)
      throw new Error('The change or its reviews have changed. Refresh before applying remediation.');
    const { fields, update: issueUpdate, applied } = buildRemediationUpdate(freshIssue, check, options);
    await updateIssue(freshIssue.key, {
      ...(fields ? { fields } : {}),
      ...(issueUpdate ? { update: issueUpdate } : {}),
    });
    return { message: applied.join(' · '), applied };
  });
}

async function scan(project: Project, reconcile?: string[], removed?: string[]) {
  const { issues, truncated, scannedCount } = await projectIssues(project, reconcile);
  const visible = issues.filter((issue) => !removed?.includes(issue.id));
  const approvals = await reviewsFor(visible.map((issue) => issue.id));
  return { issues: visible, approvals, truncated, scannedCount };
}

const PRESET_ORDER: PolicyId[] = ['standard', 'strict', 'sandbox'];

function computeWhatIf(
  issues: Issue[],
  approvals: (Reviews | undefined)[],
  demoIds: Set<string>,
  activePolicyId: PolicyId,
  currentChecks: ReturnType<typeof evaluate>[],
  gapsCount: number,
  readyHighRiskCount: number,
  attestedCount: number,
) {
  const total = issues.length;
  const presetImpacts = PRESET_ORDER.map((presetId) => {
    const preset = POLICY_PRESETS[presetId];
    let immediateReadyCount = 0;
    let projectedReadyCount = 0;
    let projectedNewlyBlocked = 0;
    let projectedNewlyPassing = 0;
    for (let i = 0; i < issues.length; i++) {
      const issue = issues[i];
      const currentCheck = currentChecks[i];
      const isDemo = demoIds.has(issue.id);

      // 1. Honest immediate impact using stored approvals as-is (changing policy updates revision()).
      const immediate = evaluate(issue, approvals[i], isDemo, presetId);
      if (immediate.ready) immediateReadyCount++;

      // 2. Projected steady-state impact after reviewers re-sign under the candidate policy.
      const projectedReviews: Reviews | undefined =
        presetId === activePolicyId
          ? approvals[i]
          : currentCheck.approvals.length
            ? { revision: revision(issue, presetId), approvals: currentCheck.approvals }
            : undefined;
      const projected = evaluate(issue, projectedReviews, isDemo, presetId);
      if (projected.ready) projectedReadyCount++;
      if (currentCheck.ready && !projected.ready) projectedNewlyBlocked++;
      if (!currentCheck.ready && projected.ready) projectedNewlyPassing++;
    }
    return {
      id: preset.id,
      name: preset.name,
      description: preset.description,
      minReviewers: preset.minReviewers,
      minRollbackChars: preset.minRollbackChars,
      requireAttachment: preset.requireAttachment,
      immediateReadyCount,
      immediateScore: total ? Math.round((100 * immediateReadyCount) / total) : null,
      projectedReadyCount,
      projectedScore: total ? Math.round((100 * projectedReadyCount) / total) : null,
      projectedNewlyBlocked,
      projectedNewlyPassing,
      active: presetId === activePolicyId,
    };
  });

  return {
    readyHighRiskCount,
    currentExposure: gapsCount,
    projectedExposure: Math.max(0, gapsCount - readyHighRiskCount),
    projectedAttested: attestedCount + readyHighRiskCount,
    presetImpacts,
  };
}

export async function dashboard(
  project: Project,
  change?: { message: string; reconcile?: string[]; removed?: string[] },
) {
  const [ledger, demos, policyId, { issues, approvals, truncated, scannedCount }] = await Promise.all([
    readLedger(project.id),
    demoIssues(project.id),
    readPolicy(project.id),
    scan(project, change?.reconcile, change?.removed),
  ]);
  const activePreset = POLICY_PRESETS[policyId];
  const demoIds = new Set(demos.map((d) => d.id));
  const checks = issues.map((issue, i) => evaluate(issue, approvals[i], demoIds.has(issue.id), policyId));
  const checksByIssueId = new Map(checks.map((c) => [c.issueId, c]));

  const rows = checks.map((check) => {
    const { issueKey, summary, risk, ready, missing, highRisk, demo } = check;
    const isAttested = !!current(check, ledger);
    const isDrifted = !!prior(check, ledger);
    return {
      issueKey,
      summary,
      risk,
      ready,
      missing,
      highRisk,
      demo,
      attested: isAttested,
      drifted: isDrifted,
    };
  });

  const controlNames = [
    { name: reviewerControlName(activePreset.minReviewers), framework: 'SOC 2 · CC8.1' },
    { name: 'Risk tier', framework: 'Fintech change control' },
    { name: 'Rollback plan', framework: 'PCI DSS · 6.5.1' },
    { name: 'Evidence', framework: 'PCI DSS · 6.5.1 / SOC 2 · CC8.1' },
  ];
  const controlStats = controlNames.map(({ name, framework }) => {
    let passed = 0;
    let failed = 0;
    for (const check of checks) {
      const ctrl = check.controls.find((c) => c.name === name);
      if (ctrl?.pass) passed++;
      else failed++;
    }
    return { name, framework, passed, failed };
  });

  const allLedgerEntries = ledger.entries ?? [];
  const ledgerTotalEntries = allLedgerEntries.length;
  // Fail-closed redaction: only expose issueKey/actor for issues visible in the caller's Jira scan.
  const entries = [...allLedgerEntries]
    .reverse()
    .slice(0, MAX_LEDGER_ENTRIES_RETURNED)
    .map((entry) => {
      const liveCheck = checksByIssueId.get(entry.issueId);
      if (!liveCheck) {
        return {
          seq: entry.sequence,
          sequence: entry.sequence,
          issueKey: 'Restricted',
          actor: 'Restricted',
          at: entry.at,
          demo: false,
          previousHash: entry.previousHash,
          hash: entry.hash,
          isCurrent: false,
          state: 'restricted' as const,
          status: 'restricted' as const,
          restricted: true,
        };
      }
      const latestForIssue = ledger.latest.get(entry.issueId);
      const isLatestEntry = latestForIssue?.sequence === entry.sequence;
      const isCurrent =
        ledger.status.valid && isLatestEntry && liveCheck.fingerprint === entry.fingerprint;
      const state: 'current' | 'superseded' = isCurrent ? 'current' : 'superseded';
      return {
        seq: entry.sequence,
        sequence: entry.sequence,
        issueId: entry.issueId,
        issueKey: entry.issueKey,
        actor: entry.actor,
        at: entry.at,
        demo: entry.demo,
        fingerprint: entry.fingerprint,
        previousHash: entry.previousHash,
        hash: entry.hash,
        isCurrent,
        state,
        status: state,
        restricted: false,
      };
    });

  const ready = rows.filter((r) => r.ready).length;
  const attested = rows.filter((r) => r.attested).length;
  const gaps = rows.filter((r) => r.highRisk && !r.attested);
  const readyHighRiskCount = gaps.filter((r) => r.ready).length;
  const whatIfSummary = computeWhatIf(
    issues,
    approvals,
    demoIds,
    policyId,
    checks,
    gaps.length,
    readyHighRiskCount,
    attested,
  );

  return {
    projectKey: project.key,
    truncated,
    scannedCount,
    score: rows.length ? Math.round((100 * ready) / rows.length) : null,
    ready,
    total: rows.length,
    attested,
    gaps,
    rows,
    integrity: ledger.status,
    demoCount: demos.length,
    message: change?.message,
    policyId,
    policy: activePreset,
    entries,
    ledgerTotalEntries,
    controlStats,
    whatIfSummary,
  };
}
export type Dashboard = Awaited<ReturnType<typeof dashboard>>;

export async function audit_list_gaps({ projectKey }: Input) {
  const result = await dashboard(await getProject(projectKey));
  return {
    projectKey: result.projectKey,
    truncated: result.truncated,
    scannedCount: result.scannedCount,
    highRiskUnattested: result.gaps.length,
    missingEvidence: result.gaps.filter((g) => g.missing.includes('Evidence')).map((g) => g.issueKey),
    gaps: result.gaps,
    integrity: result.integrity,
  };
}

// The UI cannot supply its own actor, issue or project. Jira enforces visibility as the caller.
const resolver = new Resolver();
resolver.define('panel', async ({ context, payload }) => {
  const issueKey = context.extension.issue.key;
  const user = actor(context);
  let notice: string | undefined;
  if (payload.operation === 'sign' || payload.operation === 'attest') {
    if (typeof payload.fingerprint !== 'string') throw new Error('Refresh before signing.');
    const outcome = await update(issueKey, context, payload.operation, payload.fingerprint);
    notice = outcome.message;
  }
  const result = await audit_generate_packet({ issueKey });
  return {
    packet: result,
    reviewed: result.check.approvals.some((a) => a.accountId === user),
    notice,
  };
});
resolver.define('remediateIssue', async ({ context, payload }) => {
  const issueKey = context.extension.issue.key;
  const user = actor(context);
  if (typeof payload.fingerprint !== 'string') throw new Error('Refresh before applying remediation.');
  const options: RemediationOptions = {
    addRiskLabel: isRiskLabel(payload.addRiskLabel) ? payload.addRiskLabel : undefined,
    addRollbackTemplate: Boolean(payload.addRollbackTemplate),
    addEvidenceTemplate: Boolean(payload.addEvidenceTemplate),
  };
  const outcome = await remediate(issueKey, context, options, payload.fingerprint);
  const result = await audit_generate_packet({ issueKey });
  return {
    packet: result,
    reviewed: result.check.approvals.some((a) => a.accountId === user),
    notice: outcome.message,
    applied: outcome.applied,
  };
});
resolver.define('savePolicy', async ({ context, payload }) => {
  actor(context);
  const policyId = payload.policyId;
  if (!isPolicyId(policyId)) throw new Error('Unsupported policy preset.');
  const project = await getProject(context.extension.project.key);
  await exclusive('project:' + project.id, async () => {
    await requireProjectAdmin(project.id);
    await writePolicy(project.id, policyId);
  });
  return dashboard(project, {
    message: `Project policy updated to ${POLICY_PRESETS[policyId].name}.`,
  });
});
resolver.define('room', async ({ context, payload }) => {
  actor(context);
  const started = Date.now();
  const operation =
    payload.operation === 'seed' || payload.operation === 'clean' ? payload.operation : 'refresh';
  const project = await getProject(context.extension.project.key);
  const change =
    operation === 'seed'
      ? await seed(project)
      : operation === 'clean'
        ? await clean(project)
        : undefined;
  const result = await dashboard(project, change);
  console.info(`AuditGate room ${operation} completed in ${Date.now() - started} ms`);
  return result;
});
export const handler = resolver.getDefinitions();
