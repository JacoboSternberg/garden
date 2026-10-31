import { useEffect, useId, useRef, useState, ViewTransition } from 'react';
import type { ReactNode, ToggleEvent } from 'react';
import { Banner } from '@/components/base/Banner';
import { Button } from '@/components/base/Button';
import { Icon } from '@/components/base/Icon';
import { OptionsMenu } from '@/components/base/OptionsMenu';
import { Stack } from '@/components/base/Stack';
import { SwitchRow } from '@/components/base/SwitchRow';
import type { BlockedSite } from '@/lib/blocklist';
import { formatTimeRange } from '@/lib/time';
import './BlockedSiteList.css';

interface BlockedSiteListProps {
  /** The block list, one row per site, in the order given. */
  sites: readonly BlockedSite[];
  /** Called with the site and whether it should now be resting. */
  onToggle: (hostname: string, enabled: boolean) => void;
  /** Called with the site chosen to be removed from its options menu. */
  onRemove: (hostname: string) => void;
  /** Called with the site whose schedule should be set or edited, from its options menu. */
  onSchedule: (hostname: string) => void;
  /** Called with the site whose schedule should be removed, from its options menu. */
  onClearSchedule: (hostname: string) => void;
  /**
   * The hostname of the site just removed. A calm banner above the list says
   * so, with an Undo. The holder clears it after the next change.
   */
  removed?: string | null;
  /** Called by the banner's Undo, to put the removed site back. */
  onUndo?: () => void;
}

interface SiteRowProps {
  site: BlockedSite;
  /** Ids for the row's options button and its menu. */
  buttonId: string;
  menuId: string;
  onToggle: (hostname: string, enabled: boolean) => void;
  onRemove: (hostname: string) => void;
  onSchedule: (hostname: string) => void;
  onClearSchedule: (hostname: string) => void;
}

/** The line under a site's name: whether it is open or resting, and its hours if it has them. */
function siteStatus({ enabled, schedule }: BlockedSite): ReactNode {
  if (schedule === undefined) return enabled ? 'Resting' : 'Open';
  const range = formatTimeRange(schedule);
  if (!enabled) return `Open · schedule paused (${range})`;
  return (
    <span className="blocked-site-list__schedule">
      <Icon name="clock" />
      <span className="blocked-site-list__schedule-text">Rests {range}</span>
    </span>
  );
}

/**
 * One site: its switch, then an options button that opens the site's menu.
 * The menu is an auto popover, so it sits in the top layer (the list's
 * scrolling can't clip it), opening it closes any other, and a click outside
 * or Escape closes it.
 */
function SiteRow({
  site,
  buttonId,
  menuId,
  onToggle,
  onRemove,
  onSchedule,
  onClearSchedule,
}: SiteRowProps) {
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  function handleBeforeToggle(event: ToggleEvent<HTMLDivElement>) {
    const button = document.getElementById(buttonId);
    if (event.newState === 'open') {
      // Below the button, right-aligned to it, var(--space-1) under it. Kept
      // out of sight until handleToggle has measured it and checked it fits.
      if (button !== null) {
        const rect = button.getBoundingClientRect();
        event.currentTarget.style.top = `calc(${String(rect.bottom)}px + var(--space-1))`;
        event.currentTarget.style.right = `${String(document.documentElement.clientWidth - rect.right)}px`;
        event.currentTarget.style.visibility = 'hidden';
      }
      setOpen(true);
    } else {
      // Focus goes back to the button, unless it has already moved on.
      if (event.currentTarget.contains(document.activeElement)) button?.focus();
      setOpen(false);
    }
  }

  // Once the menu shows it can be measured: when it would run past the bottom
  // of the window (the last rows of a full list), it opens above the button
  // instead, the same gap away, if there is room there. Then the first
  // option takes focus; on beforetoggle the menu was still hidden, and a
  // hidden element can't take focus.
  function handleToggle(event: ToggleEvent<HTMLDivElement>) {
    if (event.newState !== 'open') return;
    const popover = event.currentTarget;
    const button = document.getElementById(buttonId);
    if (button !== null) {
      const buttonBox = button.getBoundingClientRect();
      const box = popover.getBoundingClientRect();
      const gap = box.top - buttonBox.bottom;
      const above = buttonBox.top - gap - box.height;
      if (box.bottom > document.documentElement.clientHeight && above >= 0) {
        popover.style.top = `${String(above)}px`;
      }
    }
    popover.style.visibility = '';
    popover.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }

  function close() {
    document.getElementById(buttonId)?.focus();
    if (menu.current?.matches(':popover-open')) menu.current.hidePopover();
  }

  function schedule() {
    close();
    onSchedule(site.hostname);
  }

  return (
    <Stack as="li" direction="horizontal" align="center" gap="$1">
      <SwitchRow
        label={site.hostname}
        description={siteStatus(site)}
        checked={site.enabled}
        onCheckedChange={(enabled) => {
          onToggle(site.hostname, enabled);
        }}
        className="blocked-site-list__switch"
      />
      <Button
        id={buttonId}
        variant="quiet"
        size="compact"
        icon={<Icon name="dots" />}
        aria-label={`Options for ${site.hostname}`}
        aria-haspopup="menu"
        aria-expanded={open}
        popoverTarget={menuId}
      />
      <div
        ref={menu}
        id={menuId}
        popover="auto"
        className="blocked-site-list__menu"
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
      >
        {open && (
          <OptionsMenu
            label={`Options for ${site.hostname}`}
            onClose={close}
            options={[
              ...(site.schedule === undefined
                ? [{ label: 'Set a schedule', icon: 'clock' as const, onSelect: schedule }]
                : [
                    { label: 'Edit schedule', icon: 'clock' as const, onSelect: schedule },
                    {
                      label: 'Remove schedule',
                      icon: 'clock-off' as const,
                      onSelect: () => {
                        close();
                        onClearSchedule(site.hostname);
                      },
                    },
                  ]),
              'divider',
              {
                label: 'Remove site',
                icon: 'x',
                variant: 'caution',
                onSelect: () => {
                  close();
                  onRemove(site.hostname);
                },
              },
            ]}
          />
        )}
      </div>
    </Stack>
  );
}

