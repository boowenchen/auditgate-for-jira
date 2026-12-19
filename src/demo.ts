import { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { type Issue, type Project, revision } from './controls';
import { exclusive, readPolicy, reviewKey } from './storage';
import { jira, JiraError } from './jira';

type Scenario = [
  title: string,
  area: string,
  tier: string,
  reviewers: number,
  impact: string,
  rollback: string,
  proof: string,
];
export const scenarios: Scenario[] = [
  [
    'Rotate acquirer token keys',
    'tokenization',
    'high',
    2,
    'Migrate 5% of card authorizations to the new vault key. Halt if declines rise 20 bps.',
    'Restore the prior vault alias and drain canary traffic.',
    'vault-canary',
  ],
  [
    'Incident · Duplicate ACH credits',
    'ach',
    'high',
    1,
    'Replay 38 settlement events after the East region timeout. Verify ledger parity by trace ID.',
    'Suspend replay and restore the checkpoint at batch 174.',
    '',
  ],
  [
    'Raise instant payout limit',
    'payouts',
    'high',
    2,
    'Increase the verified merchant ceiling to $7,500. Monitor exposure and step-up challenges.',
    '',
    'payout-sandbox',
  ],
  [
    'Route 3DS challenges to secondary ACS',
    'authentication',
    'high',
    2,
    'Fail over EU debit challenges while the primary ACS undergoes maintenance.',
    'Pin traffic to the primary ACS and expire test sessions.',
    '3ds-failover',
  ],
  [
    'Incident · Refund queue stalled',
    'refunds',
    'high',
    0,
    'Drain the retry queue in groups of 50. Reconcile reversals against the processor journal.',
    '',
    '',
  ],
  [
    'Block stale FX quotes at checkout',
    'fx',
    'medium',
    2,
    'Expire EUR quotes older than 90 seconds and request a fresh signed rate.',
    'Reinstate the 120 second window using the quotes flag.',
    'fx-expiry',
  ],
  [
    'Rebuild settlement reconciliation index',
    'ledger',
    'medium',
    2,
    'Build an online index for the nightly settlement diff and compare totals for seven business days.',
    'Drop the shadow index and restore the previous query plan.',
    '',
  ],
  [
    'Redact account suffixes in receipts',
    'privacy',
    'low',
    2,
    'Remove the last four digits from merchant notification templates for wallet payments.',
    'Restore template version 18 from the release registry.',
    'receipt-preview',
  ],
  [
    'Incident · Dispute webhook lag',
    'disputes',
    'medium',
    1,
    'Recover the disputed-charge queue after an upstream 429 burst. Cap dispatch at 40 events per second.',
    'Pause dispatch and reset the cursor to the saved offset.',
    'dispute-load',
  ],
  [
    'Tune fraud model alert threshold',
    'fraud',
    'high',
    2,
    'Raise the manual review threshold for verified subscriptions. Sample 500 decisions for drift.',
    'Restore rule set 42 and invalidate decision caches.',
    'fraud-replay',
  ],
  [
    'Add clearing holiday calendar',
    'clearing',
    'low',
    2,
    'Import the next banking calendar for SEPA clearing and verify cutoffs in CET.',
    'Revert the calendar import to the December snapshot.',
    'sepa-calendar',
  ],
  [
    'Migrate merchant statement renderer',
    'reporting',
    '',
    2,
    'Render PDF statements on the new worker pool. Compare tax subtotals with the existing renderer.',
    'Redirect jobs to the original worker pool and replay failures.',
    'pdf-diff',
  ],
];
type Seed = { id: string; key: string };
const registry = (id: string) => 'demo:' + id;
const demoBatchSize = 4;
export async function demoIssues(id: string) {
  const tracked = (await kvs.get<Seed[]>(registry(id))) ?? [];
  if (tracked.length > scenarios.length)
    throw new Error('Unexpected demo registry size. Check the tracked issues before continuing.');
  return tracked;
}
const marker = 'auditgate-demo';

function fieldsFor(project: Project, type: string, scenario: Scenario, index: number) {
  const [summary, area, tier, , impact, rollback, proof] = scenario;
  const lines = [
    impact,
    rollback && 'Rollback: ' + rollback,
    proof && 'Evidence: https://evidence.example.com/runs/' + proof,
    'AuditGate simulation. Evidence and initial reviewer identities are fictional.',
  ];
  return {
    project: { id: project.id },
    issuetype: { id: type },
    summary,
    labels: [
      marker,
      'ag-sample-' + index,
      'payments',
      area,
      summary.startsWith('Incident') ? 'incident' : 'change',
      tier && 'risk-' + tier,
    ].filter(Boolean),
    description: {
      type: 'doc',
      version: 1,
      content: lines
        .filter(Boolean)
        .map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
    },
  };
}

export function seed(project: Project) {
  return exclusive('project:' + project.id, async () => {
    const existing = await demoIssues(project.id);
    if (existing.length)
      return {
        message: `${existing.length} tracked demo issues already exist. Clean before reseeding.`,
        reconcile: existing.map((s) => s.id),
      };
    type Kind = { id: string; name: string; subtask: boolean; hierarchyLevel?: number };
    const meta = await jira<{ issueTypes: Kind[] }>(
      route`/rest/api/3/issue/createmeta/${project.id}/issuetypes?maxResults=100`,
    );
    const types = meta.issueTypes.filter((t) => !t.subtask && (t.hierarchyLevel ?? 0) === 0);
    const task = types.find((t) => /^task$/i.test(t.name)) ?? types[0];
    if (!task)
      throw new Error('A creatable standard issue type is required. Check Create Issues permission.');
    const issueUpdates = scenarios.map((s, i) => ({ fields: fieldsFor(project, task.id, s, i) }));
    // Wait for every bulk request so a failed batch cannot orphan its successful siblings.
    const batches = Array.from({ length: Math.ceil(issueUpdates.length / demoBatchSize) }, (_, i) =>
      issueUpdates.slice(i * demoBatchSize, (i + 1) * demoBatchSize),
    );
    const results = await Promise.all(
      batches.map(async (batch) => {
        try {
          return await jira<{ issues: Seed[] }>(route`/rest/api/3/issue/bulk`, 'POST', {
            issueUpdates: batch,
          });
        } catch (error) {
          return { issues: [], error };
        }
      }),
    );
    const created = results.flatMap((result) => result.issues).map(({ id, key }) => ({ id, key }));
    if (!created.length) {
      const failure = results.find((result) => 'error' in result);
      if (failure) throw failure.error;
      throw new Error('No demo issues created. Check the Jira create screen and required fields.');
    }
    // Persist exact server-issued IDs before any follow-up reads, including partial success.
    await kvs.set(registry(project.id), created);
    const saved = await jira<{ issues: Issue[] }>(route`/rest/api/3/issue/bulkfetch`, 'POST', {
      issueIdsOrKeys: created.map((s) => s.id),
      fields: ['project', 'summary', 'description', 'labels', 'attachment'],
    });
    const policyId = await readPolicy(project.id);
    const txn = kvs.transact();
    let initialized = 0;
    for (const issue of saved.issues) {
      const sample = scenarios.findIndex((s) => s[0] === issue.fields.summary);
      if (
        sample < 0 ||
        !created.some((c) => c.id === issue.id) ||
        !issue.fields.labels.includes('ag-sample-' + sample)
      )
        continue;
      const approvals = Array.from({ length: scenarios[sample][3] }, (_, i) => ({
        accountId: ['demo-risk', 'demo-operations'][i],
        at: new Date().toISOString(),
        simulated: true,
      }));
      txn.set(reviewKey(issue.id), { revision: revision(issue, policyId), approvals });
      initialized++;
    }
    if (initialized) await txn.execute();
    const partial = created.length !== scenarios.length || initialized !== created.length;
    return {
      message:
        `Created ${created.length} demo issues. Initialized ${initialized} review histories.` +
        (partial ? ' Partial setup. Check Jira field requirements, clean and retry.' : ''),
      reconcile: created.map((s) => s.id),
    };
  });
}

export function clean(project: Project) {
  return exclusive('project:' + project.id, async () => {
    const tracked = await demoIssues(project.id);
    const retained: Seed[] = [];
    const removed: string[] = [];
    for (let i = 0; i < tracked.length; i += demoBatchSize) {
      await Promise.all(
        tracked.slice(i, i + demoBatchSize).map(async (record) => {
          try {
            const issue = await jira<Issue>(route`/rest/api/3/issue/${record.id}?fields=project,labels`);
            if (
              issue.id !== record.id ||
              issue.fields.project.id !== project.id ||
              !issue.fields.labels.includes(marker)
            ) {
              retained.push(record);
              return;
            }
            await jira(route`/rest/api/3/issue/${record.id}`, 'DELETE');
          } catch (error) {
            if (!(error instanceof JiraError && error.status === 404)) {
              retained.push(record);
              return;
            }
            // Jira also returns 404 for a hidden issue. Do not purge its reviews.
            return;
          }
          removed.push(record.id);
        }),
      );
    }
    const txn = kvs.transact().set(registry(project.id), retained);
    for (const id of removed) txn.delete(reviewKey(id));
    await txn.execute();
    return {
      message: `Deleted ${removed.length} demo issues. ${retained.length} retained for retry. ${tracked.length - retained.length - removed.length} missing or inaccessible. Audit history preserved.`,
      removed,
    };
  });
}
