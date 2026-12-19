import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  Code,
  CodeBlock,
  DonutChart,
  DynamicTable,
  EmptyState,
  Heading,
  HorizontalBarChart,
  Inline,
  Link,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Select,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Tag,
  TagGroup,
  Text,
  Textfield,
} from '@forge/react';
import {
  card,
  ChainBadge,
  chartCard,
  filterBox,
  kpiCard,
  policySelectBox,
  shortHash,
  tabPanelBox,
  useView,
} from './shared';
import type { Dashboard } from '../index';
import type { PolicyId } from '../controls';

type FilterMode = 'gaps' | 'all' | 'blocked' | 'ready' | 'attested' | 'drifted';
type SelectOption<T extends string = string> = { label: string; value: T };

const FILTER_OPTIONS: SelectOption<FilterMode>[] = [
  { label: 'High-risk unattested gaps', value: 'gaps' },
  { label: 'All evaluated changes', value: 'all' },
  { label: 'Blocked (missing controls)', value: 'blocked' },
  { label: 'Ready for attestation', value: 'ready' },
  { label: 'Attested (current revision)', value: 'attested' },
  { label: 'Revision drifted', value: 'drifted' },
];

const MCP_ENDPOINT = 'https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807';
const MCP_SETUP_SNIPPET = [
  `# Claude Code (OAuth 2.1 Streamable HTTP)`,
  `claude mcp add --transport http auditgate ${MCP_ENDPOINT}`,
  ``,
  `# MCP Inspector`,
  `npx @modelcontextprotocol/inspector`,
].join('\n');

const MCP_TOOLS = [
  {
    key: 'audit_check_issue',
    verb: 'GET',
    purpose: 'Evaluate 4 controls, detect revision drift, and return revision fingerprint.',
  },
  {
    key: 'audit_list_gaps',
    verb: 'GET',
    purpose: 'Scan bounded project window and list high-risk unattested changes.',
  },
  {
    key: 'audit_verify_chain',
    verb: 'GET',
    purpose: 'Recompute every SHA-256 entry and previousHash link across the project ledger.',
  },
  {
    key: 'audit_record_attestation',
    verb: 'CREATE',
    purpose: 'Append a SHA-256 ledger block only when 4/4 pass and fingerprint matches.',
  },
  {
    key: 'audit_generate_packet',
    verb: 'GET',
    purpose: 'Export a self-contained JSON audit packet with offline SHA-256 verifier.',
  },
];

function Metric({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <Box xcss={kpiCard}>
      <Stack space="space.075">
        <Text weight="medium" color="color.text.subtle">
          {title}
        </Text>
        <Heading size="xxlarge">{value}</Heading>
        <Text size="small" color="color.text.subtle">
          {detail}
        </Text>
      </Stack>
    </Box>
  );
}

