import { startTransition, useEffect, useState } from 'react';
import { Logo } from '@/components/Logo';
import { RestingCard } from '@/components/RestingCard';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { AddSiteForm } from '@/components/AddSiteForm';
import { BlockedSiteList } from '@/components/BlockedSiteList';
import { addSite, setSiteEnabled } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { blockedSites } from '@/lib/storage';
import { gardenState } from './gardenState';

export function App() {
  // null until storage has been read, so the empty state doesn't flash.
  const [sites, setSites] = useState<BlockedSite[] | null>(null);

  useEffect(() => {
    let active = true;
    blockedSites.getValue().then(
      (value) => {
        if (active) setSites(value);
      },
      (error: unknown) => {
        console.error('Garden: could not read the block list', error);
      },
    );
    // Storage is the source of truth; the list re-renders on every change.
    // A change that adds a site goes through a transition, so its row
    // animates in; anything else (a toggle) applies at once.
    const unwatch = blockedSites.watch((value, previous) => {
      const gainsSite = value.some(
        (site) => !previous.some((old) => old.hostname === site.hostname),
      );
      if (gainsSite) {
        startTransition(() => {
          setSites(value);
        });
      } else {
        setSites(value);
      }
    });
    return () => {
      active = false;
      unwatch();
    };
  }, []);

  async function handleAdd(input: string): Promise<string | null> {
    const result = addSite(await blockedSites.getValue(), input);
    if (!result.ok) {
      switch (result.reason) {
        case 'invalid':
          return 'That doesn’t look like a web address';
        case 'duplicate':
          return `${result.hostname ?? 'That site'} is already in your garden`;
      }
    }
    await blockedSites.setValue(result.sites);
    return null;
  }

  async function handleToggle(hostname: string, enabled: boolean) {
    await blockedSites.setValue(setSiteEnabled(await blockedSites.getValue(), hostname, enabled));
  }

  const state = gardenState(sites ?? []);

  return (
    // A fixed height, the browser's limit for popups: a popup that resized with
    // its content would cancel the view transitions on the list.
    <Stack as="main" style={{ height: '37.5rem' }}>
      <Stack direction="horizontal" align="center" gap="$3" p-x="$5" p-t="$5" p-b="$1">
        <Logo size={40} />
        <Text variant="title-2" as="h1">
          Garden
        </Text>
      </Stack>
      {/* Hidden until storage has been read, so the empty card doesn't flash. */}
      {sites !== null && (
        <Stack gap="$5" p-x="$5" p-t="$4" p-b="$5" style={{ flex: '1 1 auto', minHeight: 0 }}>
          <RestingCard title={state.title}>{state.line}</RestingCard>
          <AddSiteForm onAdd={handleAdd} />
          {/* Mounted even while empty: React doesn't animate a row in when the
              list around it mounts in the same update. */}
          <Stack as="section" gap="$1" style={{ flex: '1 1 auto', minHeight: 0 }}>
            <Text variant="title-3" as="h2">
              Manage your sites
            </Text>
            <BlockedSiteList
              sites={sites}
              onToggle={(hostname, enabled) => {
                handleToggle(hostname, enabled).catch((error: unknown) => {
                  console.error('Garden: could not update the site', error);
                });
              }}
            />
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}
