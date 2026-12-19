import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  buildRemediationUpdate,
  evaluate,
  POLICY_PRESETS,
  revision,
  sha256,
  type Issue,
} from '../src/controls';
import { buildReadinessStages } from '../src/policy-shared';
import { createEntry, empty, offlineVerifySnippet, packet, verifyChain } from '../src/chain';

const issue: Issue = {
  id: '1',
  key: 'PAY-1',
  fields: {
    summary: 'Rotate keys',
    project: { id: '99', key: 'PAY' },
    labels: ['risk-high', 'payments'],
    description: 'Rollback: Switch back to key alias 12\nEvidence: https://test.example.com/run/42',
  },
};
const review = (accountId: string) => ({ accountId, at: '2026-12-14T01:00:00Z', simulated: false });
const approvals = [review('a'), review('b')];
const reviews = { revision: revision(issue), approvals };
const check = evaluate(issue, reviews);

describe('control evaluation', () => {
  it('requires all four controls and shows remediation', () => {
    const failed = evaluate({ ...issue, fields: { ...issue.fields, labels: [], description: null } });
    expect(failed.ready).toBe(false);
    expect(failed.missing).toEqual(['Dual reviewer sign-off', 'Risk tier', 'Rollback plan', 'Evidence']);
    expect(check.ready).toBe(true);
    expect(check.highRisk).toBe(true);
    expect(check.links).toEqual(['https://test.example.com/run/42']);
  });
  it('ignores repeated identities, forged labels and simulated live reviews', () => {
    const duplicate = {
      ...reviews,
      approvals: [review('a'), review('a'), { ...review('b'), simulated: true }],
    };
    expect(evaluate(issue, duplicate).ready).toBe(false);
    expect(evaluate(issue, duplicate, true).ready).toBe(true);
    expect(
      evaluate({
        ...issue,
        fields: { ...issue.fields, labels: ['reviewed-a', 'reviewed-b', 'risk-low'] },
      }).ready,
    ).toBe(false);
  });
  it('invalidates reviews on a content change but ignores label order', () => {
    expect(revision({ ...issue, fields: { ...issue.fields, labels: ['payments', 'risk-high'] } })).toBe(
      reviews.revision,
    );
    const changed = evaluate(
      { ...issue, fields: { ...issue.fields, summary: 'Another change' } },
      reviews,
    );
    expect(changed.approvals).toEqual([]);
    expect(changed.fingerprint).not.toBe(check.fingerprint);
  });
  it('fails closed on conflicting tiers, unsafe links and placeholder plans', () => {
    const result = evaluate({
      ...issue,
      fields: {
        ...issue.fields,
        labels: ['risk-high', 'risk-low'],
        description: 'Rollback: TBD pending test suite\nEvidence: http://insecure.test',
      },
    });
    expect(result.missing).toHaveLength(4);
    expect(result.highRisk).toBe(true);
  });
  it('reads Jira rich text, smart cards, hyperlink marks and attachments', () => {
    const doc: Issue = {
      ...issue,
      fields: {
        ...issue.fields,
        description: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Rollback plan: Revert the release tag' }],
            },
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Evidence: ' },
                { type: 'inlineCard', attrs: { url: 'https://test.example.org/log' } },
              ],
            },
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Evidence: ' },
                {
                  type: 'text',
                  text: 'report',
                  marks: [{ type: 'link', attrs: { href: 'https://test.example.org/report' } }],
                },
              ],
            },
          ],
        },
      },
    };
    expect(evaluate(doc).links).toHaveLength(2);
    expect(evaluate(doc).missing).toEqual(['Dual reviewer sign-off']);
    doc.fields.description = null;
    doc.fields.attachment = [{ id: '501', filename: 'report.csv' }];
    expect(evaluate(doc).missing).not.toContain('Evidence');
  });
});

