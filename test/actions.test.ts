import { beforeEach, describe, it, expect, vi } from 'vitest';
import { kvs } from '@forge/kvs';
import { projectIssues } from '../src/jira';
import type { Issue } from '../src/controls';
import type { Packet } from '../src/chain';
import {
  audit_check_issue,
  audit_generate_packet,
  audit_list_gaps,
  audit_record_attestation,
  audit_verify_chain,
  handler,
  type Dashboard,
} from '../src/index';

const { store, requestJira } = vi.hoisted(() => ({
  store: new Map<string, unknown>(),
  requestJira: vi.fn(),
}));
vi.mock('@forge/api', () => ({
  default: { asUser: () => ({ requestJira }) },
  route: (strings: TemplateStringsArray, ...values: string[]) => String.raw({ raw: strings }, ...values),
}));
vi.mock('@forge/kvs', () => ({
  kvs: {
    get: async (k: string) => structuredClone(store.get(k)),
    set: async (k: string, value: unknown, options?: { keyPolicy?: string }) => {
      if (options?.keyPolicy === 'FAIL_IF_EXISTS' && store.has(k)) throw new Error('Collision');
      store.set(k, structuredClone(value));
    },
    delete: async (k: string) => store.delete(k),
    batchGet: async (items: { key: string }[]) => {
      expect(items.length).toBeLessThanOrEqual(25);
      return {
        successfulKeys: items
          .filter((i) => store.has(i.key))
          .reverse()
          .map((i) => ({ ...i, value: structuredClone(store.get(i.key)) })),
        failedKeys: items
          .filter((i) => !store.has(i.key))
          .map((i) => ({ ...i, error: { code: 'KEY_NOT_FOUND' } })),
      };
    },
    transact: () => {
      const pending = new Map<string, unknown>();
      return {
        set(k: string, v: unknown) {
          pending.set(k, v);
          return this;
        },
        delete(k: string) {
          pending.set(k, undefined);
          return this;
        },
        async execute() {
          expect(pending.size).toBeLessThanOrEqual(25);
          for (const [k, v] of pending)
            if (v === undefined) store.delete(k);
            else store.set(k, structuredClone(v));
        },
      };
    },
  },
}));

const project = { key: 'PAY', id: '101' };
const actor = { accountId: 'reviewer-1' };
const input = { issueKey: 'PAY-1' };
const scope = { projectKey: 'PAY' };
const issues = new Map<string, Issue>();
const issue = () => issues.get('1')!;
let canEdit = true;
let canAdmin = true;
let canBrowse = true;
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => structuredClone(body),
});
beforeEach(() => {
  canEdit = canAdmin = canBrowse = true;
  store.clear();
  issues.clear();
  issues.set('1', {
    id: '1',
    key: 'PAY-1',
    fields: {
      summary: 'Payout migration',
      labels: ['risk-high', 'auditgate-demo'],
      project,
      description: 'Rollback: Restore the prior worker pool\nEvidence: https://example.org/run',
    },
  });
  requestJira
    .mockReset()
    .mockImplementation(async (path: string, init: { method: string; body?: string }) => {
      const url = path.split('?')[0].replace('/rest/api/3/', '');
      const body = JSON.parse(init.body ?? '{}');
      if (!canBrowse) return response({ errorMessages: ['Denied'] }, 403);
      if (url === 'project/PAY') return response(project);
      if (url === 'mypermissions')
        return response({
          permissions: {
            EDIT_ISSUES: { havePermission: canEdit },
            ADMINISTER_PROJECTS: { havePermission: canAdmin },
          },
        });
      if (url === 'issue/createmeta/101/issuetypes')
        return response({ issueTypes: [{ name: 'Task', id: '3', subtask: false }] });
      if (url === 'issue/bulk') {
        const created = body.issueUpdates.map(({ fields }: { fields: Issue['fields'] }) => {
          const id = String(issues.size + 1);
          const key = 'PAY-' + id;
          issues.set(id, { id, key, fields: { ...fields, project } });
          return { id, key };
        });
        return response({ issues: created, errors: [] }, 201);
      }
      if (url === 'issue/bulkfetch')
        return response({ issues: body.issueIdsOrKeys.map((id: string) => issues.get(id)).reverse() });
      if (url === 'search/jql') {
        expect(body.jql).toBe('project = 101 ORDER BY updated DESC');
        expect(body.maxResults).toBe(50);
        expect(body.nextPageToken).toBeUndefined();
        const all = [...issues.values()];
        return response({
          issues: all.slice(0, body.maxResults),
          nextPageToken: all.length > body.maxResults ? 'next' : undefined,
        });
      }
      if (url.startsWith('issue/')) {
        const id = url.slice(6).replace('PAY-', '');
        if (!issues.has(id)) return response({ errorMessages: ['Missing'] }, 404);
        if (init.method === 'DELETE') {
          issues.delete(id);
          return response(null, 204);
        }
        if (init.method === 'PUT') {
          const existing = issues.get(id)!;
          const nextLabels = [...existing.fields.labels];
          for (const op of (body.update?.labels ?? []) as { add?: string }[]) {
            if (op.add && !nextLabels.includes(op.add)) nextLabels.push(op.add);
          }
          issues.set(id, {
            ...existing,
            fields: {
              ...existing.fields,
              ...(body.fields ?? {}),
              ...(body.update?.labels ? { labels: nextLabels } : {}),
            },
          });
          return response(null, 204);
        }
        return response(issues.get(id));
      }
      throw new Error('Unexpected Jira request ' + path);
    });
});

