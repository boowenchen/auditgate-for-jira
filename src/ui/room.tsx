import React, { useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Link,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Stack,
  Text,
} from '@forge/react';
import { card, ChainBadge, useView } from './shared';
import type { Dashboard } from '../index';

function Metric({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <Box xcss={card}>
      <Stack space="space.100">
        <Text weight="medium">{title}</Text>
        <Heading size="xxlarge">{value}</Heading>
        <Text size="small" color="color.text.subtle">
          {detail}
        </Text>
      </Stack>
    </Box>
  );
}

function Room() {
  const { data, load, busy, feedback } = useView<Dashboard>('room');
  const [all, setAll] = useState(false);
  if (!data) return feedback;
  const { integrity, score, total, ready, attested, gaps, rows } = data;
  const shown = all ? rows : gaps;
  return (
    <Stack space="space.250">
      <Inline alignBlock="center" spread="space-between" shouldWrap>
        <Stack space="space.050">
          <Heading size="large">{data.projectKey} · Change assurance</Heading>
          <Text color="color.text.subtle">PCI DSS · SOC 2 · Fintech change control</Text>
        </Stack>
        <Button isDisabled={busy} iconBefore="refresh" onClick={() => load()}>
          Refresh &amp; verify
        </Button>
      </Inline>
      {feedback}
      {data.truncated && (
        <Text size="small" color="color.text.subtle">
          Scanned the {data.scannedCount} most recently updated issues you can see. Scores and gaps cover
          only this scan.
        </Text>
      )}
      <Inline space="space.150" shouldWrap>
        <Metric
          title="Compliance score"
          value={score === null ? '—' : score + '%'}
          detail={`${ready} of ${total} evaluated issues pass all four controls`}
        />
        <Metric
          title="High-risk exposure"
          value={String(gaps.length)}
          detail="High-risk changes without a current attestation"
        />
        <Metric
          title="Attested changes"
          value={`${attested} / ${total}`}
          detail="Verified for the current issue revision"
        />
      </Inline>
      {score !== null && <ProgressBar value={ready / total} />}
      <Box xcss={card}>
        <Stack space="space.100">
          <Inline alignBlock="center" space="space.150" shouldWrap>
            <Heading size="small">Project ledger</Heading>
            <ChainBadge status={integrity} />
            <Text>{integrity.count} entries · SHA-256</Text>
          </Inline>
          {!integrity.valid ? (
            <Text color="color.text.danger">
              Verification failed. Investigate the ledger before approving releases.
            </Text>
          ) : integrity.count ? (
            <Text size="small">Head · {integrity.headHash}</Text>
          ) : (
            <Text>Record the first attestation from a passing issue to start the chain.</Text>
          )}
        </Stack>
      </Box>
      <Inline space="space.100" shouldWrap alignBlock="center">
        <Button
          isDisabled={busy || data.demoCount > 0}
          appearance={total ? 'default' : 'primary'}
          onClick={() => load('seed')}
        >
          Seed Demo Data
        </Button>
        <Button isDisabled={busy || !data.demoCount} appearance="warning" onClick={() => load('clean')}>
          Clean Demo Data
        </Button>
        <Text size="small">
          Seed creates 12 Jira issues. Clean deletes tracked demo issues and keeps the ledger.
        </Text>
      </Inline>
      {data.message && (
        <SectionMessage>
          <Text>{data.message}</Text>
        </SectionMessage>
      )}
      <Inline alignBlock="center" spread="space-between" shouldWrap>
        <Heading size="medium">
          {all ? 'Evaluated changes' : 'High-risk unattested changes'} · {shown.length}
        </Heading>
        <Button onClick={() => setAll(!all)}>
          {all ? 'Show high-risk gaps' : 'Show evaluated changes'}
        </Button>
      </Inline>
      <DynamicTable
        key={all ? 'all' : 'gaps'}
        rowsPerPage={12}
        emptyView={
          <Text>
            {total
              ? 'No high-risk gaps found in this scan.'
              : 'Seed demo data or create a Jira change to begin.'}
          </Text>
        }
        head={{
          cells: ['Issue', 'Change', 'Risk', 'Missing controls', 'Attestation'].map((content) => ({
            key: content,
            content,
          })),
        }}
        rows={shown.map((r) => ({
          key: r.issueKey,
          cells: [
            { content: <Link href={`/browse/${r.issueKey}`}>{r.issueKey}</Link> },
            {
              content: (
                <Text>
                  {r.demo ? 'Demo · ' : ''}
                  {r.summary}
                </Text>
              ),
            },
            { content: <Lozenge appearance={r.highRisk ? 'removed' : 'default'}>{r.risk}</Lozenge> },
            { content: <Text>{r.missing.join(', ') || 'None'}</Text> },
            {
              content: (
                <Lozenge
                  appearance={
                    r.attested ? 'success' : r.ready && integrity.valid ? 'inprogress' : 'moved'
                  }
                >
                  {r.attested ? 'Attested' : r.ready && integrity.valid ? 'Ready' : 'Blocked'}
                </Lozenge>
              ),
            },
          ],
        }))}
      />
    </Stack>
  );
}
ForgeReconciler.render(<Room />);
