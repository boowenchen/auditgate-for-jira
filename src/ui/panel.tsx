import React, { useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Stack,
  Text,
  TextArea,
} from '@forge/react';
import { card, ChainBadge, useView } from './shared';
import type { Packet } from '../chain';

function Panel() {
  const { data, load, busy, feedback } = useView<{ packet: Packet; reviewed: boolean }>('panel');
  const [exporting, setExporting] = useState(false);
  if (!data) return feedback;
  const { packet, reviewed } = data;
  const { check, integrity, attestation } = packet;
  const passed = check.controls.length - check.missing.length;
  async function refresh(operation: string) {
    setExporting(false);
    await load(operation, check.fingerprint);
  }
  return (
    <Stack space="space.150">
      {feedback}
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Heading size="medium">
          {check.issueKey} · {passed} of 4 controls
        </Heading>
        <Lozenge appearance={attestation ? 'success' : check.ready ? 'inprogress' : 'moved'} isBold>
          {attestation ? 'Attested' : check.ready ? 'Ready' : 'Action needed'}
        </Lozenge>
      </Inline>
      <ProgressBar value={passed / 4} />
      {check.demo && (
        <SectionMessage appearance="warning">
          <Text>Demo issue · Initial approvals and evidence are simulated.</Text>
        </SectionMessage>
      )}
      {check.controls.map((c) => (
        <Box key={c.name} xcss={card}>
          <Stack space="space.050">
            <Inline alignBlock="center" space="space.100" shouldWrap>
              <Lozenge appearance={c.pass ? 'success' : 'removed'}>{c.pass ? 'Pass' : 'Fail'}</Lozenge>
              <Text weight="bold">{c.name}</Text>
            </Inline>
            <Text>{c.detail}</Text>
            <Text size="small" color="color.text.subtlest">
              {c.framework}
            </Text>
          </Stack>
        </Box>
      ))}
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <ChainBadge status={integrity} />
        <Text>SHA-256 · {integrity.count} project entries</Text>
      </Inline>
      {attestation && (
        <SectionMessage appearance="success" title={`Attestation #${attestation.sequence}`}>
          <Text>
            {attestation.at} · {attestation.hash.slice(0, 16)}…
          </Text>
        </SectionMessage>
      )}
      {!integrity.valid && (
        <SectionMessage appearance="error">
          <Text>Integrity check failed. Attestations are blocked pending investigation.</Text>
        </SectionMessage>
      )}
      <Inline space="space.100" shouldWrap>
        {check.approvals.length < 2 && (
          <Button isDisabled={busy || reviewed} onClick={() => refresh('sign')}>
            {reviewed ? 'Review signed' : 'Sign this review'}
          </Button>
        )}
        <Button
          appearance="primary"
          isDisabled={busy || !check.ready || !!attestation || !integrity.valid}
          onClick={() => refresh('attest')}
        >
          Record attestation
        </Button>
        <Button isDisabled={busy} onClick={() => setExporting(!exporting)}>
          {exporting ? 'Hide packet' : 'Export Audit Packet'}
        </Button>
        <Button isDisabled={busy} onClick={() => refresh('refresh')}>
          Refresh
        </Button>
      </Inline>
      {exporting && (
        <Stack space="space.100">
          <Heading size="small">Audit Packet · {packet.generatedAt}</Heading>
          <Text>{packet.summary}</Text>
          <Text>Select all in the field and copy to {check.issueKey}-audit.json.</Text>
          <TextArea
            name="auditPacket"
            isMonospaced
            isReadOnly
            minimumRows={10}
            value={JSON.stringify(packet, null, 2)}
          />
          <Text size="small">{packet.notice}</Text>
        </Stack>
      )}
    </Stack>
  );
}
ForgeReconciler.render(<Panel />);