function ui<T>(
  functionKey: string,
  operation: string,
  user = actor.accountId,
  fingerprint?: string,
  extra: Record<string, unknown> = {},
) {
  return handler(
    {
      call: {
        functionKey,
        payload: { operation, fingerprint, accountId: 'spoof', issueKey: 'PAY-999', ...extra },
      },
      context: { extension: { project, issue: { key: input.issueKey } } },
    },
    { principal: { accountId: user } },
  ) as Promise<T>;
}
const room = (operation = 'refresh') => ui<Dashboard>('room', operation);
const sign = async (user: string) =>
  ui<{ packet: Packet }>('panel', 'sign', user, (await audit_check_issue(input)).fingerprint);
async function reviewed() {
  await sign(actor.accountId);
  await sign('reviewer-2');
}

describe('bounded project scans', () => {
  it('stops after one short page with a nextPageToken and reports the actual scan size', async () => {
    requestJira.mockResolvedValueOnce(response({ issues: [issue()], nextPageToken: 'more' }));
    expect(await projectIssues(project, ['1'])).toEqual({
      issues: [issue()],
      truncated: true,
      scannedCount: 1,
    });
    expect(requestJira).toHaveBeenCalledTimes(1);
    const [path, init] = requestJira.mock.calls[0];
    expect(path).toBe('/rest/api/3/search/jql');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      jql: 'project = 101 ORDER BY updated DESC',
      maxResults: 50,
      fields: ['project', 'summary', 'description', 'labels', 'attachment'],
      reconcileIssues: [1],
    });
  });

  it('flags an incomplete search even when Jira omits the continuation token', async () => {
    requestJira.mockResolvedValueOnce(response({ issues: [], isLast: false }));
    expect(await projectIssues(project)).toEqual({ issues: [], scannedCount: 0, truncated: true });
    expect(requestJira).toHaveBeenCalledTimes(1);
  });

  it('limits Control Room and gap counts to one page on a 10,000-issue project', async () => {
    for (let i = 2; i <= 10000; i++)
      issues.set(String(i), { ...issue(), id: String(i), key: 'PAY-' + i });
    const reads = vi.spyOn(kvs, 'batchGet');
    try {
      expect(await room()).toMatchObject({ scannedCount: 50, total: 50, truncated: true });
      expect(reads).toHaveBeenCalledTimes(2);
      expect(requestJira).toHaveBeenCalledTimes(2); // Project lookup and search
      expect(await audit_list_gaps(scope)).toMatchObject({
        scannedCount: 50,
        highRiskUnattested: 50,
        truncated: true,
      });
      expect(requestJira).toHaveBeenCalledTimes(4);
    } finally {
      reads.mockRestore();
    }
  });

  it('stops scheduling ledger reads when the verification budget expires', async () => {
    store.set('head:101', { count: 101, hash: 'unverified' });
    const clock = vi
      .spyOn(Date, 'now')
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(1)
      .mockReturnValue(4000);
    const reads = vi.spyOn(kvs, 'batchGet');
    try {
      await expect(audit_verify_chain(scope)).rejects.toThrow('time budget');
      expect(reads).toHaveBeenCalledTimes(4);
    } finally {
      clock.mockRestore();
      reads.mockRestore();
    }
  });
});

