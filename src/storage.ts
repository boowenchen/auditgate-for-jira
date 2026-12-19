import { kvs } from '@forge/kvs';
import { createEntry, empty, verifyChain, type Entry, type Head, type Ledger } from './chain';
import { isPolicyId, type Check, type PolicyId, type Reviews } from './controls';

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

const batchSize = 25;
const windowSize = 4 * batchSize;

async function readMany<T>(keys: string[]) {
  if (keys.length > windowSize) throw new Error('Too many keys for one storage read.');
  const batches = Array.from({ length: Math.ceil(keys.length / batchSize) }, (_, i) =>
    kvs.batchGet<T>(keys.slice(i * batchSize, (i + 1) * batchSize).map((key) => ({ key }))),
  );
  const values = new Map<string, T>();
  for (const { successfulKeys, failedKeys } of await Promise.all(batches)) {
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
export const policyKey = (id: string) => 'policy:' + id;

export async function readPolicy(projectId: string): Promise<PolicyId> {
  const saved = await kvs.get<string>(policyKey(projectId));
  return isPolicyId(saved) ? saved : 'standard';
}

export async function writePolicy(projectId: string, policyId: PolicyId): Promise<PolicyId> {
  if (!isPolicyId(policyId)) throw new Error('Unsupported policy preset.');
  if (policyId === 'standard') {
    await kvs.delete(policyKey(projectId));
    return 'standard';
  }
  await kvs.set(policyKey(projectId), policyId);
  return policyId;
}

// Only schedule more KVS calls while there is time for a full verification.
// A partial ledger must never be treated as verified or used for an append.
async function readEntries(projectId: string, count: number) {
  const deadline = Date.now() + 4000;
  const entries: (Entry | undefined)[] = [];
  for (let start = 0; start < count; start += windowSize) {
    if (Date.now() >= deadline)
      throw new Error('Ledger verification exceeded its time budget. Audit writes halted.');
    const length = Math.min(windowSize, count - start);
    const keys = Array.from({ length }, (_, i) => entryKey(projectId, start + i + 1));
    entries.push(...(await readMany<Entry>(keys)));
  }
  return entries;
}

export async function readLedger(projectId: string): Promise<Ledger> {
  const head = (await kvs.get<Head>(headKey(projectId))) ?? empty;
  if (!Number.isSafeInteger(head.count) || head.count < 0)
    throw new Error('Invalid chain length. Audit writes halted.');
  const [entries, next] = await Promise.all([
    readEntries(projectId, head.count),
    kvs.get(entryKey(projectId, head.count + 1)),
  ]);
  const status = verifyChain(projectId, entries, head);
  // A surviving next record can signal a missing or rolled-back head.
  if (next) {
    const now = await kvs.get<Head>(headKey(projectId));
    if (now && now.count > head.count)
      throw new Error('The ledger changed during verification. Refresh to recheck.');
    status.valid = false;
    status.brokenAt = head.count + 1;
  }
  const latest = new Map<string, Entry>();
  const validEntries: Entry[] = [];
  for (const entry of entries) {
    if (entry) {
      validEntries.push(entry);
      if (status.valid) latest.set(entry.issueId, entry);
    }
  }
  return { status, latest, entries: validEntries };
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
