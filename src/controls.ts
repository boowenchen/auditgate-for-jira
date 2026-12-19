import { createHash } from 'node:crypto';
import {
  getPolicyPreset,
  isPolicyId,
  isRiskLabel,
  POLICY,
  POLICY_PRESETS,
  remediationTemplateLines,
  reviewerControlName,
  type PolicyId,
  type PolicyPreset,
  type RemediationOptions,
  type RiskLabel,
} from './policy-shared';

export {
  getPolicyPreset,
  isPolicyId,
  isRiskLabel,
  POLICY,
  POLICY_PRESETS,
  remediationTemplateLines,
  reviewerControlName,
  type PolicyId,
  type PolicyPreset,
  type RemediationOptions,
  type RiskLabel,
};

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
  const rollbackMatch = text.match(/^\s*rollback(?: plan)?[ \t]*:[ \t]*(.*)$/im);
  const hasRollbackLine = rollbackMatch !== null;
  const rollback = rollbackMatch?.[1].trim() ?? '';
  const plan =
    rollback.length >= preset.minRollbackChars &&
    !/^(?:tbd|todo|none|n\/a|pending|not (?:applicable|available))\b/i.test(rollback);
  const hasEvidenceLine = /^\s*evidence[ \t]*:/im.test(text);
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
      name: reviewerControlName(preset.minReviewers),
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
        : hasRollbackLine
          ? `Edit the existing “Rollback:” line to provide at least ${preset.minRollbackChars} characters of non-placeholder recovery instructions.`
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
    hasRollbackLine,
    hasEvidenceLine,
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
 * Builds an atomic, non-destructive Jira update payload for Guided Remediation.
 * Uses Jira `update.labels` (`add`) instead of overwriting all labels, never fabricates
 * approvals or passing placeholders, and refuses to duplicate an existing Rollback/Evidence line.
 */
export function buildRemediationUpdate(issue: Issue, check: Check, options: RemediationOptions) {
  const fields: Record<string, unknown> = {};
  const update: Record<string, unknown> = {};
  const applied: string[] = [];

  if (options.addRiskLabel) {
    if (!isRiskLabel(options.addRiskLabel)) throw new Error('Invalid risk tier label.');
    const existingRiskLabels = issue.fields.labels.filter((l) => /^risk-(high|medium|low)$/i.test(l));
    if (existingRiskLabels.length > 0) {
      throw new Error(
        'Issue already has risk tier label(s). Remove conflicting risk labels manually in Jira before re-classifying.',
      );
    }
    update.labels = [{ add: options.addRiskLabel }];
    applied.push(`Added label ${options.addRiskLabel}`);
  }

  const templates = remediationTemplateLines(check.policyId);
  const appendLines: string[] = [];
  const rollbackFailed = check.missing.includes('Rollback plan');
  const evidenceFailed = check.missing.includes('Evidence');

  if (options.addRollbackTemplate && rollbackFailed) {
    if (check.hasRollbackLine) {
      throw new Error(
        'An existing Rollback: line is already present. Edit that line directly in Jira instead of appending a duplicate template.',
      );
    }
    appendLines.push(templates.rollback);
    applied.push('Appended Rollback template placeholder (requires real recovery steps)');
  }
  if (options.addEvidenceTemplate && evidenceFailed) {
    if (check.hasEvidenceLine) {
      throw new Error(
        'An existing Evidence: line is already present. Edit that line directly in Jira or attach a file instead of appending a duplicate template.',
      );
    }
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

  return {
    ...(Object.keys(fields).length ? { fields } : {}),
    ...(Object.keys(update).length ? { update } : {}),
    applied,
  };
}
