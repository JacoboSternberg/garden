import { startTransition, useEffect, useState } from 'react';
import { Button } from '@/components/base/Button';
import { Icon } from '@/components/base/Icon';
import { Logo } from '@/components/base/Logo';
import { RestingCard } from '@/components/app/RestingCard';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import { ToastStack, useToasts } from '@/components/base/ToastStack';
import { AddSiteForm } from '@/components/app/AddSiteForm';
import { BlockedSiteList } from '@/components/app/BlockedSiteList';
import { GardenBed, gardenBedMode } from '@/components/app/GardenBed';
import { ScheduleModal } from '@/components/app/ScheduleModal';
import { addSite, removeSite, restoreSite, setSiteEnabled, setSiteSchedule } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { currentTabSite } from '@/lib/currentTab';
import { formatTimeRange } from '@/lib/time';
import type { TimeRange } from '@/lib/time';
import { blockedSites } from '@/lib/storage';
import { gardenState } from './gardenState';

const addSiteInputId = 'add-site-input';

export function App() {
  // null until storage has been read, so the empty state doesn't flash.
  const [sites, setSites] = useState<BlockedSite[] | null>(null);
  // The site of the tab the popup opened over, if it is one. Read along with the
  // list, so the bed doesn't flash from one mode to the other.
  const [tabSite, setTabSite] = useState<string | null>(null);
  // The site an Undo just put back, whose options button should take focus.
  const [restored, setRestored] = useState<{ hostname: string } | null>(null);
  // The site whose schedule is being set or edited, while the modal is up.
  const [scheduling, setScheduling] = useState<string | null>(null);
  const { toasts, show, remove } = useToasts();

  useEffect(() => {
    let active = true;
    Promise.all([blockedSites.getValue(), currentTabSite()]).then(
      ([value, site]) => {
        if (active) {
          setTabSite(site);
          setSites(value);
        }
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

  // The card goes as the site joins the list, so focus moves to the site's row.
  async function handleSetAside(hostname: string) {
    const message = await handleAdd(hostname);
    if (message === null) {
      setRestored({ hostname });
    } else {
      console.error('Garden: could not set the site aside:', message);
    }
  }

  async function handleToggle(hostname: string, enabled: boolean) {
    await blockedSites.setValue(setSiteEnabled(await blockedSites.getValue(), hostname, enabled));
  }

  // A schedule only means something on a site that rests, so saving one switches
  // the site on. The modal closes at once; the list follows from storage.
  async function handleSaveSchedule(hostname: string, schedule: TimeRange) {
    setScheduling(null);
    const current = await blockedSites.getValue();
    await blockedSites.setValue(
      setSiteEnabled(setSiteSchedule(current, hostname, schedule), hostname, true),
    );
    show({
      id: `schedule:${hostname}`,
      message: `${hostname} rests ${formatTimeRange(schedule)}`,
      icon: <Icon name="clock" />,
    });
  }

  async function handleClearSchedule(hostname: string) {
    const current = await blockedSites.getValue();
    const schedule = current.find((site) => site.hostname === hostname)?.schedule;
    await blockedSites.setValue(setSiteSchedule(current, hostname, undefined));
    show({
      id: `schedule:${hostname}`,
      message: `${hostname} no longer has a schedule`,
      icon: <Icon name="clock-off" />,
      action:
        schedule === undefined ? undefined : (
          <Button
            variant="link"
            size="compact"
            onClick={() => {
              handleRestoreSchedule(hostname, schedule).catch((error: unknown) => {
                console.error('Garden: could not put the schedule back', error);
              });
            }}
          >
            Undo
          </Button>
        ),
    });
  }

  async function handleRestoreSchedule(hostname: string, schedule: TimeRange) {
    setRestored({ hostname });
    await blockedSites.setValue(setSiteSchedule(await blockedSites.getValue(), hostname, schedule));
  }

  // Removing and undoing update the list here first, in one transition, so the
  // rows glide as the toast appears; storage then catches up with the same
  // list. Each toast's Undo keeps its own site, and stays good until the toast
  // goes, whatever changes meanwhile: restoreSite ignores a site that's back
  // already and clamps the index.
  async function handleRemove(hostname: string) {
    const current = await blockedSites.getValue();
    const index = current.findIndex((site) => site.hostname === hostname);
    const site = current[index];
    if (site === undefined) return;
    const next = removeSite(current, hostname);
    startTransition(() => {
      setSites(next);
      show({
        id: `removed:${hostname}`,
        message: `${hostname} was removed from your garden.`,
        icon: <Icon name="check" />,
        action: (
          <Button
            variant="link"
            size="compact"
            onClick={() => {
              handleUndo(site, index).catch((error: unknown) => {
                console.error('Garden: could not put the site back', error);
              });
            }}
          >
            Undo
          </Button>
        ),
      });
    });
    // The list moves focus to a neighboring row; with none left, it comes here.
    if (next.length === 0) document.getElementById(addSiteInputId)?.focus();
    await blockedSites.setValue(next);
  }

  async function handleUndo(site: BlockedSite, index: number) {
    const next = restoreSite(await blockedSites.getValue(), site, index);
    startTransition(() => {
      setSites(next);
      setRestored({ hostname: site.hostname });
    });
    await blockedSites.setValue(next);
  }

  const state = gardenState(sites ?? []);
  const scheduledSite = sites?.find((site) => site.hostname === scheduling);
  const bedMode = sites === null ? null : gardenBedMode(sites.length, tabSite);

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
        <Stack gap="$4" p-x="$5" p-t="$4" p-b="$5" style={{ flex: '1 1 auto', minHeight: 0 }}>
          <RestingCard title={state.title}>{state.line}</RestingCard>
          <AddSiteForm onAdd={handleAdd} inputId={addSiteInputId} />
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
              focusRequest={restored}
            />
            {bedMode === 'suggest' && tabSite !== null && (
              <GardenBed
                mode="suggest"
                hostname={tabSite}
                onSetAside={() => {
                  handleSetAside(tabSite).catch((error: unknown) => {
                    console.error('Garden: could not set the site aside', error);
                  });
                }}
              />
            )}
            {bedMode === 'prompt' && <GardenBed mode="prompt" inputId={addSiteInputId} />}
            {bedMode === 'quiet' && <GardenBed mode="quiet" />}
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