describe('shared actions and UI resolvers', () => {
  it('checks Jira as the caller, records two distinct reviewers and rejects stale UI submissions', async () => {
    const before = await audit_check_issue(input);
    expect(before.ready).toBe(false);
    expect(before.demo).toBe(false);
    await expect(audit_record_attestation(input, actor)).rejects.toThrow('Missing controls');
    const { packet } = await sign(actor.accountId);
    expect(packet.check.approvals[0].accountId).toBe(actor.accountId);
    await expect(sign(actor.accountId)).rejects.toThrow('already recorded');
    await expect(ui('panel', 'sign', 'second', before.fingerprint)).rejects.toThrow('Refresh');
    await sign('second');
    expect((await audit_check_issue(input)).ready).toBe(true);
    expect((await room()).score).toBe(100);
  });
  it('executes all five tools and deduplicates retries', async () => {
    await reviewed();
    expect((await audit_list_gaps(scope)).gaps.map((i) => i.issueKey)).toEqual(['PAY-1']);
    await audit_record_attestation(input, actor);
    const retry = await audit_record_attestation(input, actor);
    expect(retry.message).toContain('Already');
    const check = await audit_check_issue(input);
    expect(check.attested).toBe(true);
    expect((await audit_list_gaps(scope)).gaps).toEqual([]);
    const packet = await audit_generate_packet(input);
    expect(packet.attestation?.actor).toBe(actor.accountId);
    expect(await audit_verify_chain(scope)).toMatchObject({
      valid: true,
      count: 1,
      headHash: packet.attestation?.hash,
    });
    issue().fields.summary = 'Modified';
    expect((await audit_generate_packet(input)).attestation).toBeNull();
    expect((await audit_list_gaps(scope)).highRiskUnattested).toBe(1);
  });
  it('rejects unauthorized reads, writes and malformed inputs', async () => {
    await expect(audit_list_gaps({ projectKey: 'PAY OR 1=1' })).rejects.toThrow('Invalid');
    await expect(audit_check_issue({ issueKey: '../PAY-1' })).rejects.toThrow('Invalid');
    await expect(audit_record_attestation(input, {})).rejects.toThrow('authenticated');
    expect(requestJira).not.toHaveBeenCalled();
    canEdit = false;
    await expect(sign('reader')).rejects.toThrow('Edit Issues');
    await expect(audit_record_attestation(input, actor)).rejects.toThrow('Edit Issues');
    canBrowse = false;
    await expect(audit_verify_chain(scope)).rejects.toThrow('403');
    expect(store.size).toBe(0);
  });
  it('blocks the MCP write if the fingerprint changed after confirmation', async () => {
    await reviewed();
    await expect(audit_record_attestation({ ...input, fingerprint: 'stale' }, actor)).rejects.toThrow(
      'Refresh',
    );
    expect((await audit_verify_chain(scope)).count).toBe(0);
  });
  it('never overwrites a concurrent write lease', async () => {
    store.set('lock:project:101', true);
    await expect(audit_record_attestation(input, actor)).rejects.toThrow('in progress');
    expect(store.get('lock:project:101')).toBe(true);
  });
  it('recomputes all entries on reads and refuses to extend corrupted history', async () => {
    await reviewed();
    await audit_record_attestation(input, actor);
    const entry = store.get('entry:101:1') as object;
    store.set('entry:101:1', { ...entry, actor: 'tampered' });
    expect((await room()).integrity).toMatchObject({ valid: false, brokenAt: 1 });
    await expect(audit_record_attestation(input, actor)).rejects.toThrow('verification failed');
    store.delete('head:101');
    expect((await audit_verify_chain(scope)).valid).toBe(false);
  });
});

