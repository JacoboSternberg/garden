import { useEffect, useId, useRef, useState, ViewTransition } from 'react';
import type { ToggleEvent } from 'react';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { OptionsMenu } from '@/components/OptionsMenu';
import { Stack } from '@/components/Stack';
import { SwitchRow } from '@/components/SwitchRow';
import type { BlockedSite } from '@/lib/blocklist';
import './BlockedSiteList.css';

interface BlockedSiteListProps {
  /** The block list, one row per site, in the order given. */
  sites: readonly BlockedSite[];
  /** Called with the site and whether it should now be resting. */
  onToggle: (hostname: string, enabled: boolean) => void;
  /** Called with the site chosen to be removed from its options menu. */
  onRemove: (hostname: string) => void;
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
}

/**
 * One site: its switch, then an options button that opens the site's menu.
 * The menu is an auto popover, so it sits in the top layer (the list's
 * scrolling can't clip it), opening it closes any other, and a click outside
 * or Escape closes it.
 */
function SiteRow({ site, buttonId, menuId, onToggle, onRemove }: SiteRowProps) {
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

  return (
    <Stack as="li" direction="horizontal" align="center" gap="$1">
      <SwitchRow
        label={site.hostname}
        description={site.enabled ? 'Resting' : 'Open'}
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
 * open for now) and an options button whose menu can remove the site. Rows
 * are divided by a --border-subtle line. The list scrolls inside the space it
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
