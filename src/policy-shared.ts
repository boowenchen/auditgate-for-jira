// Pure browser-safe policy definitions and remediation helpers.
// Must never import Node built-ins (node:*) or Forge server SDKs so UI Kit 2 bundles cleanly.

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
    description:
      '2 distinct Jira reviewers, 32-char rollback plan, and direct Jira file attachment required.',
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

export function reviewerControlName(minReviewers: number): string {
  return minReviewers >= 2 ? 'Dual reviewer sign-off' : 'Single reviewer sign-off';
}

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

export type TrackerStatus = 'visited' | 'current' | 'unvisited' | 'disabled';
export type ProgressStage = {
  id: string;
  label: string;
  percentageComplete: number;
  status: TrackerStatus;
};

/**
 * Computes the 4-stage issue readiness tracker with strictly at most one 'current' stage.
 */
export function buildReadinessStages(input: {
  missing: string[];
  approvalsCount: number;
  requiredReviewers: number;
  ready: boolean;
  attestationSequence: number | null;
  drifted: boolean;
}): ProgressStage[] {
  const reviewerCtrl = reviewerControlName(input.requiredReviewers);
  const riskPass = !input.missing.includes('Risk tier');
  const rollbackPass = !input.missing.includes('Rollback plan');
  const evidencePass = !input.missing.includes('Evidence');
  const metadataPassed = [riskPass, rollbackPass, evidencePass].filter(Boolean).length;
  const metadataDone = metadataPassed === 3;
  const reviewDone = !input.missing.includes(reviewerCtrl);
  const reviewPct = Math.min(
    100,
    Math.round((100 * input.approvalsCount) / Math.max(1, input.requiredReviewers)),
  );
  const attested = input.attestationSequence !== null;

  let statuses: [TrackerStatus, TrackerStatus, TrackerStatus, TrackerStatus];
  if (attested) {
    statuses = ['visited', 'visited', 'visited', 'visited'];
  } else if (!metadataDone) {
    statuses = ['current', 'unvisited', 'unvisited', 'unvisited'];
  } else if (!reviewDone) {
    statuses = ['visited', 'current', 'unvisited', 'unvisited'];
  } else if (!input.ready) {
    statuses = ['visited', 'visited', 'current', 'unvisited'];
  } else {
    statuses = ['visited', 'visited', 'visited', 'current'];
  }

  return [
    {
      id: 'metadata',
      label: `Policy metadata (${metadataPassed}/3)`,
      percentageComplete: Math.round((100 * metadataPassed) / 3),
      status: statuses[0],
    },
    {
      id: 'review',
      label: `Review (${input.approvalsCount}/${input.requiredReviewers})`,
      percentageComplete: reviewPct,
      status: statuses[1],
    },
    {
      id: 'ready',
      label: 'Ready (4/4)',
      percentageComplete: input.ready ? 100 : 0,
      status: statuses[2],
    },
    {
      id: 'attested',
      label: attested
        ? `Attested #${input.attestationSequence}`
        : input.drifted
          ? 'Re-attestation needed'
          : 'SHA-256 attested',
      percentageComplete: attested ? 100 : 0,
      status: statuses[3],
    },
  ];
}