/**
 * The sites in the garden, one row each with a switch (on is resting, off is
 * open for now) and an options button whose menu can set, edit or remove its
 * schedule and remove the site. Rows are divided by a --border-subtle line. The list scrolls inside the space it
 * is given. After a removal, a calm banner above the list offers an Undo.
 *
 * Each row is a `<ViewTransition>`, so when the list changes inside a
 * `startTransition` a new row fades and rises in, a removed one fades out,
 * and the rows around them glide to their places. Changes outside a
 * transition (the list loading from storage, a toggle) apply at once.
 */
export function BlockedSiteList({
  sites,
  onToggle,
  onRemove,
  onSchedule,
  onClearSchedule,
  removed = null,
  onUndo,
}: BlockedSiteListProps) {
  const listId = useId();
  const undoId = `${listId}-undo`;
  const optionsButtonId = (hostname: string) => `${listId}-options-${hostname}`;
  // Where focus should land once the list catches up: on the banner's Undo
  // after a removal, and back on the site's options button after an Undo.
  // Its own row is gone, or the Undo is.
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (pendingFocus.current === null) return;
    const target = document.getElementById(pendingFocus.current);
    if (target !== null) {
      target.focus();
      pendingFocus.current = null;
    }
  }, [sites, removed]);

  return (
    <Stack gap="$3" className="blocked-site-list">
      {removed !== null && (
        <ViewTransition default="blocked-site-banner">
          <Banner
            tone="calm"
            action={
              onUndo === undefined ? undefined : (
                <Button
                  id={undoId}
                  variant="link"
                  size="compact"
                  onClick={() => {
                    pendingFocus.current = optionsButtonId(removed);
                    onUndo();
                  }}
                >
                  Undo
                </Button>
              )
            }
          >
            {removed} was removed from your garden.
          </Banner>
        </ViewTransition>
      )}
      <Stack as="ul" p-y="$0" p-x="$1" m-y="$0" className="blocked-site-list__sites">
        {sites.map((site) => (
          <ViewTransition
            key={site.hostname}
            default="blocked-site-row"
            enter="blocked-site-row blocked-site-row--enter"
          >
            <SiteRow
              site={site}
              buttonId={optionsButtonId(site.hostname)}
              menuId={`${listId}-menu-${site.hostname}`}
              onToggle={onToggle}
              onSchedule={onSchedule}
              onClearSchedule={onClearSchedule}
              onRemove={(hostname) => {
                if (onUndo !== undefined) pendingFocus.current = undoId;
                onRemove(hostname);
              }}
            />
          </ViewTransition>
        ))}
      </Stack>
    </Stack>
  );
}