const first = createEntry(check, 'editor', empty, '2026-12-14T02:00:00Z');
const second = createEntry({ ...check, issueId: '2' }, 'user', { hash: first.hash, count: 1 });
const head = { hash: second.hash, count: 2 };
const status = verifyChain('99', [first, second], head);
const ledger = {
  status,
  latest: new Map([
    ['1', first],
    ['2', second],
  ]),
};
describe('SHA-256 ledger', () => {
  it('hashes canonical JSON with SHA-256', () => {
    expect(sha256({})).toBe('44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a');
    expect(sha256({ a: 1, b: 2 })).toBe(sha256({ b: 2, a: 1 }));
    expect(verifyChain('99', [], empty).valid).toBe(true);
    expect(second.previousHash).toBe(first.hash);
    expect(status).toEqual({ valid: true, brokenAt: null, count: 2, headHash: second.hash });
  });
  it('rejects modified content, missing entries, reordering, substitution and truncation', () => {
    expect(verifyChain('99', [{ ...first, actor: 'other' }, second], head).brokenAt).toBe(1);
    expect(verifyChain('99', [first, undefined], head).brokenAt).toBe(2);
    expect(verifyChain('99', [second, first], head).valid).toBe(false);
    expect(verifyChain('98', [first, second], head).valid).toBe(false);
    expect(verifyChain('99', [first], head).valid).toBe(false);
    expect(verifyChain('99', [first, second], { ...head, hash: 'modified' }).valid).toBe(false);
  });
  it('checks previous hash even if the altered entry has been rehashed', () => {
    const fork = createEntry(check, 'user', { count: 1, hash: 'wrong' });
    expect(verifyChain('99', [first, fork], { count: 2, hash: fork.hash }).brokenAt).toBe(2);
  });
});
describe('audit packets', () => {
  it('exports a serializable snapshot with current evidence and distinct project head', () => {
    const result = packet(check, ledger, '2026-12-14T03:00:00Z');
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    expect(result.attestation).toEqual(first);
    expect(result.summary).toContain(first.hash);
    expect(result.integrity.headHash).toBe(second.hash);
    expect(result.check.approvals).toEqual(approvals);
  });
  it('excludes invalid or stale attestations', () => {
    expect(packet(evaluate(issue), ledger).attestation).toBeNull();
    expect(packet(check, { ...ledger, status: { ...status, valid: false } }).attestation).toBeNull();
  });
  it('surfaces priorAttestation and drifted flag when an attested issue is edited', () => {
    const edited = evaluate({ ...issue, fields: { ...issue.fields, summary: 'Edited post-attestation' } });
    const driftedPacket = packet(edited, ledger, '2026-12-14T04:00:00Z');
    expect(driftedPacket.attestation).toBeNull();
    expect(driftedPacket.priorAttestation).toEqual(first);
    expect(driftedPacket.drifted).toBe(true);
    expect(driftedPacket.summary).toContain('Revision drifted');
    const brokenPacket = packet(edited, { ...ledger, status: { ...status, valid: false } });
    expect(brokenPacket.priorAttestation).toBeNull();
    expect(brokenPacket.drifted).toBe(false);
  });
  it('emits an offline 3-line SHA-256 checksum & binding verifier whose canonical sort matches sha256()', () => {
    const result = packet(check, ledger, '2026-12-14T03:00:00Z');
    expect(result.verifySnippet.split('\n')).toHaveLength(3);
    expect(result.verifySnippet).toBe(offlineVerifySnippet('PAY-1'));
    expect(result.verifySnippet).toContain('entryChecksumValid');
    expect(result.verifySnippet).toContain('bindingMatchesCheck');
    const canonical = (v: unknown): unknown =>
      Array.isArray(v)
        ? v.map(canonical)
        : v && typeof v === 'object'
          ? Object.fromEntries(
              Object.keys(v as Record<string, unknown>)
                .sort()
                .map((k) => [k, canonical((v as Record<string, unknown>)[k])]),
            )
          : v;
    const { hash, ...body } = result.attestation!;
    const recomputed = createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex');
    expect(recomputed).toBe(hash);
    expect(result.attestation!.fingerprint).toBe(result.check.fingerprint);
  });
});

