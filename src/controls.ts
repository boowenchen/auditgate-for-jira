import { createHash } from 'node:crypto';

export type Project = { id: string; key: string };
type Adf = {
  type: string;
  text?: string;
  attrs?: { url?: string };
  marks?: { type: string; attrs?: { href?: string } }[];
  content?: Adf[];
};
export type Issue = {
  id: string;
  key: string;
  fields: {
    project: Project;
    summary: string;
    description: Adf | string | null;
    labels: string[];
    attachment?: { id: string; filename: string }[];
  };
};
export type Review = { accountId: string; at: string; simulated: boolean };
export type Reviews = { revision: string; approvals: Review[] };
export const POLICY = 'AuditGate / Fintech change control v1';

// Canonical JSON keeps object key order independent of Jira and KVS serialization.
export function sha256(value: unknown) {
  const json = JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
  return createHash('sha256').update(json).digest('hex');
}

function descriptionText(node: Adf | string | null): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'inlineCard' || node.type === 'blockCard') return node.attrs?.url ?? '';
  const href = node.marks?.find((m) => m.type === 'link')?.attrs?.href;
  if (href) return href;
  return (
    (node.text ?? '') +
    (node.content ?? []).map(descriptionText).join('') +
    (['paragraph', 'heading', 'listItem'].includes(node.type) ? '\n' : '')
  );
}

function attachments(issue: Issue) {
  return (issue.fields.attachment ?? [])
    .map(({ id, filename }) => ({ id, filename }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function revision(issue: Issue) {
  const { summary, description, labels, project } = issue.fields;
  return sha256({
    policy: POLICY,
    projectId: project.id,
    issueId: issue.id,
    summary,
    description,
    labels: [...labels].sort(),
    attachments: attachments(issue),
  });
}

export function evaluate(issue: Issue, reviews?: Reviews, demo = false) {
  const { summary, project, labels, description } = issue.fields;
  const digest = revision(issue);
  const approvals =
    reviews?.revision === digest
      ? [
          ...new Map(
            reviews.approvals
              .filter((r) => r.accountId && (demo || !r.simulated))
              .map((r) => [r.accountId, r]),
          ).values(),
        ]
      : [];
  const tiers = labels.map((l) => l.toLowerCase()).filter((l) => /^risk-(high|medium|low)$/.test(l));
  const risk = tiers.length === 1 ? tiers[0].slice(5) : 'unclassified';
  const text = descriptionText(description);
  const rollback = text.match(/^\s*rollback(?: plan)?[ \t]*:[ \t]*(.+)$/im)?.[1].trim() ?? '';
  const plan =
    rollback.length >= 16 &&
    !/^(?:tbd|todo|none|n\/a|pending|not (?:applicable|available))\b/i.test(rollback);
  const links = [...text.matchAll(/^[ \t]*evidence[ \t]*:[ \t]*(https:\/\/[^\s<>]+)/gim)]
    .map((m) => m[1])
    .filter((s) => {
      if (!URL.canParse(s)) return false;
      const url = new URL(s);
      return url.hostname.includes('.') && !url.username && !url.password;
    });
  const files = attachments(issue);
  const controls = [
    {
      name: 'Dual reviewer sign-off',
      framework: 'SOC 2 · CC8.1',
      pass: approvals.length >= 2,
      detail: `${approvals.length} of 2 distinct Jira reviewers signed this revision.`,
    },
    {
      name: 'Risk tier',
      framework: 'Fintech change control',
      pass: risk !== 'unclassified',
      detail:
        risk === 'unclassified'
          ? 'Add exactly one label — risk-high, risk-medium or risk-low.'
          : `Classified as ${risk} risk.`,
    },
    {
      name: 'Rollback plan',
      framework: 'PCI DSS · 6.5.1',
      pass: plan,
      detail: plan
        ? rollback
        : 'Add a “Rollback: …” line with at least 16 characters of recovery instructions.',
    },
    {
      name: 'Evidence',
      framework: 'PCI DSS · 6.5.1 / SOC 2 · CC8.1',
      pass: !!(files.length || links.length),
      detail:
        files.length || links.length
          ? `${files.length} attachments · ${links.length} evidence links`
          : 'Attach evidence or add an “Evidence: https://…” line.',
    },
  ];
  const missing = controls.filter((c) => !c.pass).map((c) => c.name);
  const snapshot = {
    policy: POLICY,
    projectId: project.id,
    issueId: issue.id,
    revision: digest,
    approvals,
    demo,
  };
  return {
    ...snapshot,
    projectKey: project.key,
    issueKey: issue.key,
    summary,
    risk,
    highRisk: tiers.includes('risk-high'),
    rollback,
    links,
    files,
    controls,
    missing,
    ready: !missing.length,
    fingerprint: sha256(snapshot),
  };
}
export type Check = ReturnType<typeof evaluate>;
