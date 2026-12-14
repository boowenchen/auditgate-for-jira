import { kvs } from '@forge/kvs';
import { createEntry, empty, verifyChain, type Entry, type Head, type Ledger } from './chain';
import type { Check, Reviews } from './controls';

// A lease outlives a synchronous invocation. Contending writers fail closed.
export async function exclusive<T>(id: string, work: () => Promise<T>) {
  const key = 'lock:' + id;
  try {
    await kvs.set(key, true, { keyPolicy: 'FAIL_IF_EXISTS', ttl: { value: 1, unit: 'MINUTES' } });
  } catch (error) {
    if (await kvs.get(key)) throw new Error('Another update is in progress. Refresh and retry shortly.');
    throw error;
  }
  try {
    return await work();
  } finally {
    await kvs.delete(key);
  }
}

async function readMany<T>(keys: string[]) {
  const values = new Map<string, T>();
  for (let i = 0; i < keys.length; i += 25) {
    const { successfulKeys, failedKeys } = await kvs.batchGet<T>(
      keys.slice(i, i + 25).map((key) => ({ key })),
    );
    if (failedKeys.some((f) => !['KEY_NOT_FOUND', 'NOT_FOUND'].includes(f.error.code)))
      throw new Error('Forge could not read every record. Retry the check.');
    for (const item of successfulKeys) values.set(item.key, item.value);
  }
  return keys.map((k) => values.get(k));
}

export const reviewKey = (id: string) => 'reviews:' + id;
export const reviewsFor = (ids: string[]) => readMany<Reviews>(ids.map(reviewKey));
const headKey = (id: string) => 'head:' + id;
const entryKey = (id: string, n: number) => `entry:${id}:${n}`;

export async function readLedger(projectId: string): Promise<Ledger> {
  const head = (await kvs.get<Head>(headKey(projectId))) ?? empty;
  if (!Number.isSafeInteger(head.count) || head.count < 0)
    throw new Error('Invalid chain length. Audit writes halted.');
  const keys = Array.from({ length: head.count }, (_, i) => entryKey(projectId, i + 1));
  const entries = await readMany<Entry>(keys);
  const status = verifyChain(projectId, entries, head);
  // A surviving next record can signal a missing or rolled-back head.
  if (await kvs.get(entryKey(projectId, head.count + 1))) {
    const now = await kvs.get<Head>(headKey(projectId));
    if (now && now.count > head.count)
      throw new Error('The ledger changed during verification. Refresh to recheck.');
    status.valid = false;
    status.brokenAt = head.count + 1;
  }
  const latest = new Map<string, Entry>();
  if (status.valid) for (const entry of entries) if (entry) latest.set(entry.issueId, entry);
  return { status, latest };
}

// Only called inside the project write lease.
export async function append(check: Check, actor: string, ledger: Ledger) {
  const { status } = ledger;
  if (!status.valid) throw new Error('Chain verification failed. No entry written.');
  const entry = createEntry(check, actor, { count: status.count, hash: status.headHash });
  await kvs
    .transact()
    .set(entryKey(check.projectId, entry.sequence), entry)
    .set(headKey(check.projectId), { count: entry.sequence, hash: entry.hash })
    .execute();
  return entry;
}