describe('frozen v2.1.0 production compatibility fixture', () => {
  it('verifies frozen v2.1.0 head:10008 and entry:10008:1 hashes bit-for-bit', () => {
    const frozenRev = 'ffc519359aca8ec3c6d909f15dc9fa1656b81ee545e06880985a5b98e735a71f';
    const frozenFp = 'e2483fc9aed85320a1c1578b11f515832d30bc030a1edac7be1c7448cd07f85a';
    const frozenHash = 'd1fa7672a1135cdc5a94e8a8b7f517a5c7804722e26d1a1bed3263dd220e4731';
    const prodIssue: Issue = {
      id: '33520',
      key: 'PLAT-33520',
      fields: {
        project: { id: '10008', key: 'PLAT' },
        summary: 'Rotate acquirer token keys',
        labels: ['risk-high', 'payments', 'auditgate-demo'],
        description:
          'Rollback: Restore the prior vault alias and drain canary traffic.\nEvidence: https://evidence.example.com/runs/vault-canary',
      },
    };
    const prodApprovals = [
      { accountId: 'demo-risk', at: '2026-12-18T00:00:00.000Z', simulated: true },
      { accountId: 'demo-operations', at: '2026-12-18T00:00:00.000Z', simulated: true },
    ];
    expect(revision(prodIssue)).toBe(frozenRev);
    const evaluated = evaluate(prodIssue, { revision: frozenRev, approvals: prodApprovals }, true);
    expect(evaluated.fingerprint).toBe(frozenFp);

    const frozenEntry = {
      sequence: 1,
      projectId: '10008',
      issueId: '33520',
      issueKey: 'PLAT-33520',
      fingerprint: frozenFp,
      demo: true,
      actor: '712020:prod-owner',
      at: '2026-12-18T01:00:00.000Z',
      previousHash: '0'.repeat(64),
      hash: frozenHash,
    };
    const frozenHead = { count: 1, hash: frozenHash };
    const verified = verifyChain('10008', [frozenEntry], frozenHead);
    expect(verified).toEqual({ valid: true, brokenAt: null, count: 1, headHash: frozenHash });
    const prodPacket = packet(evaluated, {
      status: verified,
      latest: new Map([['33520', frozenEntry]]),
      entries: [frozenEntry],
    });
    expect(prodPacket.attestation).toEqual(frozenEntry);
    expect(prodPacket.drifted).toBe(false);
  });
});

describe('policy presets and backward compatibility', () => {
  it('keeps standard preset revision, fingerprint, and entry hash identical to default calls', () => {
    expect(POLICY_PRESETS.standard.policyVersion).toBe('AuditGate / Fintech change control v1');
    expect(revision(issue, 'standard')).toBe(revision(issue));
    const explicit = evaluate(issue, reviews, false, 'standard');
    expect(explicit.fingerprint).toBe(check.fingerprint);
    expect(createEntry(explicit, 'editor', empty, '2026-12-14T02:00:00Z').hash).toBe(first.hash);
  });
  it('enforces 32-char rollback and direct file attachment in strict preset', () => {
    const strictReviews = { revision: revision(issue, 'strict'), approvals };
    const strictFail = evaluate(issue, strictReviews, false, 'strict');
    expect(strictFail.ready).toBe(false);
    expect(strictFail.missing).toEqual(['Rollback plan', 'Evidence']);
    const compliantStrictIssue: Issue = {
      ...issue,
      fields: {
        ...issue.fields,
        description: 'Rollback: Revert the vault key alias 12 and drain canary traffic within 2 minutes.',
        attachment: [{ id: '900', filename: 'canary-proof.pdf' }],
      },
    };
    const strictPass = evaluate(
      compliantStrictIssue,
      { revision: revision(compliantStrictIssue, 'strict'), approvals },
      false,
      'strict',
    );
    expect(strictPass.ready).toBe(true);
    expect(strictPass.policyId).toBe('strict');
  });
  it('allows single-reviewer sign-off with policy-aware control label in sandbox preset', () => {
    expect(revision(issue, 'sandbox')).not.toBe(revision(issue, 'standard'));
    const sandboxMissing = evaluate(issue, undefined, false, 'sandbox');
    expect(sandboxMissing.controls[0].name).toBe('Single reviewer sign-off');
    expect(sandboxMissing.missing).toEqual(['Single reviewer sign-off']);
    const oneReviewer = { revision: revision(issue, 'sandbox'), approvals: [review('a')] };
    const sandboxPass = evaluate(issue, oneReviewer, false, 'sandbox');
    expect(sandboxPass.ready).toBe(true);
    expect(sandboxPass.requiredReviewers).toBe(1);
    expect(evaluate(issue, oneReviewer, false, 'standard').ready).toBe(false);
  });
});

