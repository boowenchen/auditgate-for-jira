import React, { useEffect, useState } from 'react';
import { makeInvoke } from '@forge/bridge';
import { Button, Inline, Lozenge, SectionMessage, Spinner, Text, xcss } from '@forge/react';
import type { Verification } from '../chain';

export const card = xcss({
  backgroundColor: 'color.background.neutral.subtle',
  borderRadius: 'radius.large',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderColor: 'color.border',
  padding: 'space.200',
});

export const kpiCard = xcss({
  backgroundColor: 'color.background.neutral.subtle',
  borderRadius: 'radius.large',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderColor: 'color.border',
  padding: 'space.200',
  minWidth: '200px',
});

export const chartCard = xcss({
  backgroundColor: 'color.background.neutral.subtle',
  borderRadius: 'radius.large',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderColor: 'color.border',
  padding: 'space.200',
  minWidth: '320px',
});

export const tabPanelBox = xcss({
  paddingBlockStart: 'space.200',
  width: '100%',
});

export const filterBox = xcss({
  minWidth: '220px',
});

export const policySelectBox = xcss({
  minWidth: '320px',
});

export function shortHash(hash: string, length = 12) {
  return hash.length > length ? hash.slice(0, length) : hash;
}

export function useView<T>(name: 'panel' | 'room') {
  const invoke = makeInvoke<Record<string, (payload: Record<string, unknown>) => T>>();
  const [data, setData] = useState<T>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  async function run(resolverName: string, payload: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const next = await invoke(resolverName, payload);
      setData(next);
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load AuditGate. Check Jira permissions.');
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  function load(operation = 'refresh', fingerprint?: string) {
    return run(name, { operation, fingerprint });
  }

  useEffect(() => {
    void load();
  }, [name]);

  const feedback = error ? (
    <SectionMessage appearance="error" title="Could not complete the request">
      <Text>{error}</Text>
      <Button onClick={() => load()}>Refresh</Button>
    </SectionMessage>
  ) : busy ? (
    <Inline space="space.100" alignBlock="center">
      <Spinner size="small" />
      <Text>Checking Jira and verifying the ledger…</Text>
    </Inline>
  ) : null;

  return { data, busy, load, run, feedback };
}

export function ChainBadge({ status }: { status: Verification }) {
  return (
    <Lozenge appearance={!status.valid ? 'removed' : status.count ? 'success' : 'default'} isBold>
      {!status.valid ? `Broken at #${status.brokenAt}` : status.count ? 'Verified' : 'Empty chain'}
    </Lozenge>
  );
}