function Room() {
  const { data, load, run, busy, feedback } = useView<Dashboard>('room');
  const [filterMode, setFilterMode] = useState<FilterMode>('gaps');
  const [query, setQuery] = useState('');
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyId>('standard');

  useEffect(() => {
    if (data?.policyId) setSelectedPolicy(data.policyId);
  }, [data?.policyId]);

  if (!data) return feedback;

  const {
    integrity,
    score,
    total,
    ready,
    attested,
    gaps,
    rows,
    entries,
    controlStats,
    whatIfSummary,
    policy,
  } = data;

  const readyUnattested = Math.max(0, ready - attested);
  const blockedCount = Math.max(0, total - ready);
  const donutData = [
    { status: 'Attested', count: attested },
    { status: 'Ready', count: readyUnattested },
    { status: 'Blocked', count: blockedCount },
  ].filter((item) => item.count > 0);

  const barData = controlStats.flatMap((stat) => [
    { control: stat.name, outcome: 'Passed', count: stat.passed },
    { control: stat.name, outcome: 'Missing', count: stat.failed },
  ]);

  const normalizedQuery = query.trim().toLowerCase();
  const baseRows = (() => {
    switch (filterMode) {
      case 'gaps':
        return gaps;
      case 'blocked':
        return rows.filter((r) => !r.ready);
      case 'ready':
        return rows.filter((r) => r.ready && !r.attested);
      case 'attested':
        return rows.filter((r) => r.attested);
      case 'drifted':
        return rows.filter((r) => r.drifted);
      default:
        return rows;
    }
  })();

  const shown = normalizedQuery
    ? baseRows.filter(
        (r) =>
          r.issueKey.toLowerCase().includes(normalizedQuery) ||
          r.summary.toLowerCase().includes(normalizedQuery) ||
          r.risk.toLowerCase().includes(normalizedQuery) ||
          r.missing.some((m) => m.toLowerCase().includes(normalizedQuery)),
      )
    : baseRows;

  const policyOptions: SelectOption<PolicyId>[] = whatIfSummary.presetImpacts.map((p) => ({
    label: p.active ? `${p.name} · Active` : p.name,
    value: p.id,
  }));
  const activeFilterOption =
    FILTER_OPTIONS.find((opt) => opt.value === filterMode) ?? FILTER_OPTIONS[0];
  const selectedPolicyOption =
    policyOptions.find((opt) => opt.value === selectedPolicy) ?? policyOptions[0];
  const candidateImpact =
    whatIfSummary.presetImpacts.find((p) => p.id === selectedPolicy) ??
    whatIfSummary.presetImpacts[0];

  return (
    <Stack space="space.250">
      <Inline alignBlock="center" spread="space-between" shouldWrap>
        <Stack space="space.075">
          <Heading size="large">{data.projectKey} · Change assurance</Heading>
          <Text color="color.text.subtle">
            PCI DSS 6.5.1 · SOC 2 CC8.1 · Deterministic Forge Change Governance
          </Text>
          <TagGroup>
            <Tag text="Runs on Atlassian" color="greenLight" isRemovable={false} />
            <Tag text="Zero External Egress" color="blueLight" isRemovable={false} />
            <Tag text={`Policy: ${policy.name}`} color="purpleLight" isRemovable={false} />
            <Tag text="5 Rovo + MCP Tools" color="tealLight" isRemovable={false} />
          </TagGroup>
        </Stack>
        <Inline space="space.100" alignBlock="center">
          <ChainBadge status={integrity} />
          <Button isDisabled={busy} iconBefore="refresh" onClick={() => load()}>
            Refresh &amp; verify
          </Button>
        </Inline>
      </Inline>

      {feedback}

      {data.message && (
        <SectionMessage appearance="information">
          <Text>{data.message}</Text>
        </SectionMessage>
      )}

      {!integrity.valid && (
        <SectionMessage appearance="error" title={`Ledger integrity broken at block #${integrity.brokenAt}`}>
          <Text>
            SHA-256 verification failed. New attestations are halted until the ledger anomaly is investigated.
          </Text>
        </SectionMessage>
      )}

      {data.truncated && (
        <Text size="small" color="color.text.subtle">
          Scanned the {data.scannedCount} most recently updated issues visible to you. Scores, charts, and
          gaps reflect this bounded page.
        </Text>
      )}

      <Tabs id="auditgate-room-tabs">
        <TabList>
          <Tab>Overview &amp; Gaps ({gaps.length})</Tab>
          <Tab>Attestation Ledger ({entries.length})</Tab>
          <Tab>Policy &amp; MCP Readiness</Tab>
        </TabList>

        <TabPanel>
          <Box xcss={tabPanelBox}>
            <Stack space="space.250">
              <Inline space="space.150" shouldWrap>
                <Metric
                  title="Compliance score"
                  value={score === null ? '—' : `${score}%`}
                  detail={`${ready} of ${total} evaluated issues pass all 4 controls`}
                />
                <Metric
                  title="High-risk exposure"
                  value={String(gaps.length)}
                  detail={
                    whatIfSummary.readyHighRiskCount > 0
                      ? `${whatIfSummary.readyHighRiskCount} ready to attest now`
                      : 'High-risk changes without a current attestation'
                  }
                />
                <Metric
                  title="Attested changes"
                  value={`${attested} / ${total}`}
                  detail="Verified for the current issue revision"
                />
                <Metric
                  title="Ledger blocks"
                  value={String(integrity.count)}
                  detail={
                    integrity.count
                      ? `Head ${shortHash(integrity.headHash, 10)}… · SHA-256`
                      : 'Append-only SHA-256 chain'
                  }
                />
              </Inline>

              {score !== null && <ProgressBar value={ready / total} />}

              {total > 0 && (
                <Inline space="space.200" shouldWrap>
                  <Box xcss={chartCard}>
                    <DonutChart
                      data={donutData}
                      colorAccessor="status"
                      valueAccessor="count"
                      labelAccessor="status"
                      title="Change readiness status"
                      subtitle={`${total} evaluated issues`}
                      height={240}
                      showMarkLabels
                      hideMenu
                    />
                  </Box>
                  <Box xcss={chartCard}>
                    <HorizontalBarChart
                      data={barData}
                      xAccessor="control"
                      yAccessor="count"
                      colorAccessor="outcome"
                      title="Control pass vs gap hotspots"
                      subtitle={`Active policy: ${policy.name}`}
                      height={240}
                      hideMenu
                    />
                  </Box>
                </Inline>
              )}

              <Box xcss={card}>
                <Inline space="space.150" alignBlock="center" spread="space-between" shouldWrap>
                  <Inline space="space.100" alignBlock="center" shouldWrap>
                    <Button
                      isDisabled={busy || data.demoCount > 0}
                      appearance={total ? 'default' : 'primary'}
                      onClick={() => load('seed')}
                    >
                      Seed Demo Data
                    </Button>
                    <Button
                      isDisabled={busy || !data.demoCount}
                      appearance="warning"
                      onClick={() => load('clean')}
                    >
                      Clean Demo Data
                    </Button>
                    <Text size="small" color="color.text.subtle">
                      Creates 12 realistic fintech issues. Clean deletes tracked demo issues and preserves the
                      SHA-256 ledger.
                    </Text>
                  </Inline>
                  {whatIfSummary.readyHighRiskCount > 0 && (
                    <Tag
                      text={`What-if: Attesting ${whatIfSummary.readyHighRiskCount} ready high-risk drops exposure ${whatIfSummary.currentExposure} → ${whatIfSummary.projectedExposure}`}
                      color="greenLight"
                      isRemovable={false}
                    />
                  )}
                </Inline>
              </Box>

              <Inline alignBlock="center" spread="space-between" shouldWrap>
                <Inline space="space.100" alignBlock="center">
                  <Heading size="medium">{activeFilterOption.label}</Heading>
                  <Badge appearance={filterMode === 'gaps' && shown.length > 0 ? 'important' : 'default'}>
                    {shown.length}
                  </Badge>
                </Inline>
                <Inline space="space.100" alignBlock="center" shouldWrap>
                  <Box xcss={filterBox}>
                    <Select
                      inputId="auditgate-filter-select"
                      options={FILTER_OPTIONS}
                      value={activeFilterOption}
                      onChange={(opt) => {
                        const value = (opt as SelectOption<FilterMode> | null)?.value;
                        if (value) setFilterMode(value);
                      }}
                    />
                  </Box>
                  <Box xcss={filterBox}>
                    <Textfield
                      name="auditgateSearch"
                      placeholder="Filter key, summary, control…"
                      value={query}
                      onChange={(e) => setQuery(String(e.target.value ?? ''))}
                    />
                  </Box>
                </Inline>
              </Inline>

              <DynamicTable
                key={`${filterMode}-${shown.length}`}
                rowsPerPage={12}
                emptyView={
                  <EmptyState
                    header={total ? 'No matching changes in this view' : 'No Jira changes scanned yet'}
                    description={
                      total
                        ? 'Try another status filter or clear the search query.'
                        : 'Click Seed Demo Data above or create a Jira change to begin.'
                    }
                  />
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
                    {
                      content: (
                        <Lozenge
                          appearance={
                            r.highRisk ? 'removed' : r.risk === 'unclassified' ? 'moved' : 'default'
                          }
                        >
                          {r.risk}
                        </Lozenge>
                      ),
                    },
                    { content: <Text>{r.missing.join(', ') || 'None'}</Text> },
                    {
                      content: (
                        <Lozenge
                          appearance={
                            r.attested
                              ? 'success'
                              : r.drifted
                                ? 'moved'
                                : r.ready && integrity.valid
                                  ? 'inprogress'
                                  : 'default'
                          }
                          isBold={r.attested || r.drifted}
                        >
                          {r.attested
                            ? 'Attested'
                            : r.drifted
                              ? 'Drifted'
                              : r.ready && integrity.valid
                                ? 'Ready'
                                : 'Blocked'}
                        </Lozenge>
                      ),
                    },
                  ],
                }))}
              />
            </Stack>
          </Box>
        </TabPanel>

        <TabPanel>
          <Box xcss={tabPanelBox}>
            <Stack space="space.200">
              <Box xcss={card}>
                <Stack space="space.100">
                  <Inline alignBlock="center" space="space.150" spread="space-between" shouldWrap>
                    <Inline alignBlock="center" space="space.100" shouldWrap>
                      <Heading size="small">SHA-256 Attestation Ledger</Heading>
                      <ChainBadge status={integrity} />
                      <Badge>{integrity.count}</Badge>
                    </Inline>
                    <Text size="small" color="color.text.subtle">
                      Canonical key-sorted JSON · Append-only project chain
                    </Text>
                  </Inline>
                  {integrity.count > 0 ? (
                    <Inline space="space.100" alignBlock="center" shouldWrap>
                      <Text size="small" weight="medium">
                        Head hash:
                      </Text>
                      <Code>{integrity.headHash}</Code>
                    </Inline>
                  ) : (
                    <Text color="color.text.subtle">
                      Record the first attestation from any passing issue panel to mint block #1.
                    </Text>
                  )}
                </Stack>
              </Box>

              {entries.length === 0 ? (
                <EmptyState
                  header="No ledger blocks recorded yet"
                  description="Open a passing issue (4/4 controls green) and click Record attestation to append the genesis SHA-256 block."
                />
              ) : (
                <DynamicTable
                  rowsPerPage={15}
                  head={{
                    cells: [
                      'Block',
                      'Issue',
                      'Revision state',
                      'Actor',
                      'Recorded (UTC)',
                      'Prev → Entry SHA-256',
                    ].map((content) => ({ key: content, content })),
                  }}
                  rows={entries.map((entry) => ({
                    key: `block-${entry.sequence}`,
                    cells: [
                      { content: <Code>#{entry.sequence}</Code> },
                      {
                        content: (
                          <Inline space="space.075" alignBlock="center">
                            <Link href={`/browse/${entry.issueKey}`}>{entry.issueKey}</Link>
                            {entry.demo && <Lozenge appearance="default">Demo</Lozenge>}
                          </Inline>
                        ),
                      },
                      {
                        content: (
                          <Lozenge
                            appearance={
                              entry.status === 'current'
                                ? 'success'
                                : entry.status === 'superseded'
                                  ? 'moved'
                                  : 'default'
                            }
                            isBold={entry.status === 'current'}
                          >
                            {entry.status === 'current'
                              ? 'Current'
                              : entry.status === 'superseded'
                                ? 'Superseded'
                                : 'Historical'}
                          </Lozenge>
                        ),
                      },
                      { content: <Code>{entry.actor}</Code> },
                      { content: <Text size="small">{entry.at}</Text> },
                      {
                        content: (
                          <Code>
                            {shortHash(entry.previousHash, 8)} → {shortHash(entry.hash, 12)}
                          </Code>
                        ),
                      },
                    ],
                  }))}
                />
              )}
            </Stack>
          </Box>
        </TabPanel>

        <TabPanel>
          <Box xcss={tabPanelBox}>
            <Stack space="space.250">
              <Box xcss={card}>
                <Stack space="space.150">
                  <Inline alignBlock="center" spread="space-between" shouldWrap>
                    <Stack space="space.050">
                      <Heading size="small">Project Policy Preset &amp; What-If Simulation</Heading>
                      <Text size="small" color="color.text.subtle">
                        Stored per project in Forge KVS (`policy:&lt;projectId&gt;`). Changing policy updates
                        the revision digest so active changes require re-verification under the new rules.
                      </Text>
                    </Stack>
                    <Lozenge appearance="inprogress" isBold>
                      Active: {policy.name}
                    </Lozenge>
                  </Inline>

                  <Inline space="space.150" alignBlock="center" shouldWrap>
                    <Box xcss={policySelectBox}>
                      <Select
                        inputId="auditgate-policy-select"
                        options={policyOptions}
                        value={selectedPolicyOption}
                        isDisabled={busy}
                        onChange={(opt) => {
                          const value = (opt as SelectOption<PolicyId> | null)?.value;
                          if (value) setSelectedPolicy(value);
                        }}
                      />
                    </Box>
                    <Button
                      appearance="primary"
                      isDisabled={busy || selectedPolicy === data.policyId}
                      onClick={() => run('savePolicy', { policyId: selectedPolicy })}
                    >
                      Apply project policy
                    </Button>
                  </Inline>

                  {candidateImpact && (
                    <SectionMessage
                      appearance={candidateImpact.newlyBlocked > 0 ? 'warning' : 'information'}
                      title={`What-if impact: ${candidateImpact.name}`}
                    >
                      <Stack space="space.050">
                        <Text>{candidateImpact.description}</Text>
                        <Text>
                          Projected compliance score across {total} scanned issues:{' '}
                          {candidateImpact.score === null ? '—' : `${candidateImpact.score}%`} (
                          {candidateImpact.readyCount}/{total} passing ·{' '}
                          {candidateImpact.newlyBlocked} newly blocked · {candidateImpact.newlyPassing}{' '}
                          newly passing).
                        </Text>
                      </Stack>
                    </SectionMessage>
                  )}

                  <DynamicTable
                    head={{
                      cells: ['Control', 'Framework', 'Active rule'].map((content) => ({
                        key: content,
                        content,
                      })),
                    }}
                    rows={[
                      {
                        key: 'reviewers',
                        cells: [
                          { content: <Text weight="medium">Dual reviewer sign-off</Text> },
                          { content: <Tag text="SOC 2 · CC8.1" color="blueLight" isRemovable={false} /> },
                          {
                            content: (
                              <Text>
                                {policy.minReviewers} distinct Jira reviewer
                                {policy.minReviewers === 1 ? '' : 's'} signed on the current revision digest
                              </Text>
                            ),
                          },
                        ],
                      },
                      {
                        key: 'risk',
                        cells: [
                          { content: <Text weight="medium">Risk tier</Text> },
                          {
                            content: (
                              <Tag text="Fintech change control" color="purpleLight" isRemovable={false} />
                            ),
                          },
                          {
                            content: (
                              <Text>Exactly one label: risk-high, risk-medium, or risk-low</Text>
                            ),
                          },
                        ],
                      },
                      {
                        key: 'rollback',
                        cells: [
                          { content: <Text weight="medium">Rollback plan</Text> },
                          { content: <Tag text="PCI DSS · 6.5.1" color="tealLight" isRemovable={false} /> },
                          {
                            content: (
                              <Text>
                                Non-placeholder Rollback: line with at least {policy.minRollbackChars}{' '}
                                characters
                              </Text>
                            ),
                          },
                        ],
                      },
                      {
                        key: 'evidence',
                        cells: [
                          { content: <Text weight="medium">Evidence</Text> },
                          {
                            content: (
                              <Tag text="PCI DSS · 6.5.1 / SOC 2" color="greenLight" isRemovable={false} />
                            ),
                          },
                          {
                            content: (
                              <Text>
                                {policy.requireAttachment
                                  ? 'At least 1 Jira file attachment directly on the issue'
                                  : 'At least 1 Jira file attachment or valid Evidence: https://… link'}
                              </Text>
                            ),
                          },
                        ],
                      },
                    ]}
                  />
                </Stack>
              </Box>

              <Box xcss={card}>
                <Stack space="space.150">
                  <Inline alignBlock="center" spread="space-between" shouldWrap>
                    <Heading size="small">Rovo Agent &amp; External MCP Tools (5 Shared Actions)</Heading>
                    <Lozenge appearance="success" isBold>
                      OAuth 2.1 Ready
                    </Lozenge>
                  </Inline>
                  <Text size="small" color="color.text.subtle">
                    All 5 tools run identically via Jira Rovo Chat (AuditGate Agent) and Atlassian Forge MCP
                    Edge. Enable external tools in Admin → Connected apps → AuditGate for Jira → Enable tools.
                  </Text>
                  <DynamicTable
                    head={{
                      cells: ['Tool key', 'Verb', 'Capability'].map((content) => ({
                        key: content,
                        content,
                      })),
                    }}
                    rows={MCP_TOOLS.map((tool) => ({
                      key: tool.key,
                      cells: [
                        { content: <Code>{tool.key}</Code> },
                        {
                          content: (
                            <Lozenge appearance={tool.verb === 'CREATE' ? 'moved' : 'inprogress'}>
                              {tool.verb}
                            </Lozenge>
                          ),
                        },
                        { content: <Text>{tool.purpose}</Text> },
                      ],
                    }))}
                  />
                  <CodeBlock language="bash" text={MCP_SETUP_SNIPPET} />
                </Stack>
              </Box>
            </Stack>
          </Box>
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

ForgeReconciler.render(<Room />);
