import { sha256, type Check } from './controls';

export const GENESIS = '0'.repeat(64);
export type Head = { count: number; hash: string };
export const empty: Head = { count: 0, hash: GENESIS };

export function createEntry(check: Check, actor: string, head: Head, at = new Date().toISOString()) {
  if (!check.ready || !actor) throw new Error('A passing check and authenticated actor are required.');
  const body = {
    sequence: head.count + 1,
    projectId: check.projectId,
    issueId: check.issueId,
    issueKey: check.issueKey,
    fingerprint: check.fingerprint,
    demo: check.demo,
    actor,
    at,
    previousHash: head.hash,
  };
  return { ...body, hash: sha256(body) };
}
export type Entry = ReturnType<typeof createEntry>;

export function verifyChain(projectId: string, entries: (Entry | undefined)[], head: Head) {
  let previous = GENESIS;
  const result = (brokenAt: number | null) => ({
    valid: brokenAt === null,
    brokenAt,
    count: head.count,
    headHash: head.hash,
  });
  for (const [index, entry] of entries.entries()) {
    if (!entry) return result(index + 1);
    const { hash, ...body } = entry;
    if (
      body.sequence !== index + 1 ||
      body.projectId !== projectId ||
      body.previousHash !== previous ||
      sha256(body) !== hash
    )
      return result(index + 1);
    previous = hash;
  }
  if (head.count !== entries.length || head.hash !== previous)
    return result(Math.min(head.count, entries.length) + 1);
  return result(null);
}
export type Verification = ReturnType<typeof verifyChain>;
export type Ledger = { status: Verification; latest: Map<string, Entry> };

export function current(check: Check, ledger: Ledger) {
  const latest = ledger.latest.get(check.issueId);
  return ledger.status.valid && latest?.fingerprint === check.fingerprint ? latest : null;
}

export function packet(check: Check, ledger: Ledger, generatedAt = new Date().toISOString()) {
  const attestation = current(check, ledger);
  const integrity = ledger.status;
  const state = !integrity.valid
    ? 'Chain broken'
    : attestation
      ? 'Attested'
      : check.ready
        ? 'Ready for attestation'
        : 'Blocked';
  const summary = [
    check.issueKey,
    check.demo ? 'DEMO' : check.projectKey,
    state,
    `${check.controls.length - check.missing.length}/${check.controls.length} controls passed`,
    `${check.risk} risk`,
    ...check.missing,
    attestation?.hash,
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    schema: 'auditgate.packet.v1',
    generatedAt,
    summary,
    check,
    attestation,
    integrity,
    notice:
      'Readiness evidence only. Verify the linked artifacts independently. Demo approvals are simulated.',
  };
}
export type Packet = ReturnType<typeof packet>;
