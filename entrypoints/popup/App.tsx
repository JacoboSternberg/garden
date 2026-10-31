import { startTransition, useEffect, useState } from 'react';
import { Logo } from '@/components/base/Logo';
import { RestingCard } from '@/components/app/RestingCard';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import { ToastStack, useToasts } from '@/components/base/ToastStack';
import { AddSiteForm } from '@/components/app/AddSiteForm';
import { BlockedSiteList } from '@/components/app/BlockedSiteList';
import { ScheduleModal } from '@/components/app/ScheduleModal';
import { addSite, removeSite, restoreSite, setSiteEnabled, setSiteSchedule } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import type { TimeRange } from '@/lib/time';
import { blockedSites } from '@/lib/storage';
import { gardenState } from './gardenState';

export function App() {
  // null until storage has been read, so the empty state doesn't flash.
  const [sites, setSites] = useState<BlockedSite[] | null>(null);
  // The site just removed and where it stood, for the list's Undo. Kept until
  // the next change; it goes when the popup closes.
  const [removed, setRemoved] = useState<{ site: BlockedSite; index: number } | null>(null);
  // The site whose schedule is being set or edited, while the modal is up.
  const [scheduling, setScheduling] = useState<string | null>(null);
  const { toasts, remove } = useToasts();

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
    clearRemoved();
    await blockedSites.setValue(result.sites);
    return null;
  }

  async function handleToggle(hostname: string, enabled: boolean) {
    clearRemoved();
    await blockedSites.setValue(setSiteEnabled(await blockedSites.getValue(), hostname, enabled));
  }

  // A schedule only means something on a site that rests, so saving one switches
  // the site on. The modal closes at once; the list follows from storage.
  async function handleSaveSchedule(hostname: string, schedule: TimeRange) {
    setScheduling(null);
    clearRemoved();
    const current = await blockedSites.getValue();
    await blockedSites.setValue(
      setSiteEnabled(setSiteSchedule(current, hostname, schedule), hostname, true),
    );
  }

  async function handleClearSchedule(hostname: string) {
    clearRemoved();
    await blockedSites.setValue(
      setSiteSchedule(await blockedSites.getValue(), hostname, undefined),
    );
  }

  // Removing and undoing update the list here first, in one transition with
  // the banner, so the row and the banner animate together; storage then
  // catches up with the same list.
  async function handleRemove(hostname: string) {
    const current = await blockedSites.getValue();
    const index = current.findIndex((site) => site.hostname === hostname);
    const site = current[index];
    if (site === undefined) return;
    const next = removeSite(current, hostname);
    startTransition(() => {
      setSites(next);
      setRemoved({ site, index });
    });
    await blockedSites.setValue(next);
  }

  async function handleUndo() {
    if (removed === null) return;
    const next = restoreSite(await blockedSites.getValue(), removed.site, removed.index);
    startTransition(() => {
      setSites(next);
      setRemoved(null);
    });
    await blockedSites.setValue(next);
  }

  function clearRemoved() {
    if (removed !== null) {
      startTransition(() => {
        setRemoved(null);
      });
    }
  }

  const state = gardenState(sites ?? []);
  const scheduledSite = sites?.find((site) => site.hostname === scheduling);

  return (
    // A fixed height, the browser's limit for popups: a popup that resized with
    // its content would cancel the view transitions on the list. Positioned, as
    // the toasts pin themselves to it.
    <Stack as="main" style={{ position: 'relative', height: '37.5rem' }}>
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
              onRemove={(hostname) => {
                handleRemove(hostname).catch((error: unknown) => {
                  console.error('Garden: could not remove the site', error);
                });
              }}
              onSchedule={setScheduling}
              onClearSchedule={(hostname) => {
                handleClearSchedule(hostname).catch((error: unknown) => {
                  console.error('Garden: could not remove the schedule', error);
                });
              }}
              removed={removed?.site.hostname}
              onUndo={() => {
                handleUndo().catch((error: unknown) => {
                  console.error('Garden: could not put the site back', error);
                });
              }}
            />
          </Stack>
        </Stack>
      )}
      {scheduledSite !== undefined && (
        <ScheduleModal
          hostname={scheduledSite.hostname}
          schedule={scheduledSite.schedule}
          onSave={(schedule) => {
            handleSaveSchedule(scheduledSite.hostname, schedule).catch((error: unknown) => {
              console.error('Garden: could not save the schedule', error);
            });
          }}
          onClose={() => {
            setScheduling(null);
          }}
        />
      )}
      <ToastStack toasts={toasts} onDismiss={remove} />
    </Stack>
  );
}