describe('demo lifecycle', () => {
  it('refuses an oversized registry before starting any Jira cleanup', async () => {
    store.set('demo:101', Array(13).fill({ id: '1', key: 'PAY-1' }));
    await expect(room('clean')).rejects.toThrow('registry size');
    expect(requestJira).toHaveBeenCalledTimes(1); // Project lookup only
    expect(issues.size).toBe(1);
  });

  it('keeps successful batches tracked when one parallel create fails', async () => {
    const jira = requestJira.getMockImplementation()!;
    let batches = 0;
    requestJira.mockImplementation(async (path, init) => {
      if (path === '/rest/api/3/issue/bulk') {
        const batch = ++batches;
        await Promise.resolve();
        expect(batches).toBe(3);
        if (batch === 2) return response({ errorMessages: ['Failed batch'] }, 400);
      }
      return jira(path, init);
    });
    const data = await room('seed');
    expect(data.demoCount).toBe(8);
    expect(data.message).toContain('Partial setup');
    expect((await room('clean')).demoCount).toBe(0);
    expect([...issues.keys()]).toEqual(['1']);
  });

  it('creates all 12 once, shows gaps, attests a passing change and cleans only tracked IDs', async () => {
    issues.clear();
    expect((await room()).score).toBeNull();
    const data = await room('seed');
    const creates = requestJira.mock.calls.filter(([path]) => path === '/rest/api/3/issue/bulk');
    expect(creates.map(([, init]) => JSON.parse(init.body).issueUpdates.length)).toEqual([4, 4, 4]);
    expect(data).toMatchObject({
      demoCount: 12,
      total: 12,
      scannedCount: 12,
      truncated: false,
      ready: 6,
      score: 50,
      attested: 0,
    });
    expect(data.gaps).toHaveLength(6);
    expect((await audit_list_gaps(scope)).missingEvidence).toEqual(['PAY-2', 'PAY-5']);
    expect(data.gaps.filter((g) => g.missing.includes('Evidence'))).toHaveLength(2);
    expect((await room('seed')).total).toBe(12);
    const ready = await audit_check_issue(input);
    expect(ready.demo).toBe(true);
    const result = await ui<{ packet: Packet }>('panel', 'attest', 'judge', ready.fingerprint);
    expect(result.packet.attestation).toMatchObject({ actor: 'judge', demo: true });
    expect((await room()).gaps).toHaveLength(5);
    issues.set('90', { ...issue(), id: '90', key: 'PAY-90' });
    const clean = await room('clean');
    expect(clean).toMatchObject({
      demoCount: 0,
      total: 1,
      attested: 0,
      integrity: { valid: true, count: 1 },
    });
    expect([...issues.keys()]).toEqual(['90']);
    expect((await room('clean')).total).toBe(1);
  });
  it('verifies two persisted entries in sequence even with unordered batch reads', async () => {
    issues.clear();
    await room('seed');
    await audit_record_attestation(input, actor);
    await audit_record_attestation({ issueKey: 'PAY-4' }, actor);
    const first = await audit_generate_packet(input);
    const second = await audit_generate_packet({ issueKey: 'PAY-4' });
    expect(second.attestation?.previousHash).toBe(first.attestation?.hash);
    expect(second.integrity).toMatchObject({
      valid: true,
      count: 2,
      headHash: second.attestation?.hash,
    });
    store.delete('entry:101:1');
    expect(await audit_verify_chain(scope)).toMatchObject({ valid: false, brokenAt: 1 });
  });
  it('skips moved or unmarked issues and supports cleanup retry', async () => {
    await room('seed');
    issues.get('2')!.fields.labels = [];
    issues.get('3')!.fields.project = { id: '999', key: 'OTHER' };
    expect((await room('clean')).demoCount).toBe(2);
    expect([...issues.keys()]).toEqual(['1', '2', '3']);
    expect((await room('clean')).demoCount).toBe(2);
  });
});

