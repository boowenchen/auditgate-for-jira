import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';
import { evaluate, type Issue, type Project, type Reviews } from './controls';
import { current, packet } from './chain';
import { getIssue, getProject, projectIssues, requireEditor } from './jira';
import { append, exclusive, readLedger, reviewKey, reviewsFor } from './storage';
import { clean, demoIssues, seed } from './demo';

type Input = { issueKey?: string; projectKey?: string; fingerprint?: string };
type Identity = { accountId?: string; principal?: { accountId?: string } };

function actor(ctx: Identity) {
  const id = ctx?.accountId ?? ctx?.principal?.accountId;
  if (!id) throw new Error('An authenticated Jira user is required.');
  return id;
}

async function inspect(issue: Issue) {
  const [reviews, demos] = await Promise.all([
    kvs.get<Reviews>(reviewKey(issue.id)),
    demoIssues(issue.fields.project.id),
  ]);
  return evaluate(
    issue,
    reviews,
    demos.some((s) => s.id === issue.id),
  );
}

export async function audit_check_issue(input: Input) {
  const { check, attestation, integrity } = await audit_generate_packet(input);
  return { ...check, attested: !!attestation, integrity };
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
      if (check.approvals.some((a) => a.accountId === user) || check.approvals.length >= 2)
        throw new Error('This review is already recorded or both reviewers have signed.');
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

async function scan(project: Project, reconcile?: string[], removed?: string[]) {
  const { issues, truncated, scannedCount } = await projectIssues(project, reconcile);
  const visible = issues.filter((issue) => !removed?.includes(issue.id));
  const approvals = await reviewsFor(visible.map((issue) => issue.id));
  return { issues: visible, approvals, truncated, scannedCount };
}

export async function dashboard(
  project: Project,
  change?: { message: string; reconcile?: string[]; removed?: string[] },
) {
  const [ledger, demos, { issues, approvals, truncated, scannedCount }] = await Promise.all([
    readLedger(project.id),
    demoIssues(project.id),
    scan(project, change?.reconcile, change?.removed),
  ]);
  const rows = issues.map((issue, i) => {
    const check = evaluate(
      issue,
      approvals[i],
      demos.some((s) => s.id === issue.id),
    );
    const { issueKey, summary, risk, ready, missing, highRisk, demo } = check;
    return {
      issueKey,
      summary,
      risk,
      ready,
      missing,
      highRisk,
      demo,
      attested: !!current(check, ledger),
    };
  });
  const ready = rows.filter((r) => r.ready).length;
  const gaps = rows.filter((r) => r.highRisk && !r.attested);
  return {
    projectKey: project.key,
    truncated,
    scannedCount,
    score: rows.length ? Math.round((100 * ready) / rows.length) : null,
    ready,
    total: rows.length,
    attested: rows.filter((r) => r.attested).length,
    gaps,
    rows,
    integrity: ledger.status,
    demoCount: demos.length,
    message: change?.message,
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
  if (payload.operation === 'sign' || payload.operation === 'attest') {
    if (typeof payload.fingerprint !== 'string') throw new Error('Refresh before signing.');
    await update(issueKey, context, payload.operation, payload.fingerprint);
  }
  const result = await audit_generate_packet({ issueKey });
  return { packet: result, reviewed: result.check.approvals.some((a) => a.accountId === user) };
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
