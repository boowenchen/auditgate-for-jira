import React, { useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Checkbox,
  Code,
  CodeBlock,
  Heading,
  Inline,
  Lozenge,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  ProgressTracker,
  SectionMessage,
  Select,
  Stack,
  Tag,
  TagGroup,
  Text,
} from '@forge/react';
import { card, ChainBadge, shortHash, useView } from './shared';
import {
  buildReadinessStages,
  getPolicyPreset,
  remediationTemplateLines,
  reviewerControlName,
  type RiskLabel,
} from '../policy-shared';
import type { Packet } from '../chain';

type PanelPayload = {
  packet: Packet;
  reviewed: boolean;
  notice?: string;
  applied?: string[];
};

type RiskOption = { label: string; value: RiskLabel };
const RISK_OPTIONS: RiskOption[] = [
  { label: 'risk-high (Production payment / high-impact)', value: 'risk-high' },
  { label: 'risk-medium (Standard service change)', value: 'risk-medium' },
  { label: 'risk-low (Low-risk config / copy)', value: 'risk-low' },
];

function Panel() {
  const { data, load, run, busy, feedback } = useView<PanelPayload>('panel');
  const [exporting, setExporting] = useState(false);
  const [remediateOpen, setRemediateOpen] = useState(false);
  const [applyRisk, setApplyRisk] = useState(true);
  const [riskLabel, setRiskLabel] = useState<RiskLabel>('risk-high');
  const [applyRollback, setApplyRollback] = useState(true);
  const [applyEvidence, setApplyEvidence] = useState(true);

  if (!data) return feedback;

  const { packet, reviewed, notice } = data;
  const { check, integrity, attestation, priorAttestation, drifted, verifySnippet } = packet;
  const passed = check.controls.length - check.missing.length;
  const preset = getPolicyPreset(check.policyId);
  const reviewerControl = reviewerControlName(check.requiredReviewers);

  const canAddRisk = check.missing.includes('Risk tier') && !check.hasRiskLabels;
  const missingRollback = check.missing.includes('Rollback plan');
  const missingEvidence = check.missing.includes('Evidence');
  const canAppendRollback = missingRollback && !check.hasRollbackLine;
  const canAppendEvidence = missingEvidence && !check.hasEvidenceLine;
  const canRemediate = canAddRisk || canAppendRollback || canAppendEvidence;

  const templates = remediationTemplateLines(check.policyId);
  const previewLines: string[] = [];
  if (canAddRisk && applyRisk) previewLines.push(`+ Label (atomic add): ${riskLabel}`);
  if (canAppendRollback && applyRollback) previewLines.push(`+ Description: ${templates.rollback}`);
  if (canAppendEvidence && applyEvidence) previewLines.push(`+ Description: ${templates.evidence}`);

  async function refresh(operation: string) {
    setExporting(false);
    await load(operation, check.fingerprint);
  }

  function openRemediation() {
    setApplyRisk(canAddRisk);
    setApplyRollback(canAppendRollback);
    setApplyEvidence(canAppendEvidence);
    setRemediateOpen(true);
  }

  async function submitRemediation() {
    const res = await run('remediateIssue', {
      fingerprint: check.fingerprint,
      addRiskLabel: canAddRisk && applyRisk ? riskLabel : undefined,
      addRollbackTemplate: canAppendRollback && applyRollback,
      addEvidenceTemplate: canAppendEvidence && applyEvidence,
    });
    if (res) {
      setRemediateOpen(false);
      setExporting(false);
    }
  }

  const selectedRiskOption = RISK_OPTIONS.find((o) => o.value === riskLabel) ?? RISK_OPTIONS[0];
  const stages = buildReadinessStages({
    missing: check.missing,
    approvalsCount: check.approvals.length,
    requiredReviewers: check.requiredReviewers,
    ready: check.ready,
    attestationSequence: attestation?.sequence ?? null,
    drifted,
  });

  return (
    <Stack space="space.150">
      {feedback}

      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Stack space="space.050">
          <Heading size="medium">
            {check.issueKey} · {passed} of 4 controls
          </Heading>
          <TagGroup>
            <Tag text={preset.name} color="purpleLight" />
            <Tag text="Runs on Atlassian" color="greenLight" />
          </TagGroup>
        </Stack>
        <Lozenge
          appearance={
            attestation ? 'success' : drifted ? 'moved' : check.ready ? 'inprogress' : 'removed'
          }
          isBold
        >
          {attestation
            ? `Attested #${attestation.sequence}`
            : drifted
              ? 'Revision drifted'
              : check.ready
                ? 'Ready'
                : 'Action needed'}
        </Lozenge>
      </Inline>

      <ProgressTracker items={stages} spacing="compact" />

      {priorAttestation && (
        <SectionMessage
          appearance="warning"
          title={`Revision drifted since Attestation #${priorAttestation.sequence}`}
        >
          <Stack space="space.050">
            <Text>
              Block #{priorAttestation.sequence} (<Code>{shortHash(priorAttestation.hash, 16)}…</Code>,
              recorded {priorAttestation.at}) remains immutable in the project ledger, but this issue was
              modified after attestation.
            </Text>
            <Text size="small">
              The prior revision fingerprint is now superseded. Complete review and record a new attestation
              for this revision.
            </Text>
          </Stack>
        </SectionMessage>
      )}

      {notice && (
        <SectionMessage appearance="success">
          <Text>{notice}</Text>
        </SectionMessage>
      )}

      {check.demo && (
        <SectionMessage appearance="information">
          <Text>Demo issue · Initial approvals and evidence links are simulated.</Text>
        </SectionMessage>
      )}

      {check.controls.map((c) => (
        <Box key={c.name} xcss={card}>
          <Stack space="space.075">
            <Inline alignBlock="center" spread="space-between" shouldWrap>
              <Inline alignBlock="center" space="space.100" shouldWrap>
                <Lozenge appearance={c.pass ? 'success' : 'removed'} isBold>
                  {c.pass ? 'Pass' : 'Fail'}
                </Lozenge>
                <Text weight="bold">{c.name}</Text>
              </Inline>
              <Tag text={c.framework} color="blueLight" />
            </Inline>

            <Text>{c.detail}</Text>

            {c.name === reviewerControl && check.approvals.length > 0 && (
              <Stack space="space.050">
                {check.approvals.map((approval) => (
                  <Inline key={approval.accountId} space="space.075" alignBlock="center" shouldWrap>
                    <Lozenge appearance={approval.simulated ? 'default' : 'success'}>
                      {approval.simulated ? 'Simulated' : 'Verified Jira User'}
                    </Lozenge>
                    <Code>{approval.accountId}</Code>
                    <Text size="small" color="color.text.subtle">
                      {approval.at}
                    </Text>
                  </Inline>
                ))}
              </Stack>
            )}

            {c.name === 'Rollback plan' && check.rollback && (
              <Box>
                <Code>{check.rollback}</Code>
              </Box>
            )}

            {c.name === 'Evidence' && (check.files.length > 0 || check.links.length > 0) && (
              <Stack space="space.050">
                {check.files.map((file) => (
                  <Text key={file.id} size="small">
                    Attachment: <Code>{file.filename}</Code>
                  </Text>
                ))}
                {check.links.map((href) => (
                  <Text key={href} size="small">
                    Link: <Code>{href}</Code>
                  </Text>
                ))}
              </Stack>
            )}
          </Stack>
        </Box>
      ))}

      <Inline space="space.100" alignBlock="center" shouldWrap>
        <ChainBadge status={integrity} />
        <Text size="small">
          SHA-256 · {integrity.count} project blocks · Revision <Code>{shortHash(check.revision, 10)}</Code>
        </Text>
      </Inline>

      {attestation && (
        <SectionMessage appearance="success" title={`Attestation #${attestation.sequence} verified`}>
          <Text>
            Recorded {attestation.at} by <Code>{attestation.actor}</Code> ·{' '}
            <Code>{shortHash(attestation.hash, 16)}…</Code>
          </Text>
        </SectionMessage>
      )}

      {!integrity.valid && (
        <SectionMessage appearance="error">
          <Text>Integrity check failed. Attestations are blocked pending investigation.</Text>
        </SectionMessage>
      )}

      <Inline space="space.100" shouldWrap>
        {check.approvals.length < check.requiredReviewers && (
          <Button isDisabled={busy || reviewed} onClick={() => refresh('sign')}>
            {reviewed ? 'Review signed' : 'Sign this review'}
          </Button>
        )}
        <Button
          appearance="primary"
          isDisabled={busy || !check.ready || !!attestation || !integrity.valid}
          onClick={() => refresh('attest')}
        >
          {drifted ? 'Record renewed attestation' : 'Record attestation'}
        </Button>
        {canRemediate && (
          <Button isDisabled={busy} onClick={openRemediation}>
            Insert remediation template
          </Button>
        )}
        <Button isDisabled={busy} onClick={() => setExporting(!exporting)}>
          {exporting ? 'Hide packet' : 'Export Audit Packet'}
        </Button>
        <Button isDisabled={busy} onClick={() => refresh('refresh')}>
          Refresh
        </Button>
      </Inline>

      {exporting && (
        <Stack space="space.150">
          <Heading size="small">Audit Packet · {packet.generatedAt}</Heading>
          <Text size="small">{packet.summary}</Text>
          <CodeBlock language="json" showLineNumbers text={JSON.stringify(packet, null, 2)} />
          <Heading size="xsmall">
            Entry SHA-256 Checksum &amp; Binding Verifier (save JSON as {check.issueKey}-audit.json)
          </Heading>
          <CodeBlock language="bash" text={verifySnippet} />
          <Text size="small" color="color.text.subtle">
            {packet.notice}
          </Text>
        </Stack>
      )}

      <ModalTransition>
        {remediateOpen && (
          <Modal onClose={() => setRemediateOpen(false)}>
            <ModalHeader>
              <ModalTitle>Guided Remediation · {check.issueKey}</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <SectionMessage appearance="information">
                  <Text>
                    Applies selected fields to Jira using your permissions (Edit Issues required). Templates
                    start with TBD so controls remain failed until real recovery steps and evidence are
                    provided. Reviewer sign-offs are never fabricated.
                  </Text>
                </SectionMessage>

                {canAddRisk && (
                  <Stack space="space.075">
                    <Checkbox
                      label="Add risk tier label"
                      isChecked={applyRisk}
                      onChange={(e) => setApplyRisk(Boolean(e.target.checked))}
                    />
                    {applyRisk && (
                      <Select
                        id="auditgate-remediate-risk"
                        options={RISK_OPTIONS}
                        value={selectedRiskOption}
                        onChange={(opt) => {
                          const value = (opt as RiskOption | null)?.value;
                          if (value) setRiskLabel(value);
                        }}
                      />
                    )}
                  </Stack>
                )}

                {canAppendRollback && (
                  <Checkbox
                    label="Append Rollback plan template paragraph (TBD placeholder)"
                    isChecked={applyRollback}
                    onChange={(e) => setApplyRollback(Boolean(e.target.checked))}
                  />
                )}
                {missingRollback && check.hasRollbackLine && (
                  <Text size="small" color="color.text.subtle">
                    An existing Rollback: line is already present — edit it directly in Jira to meet the{' '}
                    {preset.minRollbackChars}-character requirement.
                  </Text>
                )}

                {canAppendEvidence && (
                  <Checkbox
                    label="Append Evidence template paragraph (TBD placeholder)"
                    isChecked={applyEvidence}
                    onChange={(e) => setApplyEvidence(Boolean(e.target.checked))}
                  />
                )}
                {missingEvidence && check.hasEvidenceLine && (
                  <Text size="small" color="color.text.subtle">
                    An existing Evidence: line is already present — edit it directly in Jira or attach a file.
                  </Text>
                )}

                <Stack space="space.050">
                  <Text weight="medium">Preview changes to be written to {check.issueKey}</Text>
                  <CodeBlock
                    language="text"
                    text={
                      previewLines.length
                        ? previewLines.join('\n')
                        : 'Select at least one remediation item above.'
                    }
                  />
                </Stack>
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" isDisabled={busy} onClick={() => setRemediateOpen(false)}>
                Cancel
              </Button>
              <Button
                appearance="primary"
                isDisabled={busy || !previewLines.length}
                onClick={() => void submitRemediation()}
              >
                Apply to Jira
              </Button>
            </ModalFooter>
          </Modal>
        )}
      </ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<Panel />);
