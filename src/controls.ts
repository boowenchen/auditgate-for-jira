import { createHash } from 'node:crypto';

export type Project = { id: string; key: string };
export type Adf = {
  type: string;
  version?: number;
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

export type PolicyId = 'standard' | 'strict' | 'sandbox';
export type PolicyPreset = {
  id: PolicyId;
  name: string;
  policyVersion: string;
  description: string;
  minReviewers: number;
  minRollbackChars: number;
  requireAttachment: boolean;
};

export const POLICY_PRESETS: Record<PolicyId, PolicyPreset> = {
  standard: {
    id: 'standard',
    name: 'Fintech PCI-DSS / SOC 2 (Default)',
    policyVersion: POLICY,
    description: '2 distinct Jira reviewers, 16-char rollback plan, and link or attachment evidence.',
    minReviewers: 2,
    minRollbackChars: 16,
    requireAttachment: false,
  },
  strict: {
    id: 'strict',
    name: 'Strict High-Assurance',
    policyVersion: 'AuditGate / Fintech change control v1 (strict)',
    description: '2 distinct Jira reviewers, 32-char rollback plan, and direct Jira file attachment required.',
    minReviewers: 2,
    minRollbackChars: 32,
    requireAttachment: true,
  },
  sandbox: {
    id: 'sandbox',
    name: 'Lightweight Dev Sandbox',
    policyVersion: 'AuditGate / Fintech change control v1 (sandbox)',
    description: '1 Jira reviewer, 16-char rollback plan, and link or attachment evidence.',
    minReviewers: 1,
    minRollbackChars: 16,
    requireAttachment: false,
  },
};

export function isPolicyId(value: unknown): value is PolicyId {
  return value === 'standard' || value === 'strict' || value === 'sandbox';
}

export function getPolicyPreset(policyId: PolicyId = 'standard'): PolicyPreset {
  return POLICY_PRESETS[policyId] ?? POLICY_PRESETS.standard;
}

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

export function revision(issue: Issue, policyId: PolicyId = 'standard') {
  const { summary, description, labels, project } = issue.fields;
  const preset = getPolicyPreset(policyId);
  return sha256({
    policy: preset.policyVersion,
    projectId: project.id,
    issueId: issue.id,
    summary,
    description,
    labels: [...labels].sort(),
    attachments: attachments(issue),
  });
}

export function evaluate(issue: Issue, reviews?: Reviews, demo = false, policyId: PolicyId = 'standard') {
  const { summary, project, labels, description } = issue.fields;
  const preset = getPolicyPreset(policyId);
  const digest = revision(issue, preset.id);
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
    rollback.length >= preset.minRollbackChars &&
    !/^(?:tbd|todo|none|n\/a|pending|not (?:applicable|available))\b/i.test(rollback);
  const links = [...text.matchAll(/^[ \t]*evidence[ \t]*:[ \t]*(https:\/\/[^\s<>]+)/gim)]
    .map((m) => m[1])
    .filter((s) => {
      if (!URL.canParse(s)) return false;
      const url = new URL(s);
      return url.hostname.includes('.') && !url.username && !url.password;
    });
  const files = attachments(issue);
  const evidencePass = preset.requireAttachment ? files.length > 0 : !!(files.length || links.length);
  const controls = [
    {
      name: 'Dual reviewer sign-off',
      framework: 'SOC 2 · CC8.1',
      pass: approvals.length >= preset.minReviewers,
      detail: `${approvals.length} of ${preset.minReviewers} distinct Jira reviewer${preset.minReviewers === 1 ? '' : 's'} signed this revision.`,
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
        : `Add a “Rollback: …” line with at least ${preset.minRollbackChars} characters of recovery instructions.`,
    },
    {
      name: 'Evidence',
      framework: 'PCI DSS · 6.5.1 / SOC 2 · CC8.1',
      pass: evidencePass,
      detail: evidencePass
        ? `${files.length} attachments · ${links.length} evidence links`
        : preset.requireAttachment
          ? 'Attach at least one evidence file directly to this Jira issue (Strict High-Assurance policy).'
          : 'Attach evidence or add an “Evidence: https://…” line.',
    },
  ];
  const missing = controls.filter((c) => !c.pass).map((c) => c.name);
  const snapshot = {
    policy: preset.policyVersion,
    projectId: project.id,
    issueId: issue.id,
    revision: digest,
    approvals,
    demo,
  };
  return {
    ...snapshot,
    policyId: preset.id,
    requiredReviewers: preset.minReviewers,
    projectKey: project.key,
    issueKey: issue.key,
    summary,
    risk,
    highRisk: tiers.includes('risk-high'),
    hasRiskLabels: tiers.length > 0,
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

export type RiskLabel = 'risk-high' | 'risk-medium' | 'risk-low';
export type RemediationOptions = {
  addRiskLabel?: RiskLabel;
  addRollbackTemplate?: boolean;
  addEvidenceTemplate?: boolean;
};

const VALID_RISK_LABELS = new Set<string>(['risk-high', 'risk-medium', 'risk-low']);

export function isRiskLabel(value: unknown): value is RiskLabel {
  return typeof value === 'string' && VALID_RISK_LABELS.has(value);
}

export function remediationTemplateLines(policyId: PolicyId = 'standard') {
  const preset = getPolicyPreset(policyId);
  return {
    rollback: `Rollback: TBD — replace with concrete recovery steps (min ${preset.minRollbackChars} chars)`,
    evidence: preset.requireAttachment
      ? 'Evidence: TBD — attach a test or approval artifact directly to this Jira issue'
      : 'Evidence: TBD — replace with https:// link to test run or attach a file to Jira',
  };
}

function toAdfDoc(description: Adf | string | null): Adf {
  if (description && typeof description === 'object' && description.type === 'doc') {
    return {
      ...description,
      version: description.version ?? 1,
      content: [...(description.content ?? [])],
    };
  }
  const existingLines =
    typeof description === 'string'
      ? description
          .split(/\r?\n/)
          .map((line) => line.trimEnd())
          .filter((line) => line.length > 0)
      : [];
  return {
    type: 'doc',
    version: 1,
    content: existingLines.map((text) => ({
      type: 'paragraph',
      content: [{ type: 'text', text }],
    })),
  };
}

/**
 * Builds a non-destructive Jira field patch for Guided Remediation.
 * Never fabricates approvals, never inserts passing placeholder text,
 * and never alters existing conflicting risk labels without explicit manual cleanup.
 */
export function buildRemediationUpdate(issue: Issue, check: Check, options: RemediationOptions) {
  const fields: Record<string, unknown> = {};
  const applied: string[] = [];

  if (options.addRiskLabel) {
    if (!isRiskLabel(options.addRiskLabel)) throw new Error('Invalid risk tier label.');
    const existingRiskLabels = issue.fields.labels.filter((l) => /^risk-(high|medium|low)$/i.test(l));
    if (existingRiskLabels.length > 0) {
      throw new Error(
        'Issue already has risk tier label(s). Remove conflicting risk labels manually in Jira before re-classifying.',
      );
    }
    fields.labels = [...issue.fields.labels, options.addRiskLabel];
    applied.push(`Added label ${options.addRiskLabel}`);
  }

  const templates = remediationTemplateLines(check.policyId);
  const appendLines: string[] = [];
  const rollbackFailed = check.missing.includes('Rollback plan');
  const evidenceFailed = check.missing.includes('Evidence');

  if (options.addRollbackTemplate && rollbackFailed) {
    appendLines.push(templates.rollback);
    applied.push('Appended Rollback template placeholder (requires real recovery steps)');
  }
  if (options.addEvidenceTemplate && evidenceFailed) {
    appendLines.push(templates.evidence);
    applied.push('Appended Evidence template placeholder (requires real HTTPS link or file attachment)');
  }

  if (appendLines.length > 0) {
    const doc = toAdfDoc(issue.fields.description);
    doc.content = [
      ...(doc.content ?? []),
      ...appendLines.map((text) => ({
        type: 'paragraph',
        content: [{ type: 'text', text }],
      })),
    ];
    fields.description = doc;
  }

  if (!applied.length) {
    throw new Error('No eligible remediation changes selected for this issue.');
  }

  return { fields, applied };
}