describe('guided remediation safety boundaries', () => {
  it('uses atomic update.labels and appends non-passing TBD placeholders without fabricating approvals', () => {
    const incomplete: Issue = {
      ...issue,
      fields: {
        ...issue.fields,
        labels: ['payments'],
        description: 'Initial rollout notes.',
      },
    };
    const before = evaluate(incomplete);
    const { fields, update, applied } = buildRemediationUpdate(incomplete, before, {
      addRiskLabel: 'risk-high',
      addRollbackTemplate: true,
      addEvidenceTemplate: true,
    });
    expect(applied).toHaveLength(3);
    expect(update).toEqual({ labels: [{ add: 'risk-high' }] });
    expect(fields?.labels).toBeUndefined();
    const updated: Issue = {
      ...incomplete,
      fields: {
        ...incomplete.fields,
        labels: [...incomplete.fields.labels, 'risk-high'],
        description: fields?.description as Issue['fields']['description'],
      },
    };
    const after = evaluate(updated);
    expect(after.risk).toBe('high');
    expect(after.ready).toBe(false);
    expect(after.missing).toEqual(['Dual reviewer sign-off', 'Rollback plan', 'Evidence']);
    expect(after.approvals).toEqual([]);
  });
  it('refuses to add a risk label when conflicting or existing risk labels are already present', () => {
    const conflicting: Issue = {
      ...issue,
      fields: { ...issue.fields, labels: ['risk-high', 'risk-low'] },
    };
    const currentCheck = evaluate(conflicting);
    expect(currentCheck.hasRiskLabels).toBe(true);
    expect(() =>
      buildRemediationUpdate(conflicting, currentCheck, { addRiskLabel: 'risk-high' }),
    ).toThrow('conflicting risk labels');
  });
  it('refuses to append duplicate Rollback or Evidence templates when those lines already exist', () => {
    const shortRollback: Issue = {
      ...issue,
      fields: {
        ...issue.fields,
        description: 'Rollback: short\nEvidence: pending-url',
      },
    };
    const evaluated = evaluate(shortRollback);
    expect(evaluated.hasRollbackLine).toBe(true);
    expect(evaluated.hasEvidenceLine).toBe(true);
    expect(() =>
      buildRemediationUpdate(shortRollback, evaluated, { addRollbackTemplate: true }),
    ).toThrow('existing Rollback: line');
    expect(() =>
      buildRemediationUpdate(shortRollback, evaluated, { addEvidenceTemplate: true }),
    ).toThrow('existing Evidence: line');
  });
});

describe('UI bundle safety and progress tracker invariants', () => {
  it('never imports node:* built-ins transitively from src/ui/*', () => {
    const uiDir = resolve(process.cwd(), 'src/ui');
    const queue = readdirSync(uiDir)
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .map((f) => resolve(uiDir, f));
    const visited = new Set<string>();
    const runtimeSpecifiers: string[] = [];

    while (queue.length) {
      const file = queue.pop()!;
      if (visited.has(file)) continue;
      visited.add(file);
      const source = readFileSync(file, 'utf8');
      // Capture non-type runtime import statements.
      const importRegex = /^import\s+(?!type\b)[\s\S]*?from\s+['"]([^'"]+)['"];?/gm;
      for (const match of source.matchAll(importRegex)) {
        const spec = match[1];
        runtimeSpecifiers.push(`${file} -> ${spec}`);
        expect(spec.startsWith('node:')).toBe(false);
        if (spec.startsWith('.')) {
          const base = resolve(dirname(file), spec);
          const candidate = [`${base}.ts`, `${base}.tsx`].find((p) => {
            try {
              readFileSync(p);
              return true;
            } catch {
              return false;
            }
          });
          if (candidate) queue.push(candidate);
        }
      }
    }
    expect(runtimeSpecifiers.length).toBeGreaterThan(0);
  });

  it('guarantees ProgressTracker never emits more than one current stage even during revision drift', () => {
    const scenarios = [
      {
        missing: ['Dual reviewer sign-off', 'Risk tier', 'Rollback plan', 'Evidence'],
        approvalsCount: 0,
        requiredReviewers: 2,
        ready: false,
        attestationSequence: null,
        drifted: true,
      },
      {
        missing: ['Dual reviewer sign-off'],
        approvalsCount: 1,
        requiredReviewers: 2,
        ready: false,
        attestationSequence: null,
        drifted: true,
      },
      {
        missing: [],
        approvalsCount: 2,
        requiredReviewers: 2,
        ready: true,
        attestationSequence: null,
        drifted: true,
      },
      {
        missing: [],
        approvalsCount: 2,
        requiredReviewers: 2,
        ready: true,
        attestationSequence: 1,
        drifted: false,
      },
    ];
    for (const s of scenarios) {
      const stages = buildReadinessStages(s);
      const currentCount = stages.filter((st) => st.status === 'current').length;
      expect(currentCount).toBeLessThanOrEqual(1);
      if (s.attestationSequence !== null) expect(currentCount).toBe(0);
      else expect(currentCount).toBe(1);
    }
  });
});