describe('v2.2 ledger explorer, drift, policy presets, what-if and remediation', () => {
  it('redacts restricted or invisible issues in ledger entries while preserving chain hash fields', async () => {
    await reviewed();
    const first = await audit_record_attestation(input, actor);
    expect((await room()).entries).toEqual([
      expect.objectContaining({
        seq: 1,
        sequence: 1,
        issueKey: 'PAY-1',
        actor: actor.accountId,
        isCurrent: true,
        state: 'current',
        restricted: false,
      }),
    ]);

    issue().fields.summary = 'Edited after attestation #1';
    const driftedCheck = await audit_check_issue(input);
    expect(driftedCheck.attested).toBe(false);
    expect(driftedCheck.drifted).toBe(true);
    expect(driftedCheck.priorAttestation).toEqual(first.entry);

    const driftedRoom = await room();
    expect(driftedRoom.rows[0].drifted).toBe(true);
    expect(driftedRoom.entries[0]).toMatchObject({
      seq: 1,
      isCurrent: false,
      state: 'superseded',
      restricted: false,
    });

    await reviewed();
    await audit_record_attestation(input, actor);
    const reattestedRoom = await room();
    expect(reattestedRoom.entries.map((e) => [e.seq, e.state])).toEqual([
      [2, 'current'],
      [1, 'superseded'],
    ]);

    // Caller without visibility into PAY-1 (empty visible JQL result) sees redacted entries only.
    issues.clear();
    const redactedRoom = await room();
    expect(redactedRoom.ledgerTotalEntries).toBe(2);
    for (const entry of redactedRoom.entries) {
      expect(entry.issueKey).toBe('Restricted');
      expect(entry.actor).toBe('Restricted');
      expect(entry.state).toBe('restricted');
      expect(entry.restricted).toBe(true);
      expect('issueId' in entry).toBe(false);
      expect('fingerprint' in entry).toBe(false);
      expect(entry.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(entry.previousHash).toMatch(/^[a-f0-9]{64}$/);
      expect(entry.at).toBeTruthy();
    }
  });

  it('caps dashboard ledger entries to the latest 50 blocks and reports ledgerTotalEntries', async () => {
    const { createEntry, empty } = await import('../src/chain');
    const { evaluate } = await import('../src/controls');
    const readyCheck = evaluate(
      issue(),
      {
        revision: (await audit_check_issue(input)).revision,
        approvals: [
          { accountId: 'a', at: '2026-12-14T00:00:00Z', simulated: false },
          { accountId: 'b', at: '2026-12-14T00:00:00Z', simulated: false },
        ],
      },
      false,
    );
    let head = empty;
    for (let seq = 1; seq <= 55; seq++) {
      const entry = createEntry(readyCheck, 'editor', head, `2026-12-14T00:00:${String(seq % 60).padStart(2, '0')}Z`);
      store.set(`entry:101:${seq}`, entry);
      head = { count: seq, hash: entry.hash };
    }
    store.set('head:101', head);

    const data = await room();
    expect(data.integrity.valid).toBe(true);
    expect(data.ledgerTotalEntries).toBe(55);
    expect(data.entries).toHaveLength(50);
    expect(data.entries[0].seq).toBe(55);
    expect(data.entries[49].seq).toBe(6);
  });

  it('computes controlStats and separates immediate vs projected post-reapproval what-if impacts', async () => {
    issues.clear();
    const data = await room('seed');
    expect(data.policyId).toBe('standard');
    expect(data.controlStats).toHaveLength(4);
    for (const stat of data.controlStats) {
      expect(stat.passed + stat.failed).toBe(12);
    }
    expect(data.whatIfSummary.currentExposure).toBe(6);
    expect(data.whatIfSummary.readyHighRiskCount).toBe(3);
    expect(data.whatIfSummary.projectedExposure).toBe(3);

    const standardImpact = data.whatIfSummary.presetImpacts.find((p) => p.id === 'standard')!;
    const strictImpact = data.whatIfSummary.presetImpacts.find((p) => p.id === 'strict')!;
    const sandboxImpact = data.whatIfSummary.presetImpacts.find((p) => p.id === 'sandbox')!;
    expect(standardImpact.immediateReadyCount).toBe(6);
    expect(standardImpact.projectedReadyCount).toBe(6);
    expect(strictImpact.immediateReadyCount).toBe(0);
    expect(strictImpact.projectedReadyCount).toBe(0);
    expect(strictImpact.projectedNewlyBlocked).toBe(6);
    expect(sandboxImpact.immediateReadyCount).toBe(0);
    expect(sandboxImpact.projectedReadyCount).toBeGreaterThan(data.ready);
    expect(sandboxImpact.projectedNewlyPassing).toBeGreaterThan(0);
  });

  it('requires ADMINISTER_PROJECTS for savePolicy and updates policy-aware control stats', async () => {
    // Ordinary editor (EDIT_ISSUES=true, ADMINISTER_PROJECTS=false) must be denied.
    canEdit = true;
    canAdmin = false;
    await expect(
      ui('savePolicy', 'policy', actor.accountId, undefined, { policyId: 'strict' }),
    ).rejects.toThrow('Administer Projects');
    expect(store.has('policy:101')).toBe(false);

    canAdmin = true;
    await expect(
      ui('savePolicy', 'policy', actor.accountId, undefined, { policyId: 'unknown' }),
    ).rejects.toThrow('Unsupported policy');

    const strictRoom = await ui<Dashboard>('savePolicy', 'policy', actor.accountId, undefined, {
      policyId: 'strict',
    });
    expect(store.get('policy:101')).toBe('strict');
    expect(strictRoom.policyId).toBe('strict');
    expect(strictRoom.rows[0].missing).toContain('Evidence');

    const sandboxRoom = await ui<Dashboard>('savePolicy', 'policy', actor.accountId, undefined, {
      policyId: 'sandbox',
    });
    expect(store.get('policy:101')).toBe('sandbox');
    expect(sandboxRoom.policyId).toBe('sandbox');
    expect(sandboxRoom.controlStats[0].name).toBe('Single reviewer sign-off');
    await sign('reviewer-1');
    expect((await audit_check_issue(input)).ready).toBe(true);
    await expect(sign('reviewer-2')).rejects.toThrow('all required reviewers');

    const resetRoom = await ui<Dashboard>('savePolicy', 'policy', actor.accountId, undefined, {
      policyId: 'standard',
    });
    expect(store.has('policy:101')).toBe(false);
    expect(resetRoom.policyId).toBe('standard');
  });

  it('enforces EDIT_ISSUES, in-lease re-fetch race detection, atomic label add, and non-forged templates in remediateIssue', async () => {
    issue().fields.labels = ['payments'];
    issue().fields.description = 'Change scope only';
    const initial = await audit_check_issue(input);

    canEdit = false;
    await expect(
      ui('remediateIssue', 'remediate', actor.accountId, initial.fingerprint, {
        addRiskLabel: 'risk-high',
        addRollbackTemplate: true,
      }),
    ).rejects.toThrow('Edit Issues');
    expect(issue().fields.labels).toEqual(['payments']);

    canEdit = true;
    // Simulate a concurrent edit happening between the initial pre-lock read and the in-lease re-fetch.
    const baseImpl = requestJira.getMockImplementation()!;
    let issueGetCalls = 0;
    requestJira.mockImplementation(async (path, init) => {
      if (path.startsWith('/rest/api/3/issue/PAY-1') && init.method === 'GET') {
        issueGetCalls++;
        if (issueGetCalls === 2) {
          issue().fields.summary = 'Edited concurrently before lease acquired';
        }
      }
      return baseImpl(path, init);
    });
    await expect(
      ui('remediateIssue', 'remediate', actor.accountId, initial.fingerprint, {
        addRiskLabel: 'risk-high',
      }),
    ).rejects.toThrow('Refresh');
    requestJira.mockImplementation(baseImpl);

    const refreshed = await audit_check_issue(input);
    const result = await ui<{ packet: Packet; applied: string[] }>(
      'remediateIssue',
      'remediate',
      actor.accountId,
      refreshed.fingerprint,
      {
        addRiskLabel: 'risk-high',
        addRollbackTemplate: true,
        addEvidenceTemplate: true,
      },
    );
    const putCall = requestJira.mock.calls.find(
      ([path, init]) => path === '/rest/api/3/issue/PAY-1' && init.method === 'PUT',
    );
    expect(putCall).toBeTruthy();
    const putBody = JSON.parse(putCall![1].body);
    expect(putBody.update).toEqual({ labels: [{ add: 'risk-high' }] });
    expect(putBody.fields.labels).toBeUndefined();

    expect(result.applied).toHaveLength(3);
    expect(issue().fields.labels).toEqual(['payments', 'risk-high']);
    expect(result.packet.check.risk).toBe('high');
    expect(result.packet.check.ready).toBe(false);
    expect(result.packet.check.missing).toEqual([
      'Dual reviewer sign-off',
      'Rollback plan',
      'Evidence',
    ]);
    expect(store.has('reviews:1')).toBe(false);
  });

  it('preserves existing ADF description nodes when appending remediation templates', async () => {
    issue().fields.description = {
      type: 'doc',
      version: 1,
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Existing payment context.' }] }],
    };
    const initial = await audit_check_issue(input);
    await ui('remediateIssue', 'remediate', actor.accountId, initial.fingerprint, {
      addRollbackTemplate: true,
    });
    const desc = issue().fields.description as { type: string; content: { content: { text: string }[] }[] };
    expect(desc.type).toBe('doc');
    expect(desc.content).toHaveLength(2);
    expect(desc.content[0].content[0].text).toBe('Existing payment context.');
    expect(desc.content[1].content[0].text).toContain('Rollback: TBD');
  });

  it('respects project write lease in savePolicy and preserves all legacy MCP tool response fields', async () => {
    store.set('lock:project:101', true);
    await expect(
      ui('savePolicy', 'policy', actor.accountId, undefined, { policyId: 'strict' }),
    ).rejects.toThrow('in progress');
    expect(store.has('policy:101')).toBe(false);
    store.delete('lock:project:101');

    await reviewed();
    const gapsBefore = await audit_list_gaps(scope);
    expect(Object.keys(gapsBefore).sort()).toEqual([
      'gaps',
      'highRiskUnattested',
      'integrity',
      'missingEvidence',
      'projectKey',
      'scannedCount',
      'truncated',
    ]);
    const attested = await audit_record_attestation(input, actor);
    expect(attested).toMatchObject({ message: 'Attestation recorded.' });
    const verified = await audit_verify_chain(scope);
    expect(Object.keys(verified).sort()).toEqual(['brokenAt', 'count', 'headHash', 'valid']);
    const pkt = await audit_generate_packet(input);
    expect(pkt).toMatchObject({
      schema: 'auditgate.packet.v1',
      drifted: false,
      priorAttestation: null,
    });
    expect(pkt.verifySnippet).toContain('PAY-1-audit.json');
  });
});
