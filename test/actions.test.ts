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
let canBrowse = true;
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => structuredClone(body),
});
beforeEach(() => {
  canEdit = canBrowse = true;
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
        return response({ permissions: { EDIT_ISSUES: { havePermission: canEdit } } });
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
        return response(issues.get(id));
      }
      throw new Error('Unexpected Jira request ' + path);
    });
});

function ui<T>(functionKey: string, operation: string, user = actor.accountId, fingerprint?: string) {
  return handler(
    {
      call: {
        functionKey,
        payload: { operation, fingerprint, accountId: 'spoof', issueKey: 'PAY-999' },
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
