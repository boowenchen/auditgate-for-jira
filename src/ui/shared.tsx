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

export function useView<T>(name: 'panel' | 'room') {
  const invoke =
    makeInvoke<Record<string, (payload: { operation: string; fingerprint?: string }) => T>>();
  const [data, setData] = useState<T>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  async function load(operation = 'refresh', fingerprint?: string) {
    setBusy(true);
    setError('');
    try {
      setData(await invoke(name, { operation, fingerprint }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load AuditGate. Check Jira permissions.');
    } finally {
      setBusy(false);
    }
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
  return { data, busy, load, feedback };
}

export function ChainBadge({ status }: { status: Verification }) {
  return (
    <Lozenge appearance={!status.valid ? 'removed' : status.count ? 'success' : 'default'} isBold>
      {!status.valid ? `Broken at #${status.brokenAt}` : status.count ? 'Verified' : 'Empty chain'}
    </Lozenge>
  );
}
