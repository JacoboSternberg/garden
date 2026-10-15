import { useEffect, useState } from 'react';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { AddSiteForm } from '@/components/AddSiteForm';
import { BlockedSiteList } from '@/components/BlockedSiteList';
import { addSite, removeSite } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { blockedSites } from '@/lib/storage';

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
    const unwatch = blockedSites.watch(setSites);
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
          return 'That doesn’t look like a website address.';
        case 'duplicate':
          return `${result.hostname ?? 'That site'} is already set aside.`;
      }
    }
    await blockedSites.setValue(result.sites);
    return null;
  }

  async function handleRemove(hostname: string) {
    await blockedSites.setValue(removeSite(await blockedSites.getValue(), hostname));
  }

  return (
    <Stack as="main" gap="$4" p="$5">
      <Text variant="title-2" as="h1">
        Garden
      </Text>
      <AddSiteForm onAdd={handleAdd} />
      {sites !== null && (
        <BlockedSiteList
          sites={sites}
          onRemove={(hostname) => {
            handleRemove(hostname).catch((error: unknown) => {
              console.error('Garden: could not remove the site', error);
            });
          }}
        />
      )}
    </Stack>
  );
}
