import { describe, it, expect } from 'vitest';
import { evaluate, revision, sha256, type Issue } from '../src/controls';
import { createEntry, empty, packet, verifyChain } from '../src/chain';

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
});
