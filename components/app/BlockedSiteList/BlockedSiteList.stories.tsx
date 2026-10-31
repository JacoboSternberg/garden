import { startTransition, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { Button } from '@/components/base/Button';
import { Icon } from '@/components/base/Icon';
import { Stack } from '@/components/base/Stack';
import { ToastStack, useToasts } from '@/components/base/ToastStack';
import { ScheduleModal } from '@/components/app/ScheduleModal';
import { addSite, removeSite, restoreSite, setSiteSchedule } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { BlockedSiteList } from './BlockedSiteList';

const addedAt = Date.UTC(2026, 9, 12);

const meta = {
  component: BlockedSiteList,
  args: {
    sites: [
      { hostname: 'social.site', addedAt, enabled: true },
      { hostname: 'news.site', addedAt, enabled: true },
      { hostname: 'video.site', addedAt, enabled: false },
    ],
    onToggle: fn(),
    onRemove: fn(),
    onSchedule: fn(),
    onClearSchedule: fn(),
  },
  parameters: { canvas: { maxWidth: '23.75rem' } },
} satisfies Meta<typeof BlockedSiteList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithSites: Story = {};

/** Switching a site calls onToggle with the new value. */
export const Toggle: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch', { name: 'social.site' }));
    await expect(args.onToggle).toHaveBeenCalledWith('social.site', false);
    await userEvent.click(canvas.getByRole('switch', { name: 'video.site' }));
    await expect(args.onToggle).toHaveBeenCalledWith('video.site', true);
  },
};

/** Long hostnames wrap instead of pushing the switch out of view. */
export const LongHostname: Story = {
  args: {
    sites: [
      {
        hostname: 'a-very-long-subdomain.of-a-rather-wordy-website.example.com',
        addedAt,
        enabled: true,
      },
    ],
  },
};

/** More rows than fit scroll inside the list. */
export const Scrolls: Story = {
  args: {
    sites: Array.from({ length: 14 }, (_, index) => ({
      hostname: `site-${String(index + 1)}.example.com`,
      addedAt,
      enabled: index % 3 !== 0,
    })),
  },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', height: '20rem' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list');
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  },
};

function Controlled({ initialSites = meta.args.sites }: { initialSites?: BlockedSite[] }) {
  const [sites, setSites] = useState(initialSites);
  const [scheduling, setScheduling] = useState<BlockedSite | null>(null);
  // As the popup does: a toast with an Undo for each removal, and focus back on
  // the site once it has returned.
  const { toasts, show, remove } = useToasts();
  const [restored, setRestored] = useState<{ hostname: string } | null>(null);
  return (
    <div style={{ position: 'relative', minHeight: '37.5rem' }}>
      <BlockedSiteList
        sites={sites}
        onSchedule={(hostname) => {
          setScheduling(sites.find((site) => site.hostname === hostname) ?? null);
        }}
        onClearSchedule={(hostname) => {
          setSites(setSiteSchedule(sites, hostname, undefined));
        }}
        onToggle={(hostname, enabled) => {
          setSites((current) =>
            current.map((site) => (site.hostname === hostname ? { ...site, enabled } : site)),
          );
        }}
        onRemove={(hostname) => {
          const index = sites.findIndex((site) => site.hostname === hostname);
          const site = sites[index];
          if (site === undefined) return;
          startTransition(() => {
            setSites(removeSite(sites, hostname));
            show({
              id: `removed:${hostname}`,
              message: `${hostname} was removed from your garden.`,
              icon: <Icon name="check" />,
              duration: 60 * 1000,
              action: (
                <Button
                  variant="link"
                  size="compact"
                  onClick={() => {
                    startTransition(() => {
                      setSites((current) => restoreSite(current, site, index));
                      setRestored({ hostname });
                    });
                  }}
                >
                  Undo
                </Button>
              ),
            });
          });
        }}
        focusRequest={restored}
      />
      {scheduling !== null && (
        <ScheduleModal
          hostname={scheduling.hostname}
          schedule={scheduling.schedule}
          onSave={(schedule) => {
            setSites(setSiteSchedule(sites, scheduling.hostname, schedule));
            setScheduling(null);
          }}
          onClose={() => {
            setScheduling(null);
          }}
        />
      )}
      <ToastStack toasts={toasts} onDismiss={remove} />
    </div>
  );
}

/** Holds the list itself, so the row's status follows its switch. */
export const Interactive: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch', { name: 'news.site' }));
    await expect(canvas.getByRole('switch', { name: 'news.site' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await expect(canvas.getAllByText('Open')).toHaveLength(2);
  },
};

function Growing() {
  const [sites, setSites] = useState(meta.args.sites);
  return (
    <Stack gap="$4">
      <Button
        variant="secondary"
        onClick={() => {
          const result = addSite(sites, 'garden.site');
          // As the popup does: a change in a transition animates the new row in.
          if (result.ok) {
            startTransition(() => {
              setSites(result.sites);
            });
          }
        }}
      >
        Add garden.site
      </Button>
      <BlockedSiteList
        sites={sites}
        onToggle={fn()}
        onRemove={fn()}
        onSchedule={fn()}
        onClearSchedule={fn()}
      />
    </Stack>
  );
}

/**
 * Runs `act` and returns the view-transition animations it starts, once they
 * are ready: the browser has none until the new state is captured.
 */
async function viewTransitionAnimations(act: () => Promise<void>): Promise<CSSAnimation[]> {
  const start = document.startViewTransition.bind(document);
  let transition: ViewTransition | undefined;
  document.startViewTransition = (update) => {
    transition = start(update);
    return transition;
  };
  try {
    await act();
    await waitFor(() => expect(transition).toBeDefined());
    await transition?.ready;
  } finally {
    document.startViewTransition = start;
  }
  return document
    .getAnimations()
    .filter(
      (animation): animation is CSSAnimation =>
        animation instanceof CSSAnimation &&
        animation.effect instanceof KeyframeEffect &&
        (animation.effect.pseudoElement?.startsWith('::view-transition') ?? false),
    );
}

/**
 * A site added in a transition joins at the top: it fades and rises in while
 * the rows below glide down. With reduced motion it appears at once.
 * `pnpm test:stories` runs this with and without reduced motion (the `motion` tag).
 */
export const AddSite: Story = {
  tags: ['motion', 'test-only', '!autodocs'],
  render: () => <Growing />,
  play: async ({ canvas, userEvent }) => {
    const animations = await viewTransitionAnimations(() =>
      userEvent.click(canvas.getByRole('button', { name: 'Add garden.site' })),
    );

    const rows = canvas.getAllByRole('switch');
    await expect(rows[0]).toHaveAccessibleName('garden.site');
    await expect(rows).toHaveLength(4);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await expect(animations).toHaveLength(0);
    } else {
      await expect(animations.map((animation) => animation.animationName)).toContain(
        'blocked-site-row-enter',
      );
    }
  },
};

/** The focus ring of a button at the list's edge isn't clipped by its scrolling. */
export const FocusRingAtEdge: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list');
    const button = canvas.getByRole('button', { name: 'Options for social.site' });
    button.focus();
    const ring = parseFloat(getComputedStyle(button).outlineWidth);
    const offset = parseFloat(getComputedStyle(button).outlineOffset);
    const listBox = list.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    await expect(listBox.right - buttonBox.right).toBeGreaterThanOrEqual(ring + offset);
  },
};

/** Each focus ring stops short of the control beside it, whichever of the two has focus. */
export const FocusRingsClear: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas, canvasElement }) => {
    const toggle = canvas.getByRole('switch', { name: 'social.site' });
    const button = canvas.getByRole('button', { name: 'Options for social.site' });
    const track = canvasElement.querySelector('.switch__track');
    if (track === null) throw new Error('The switch has no track');
    const reach = (element: Element) => {
      const { outlineWidth, outlineOffset } = getComputedStyle(element);
      return parseFloat(outlineWidth) + parseFloat(outlineOffset);
    };
    const space = button.getBoundingClientRect().left - track.getBoundingClientRect().right;

    toggle.focus();
    await expect(reach(track)).toBeGreaterThan(0);
    await expect(space).toBeGreaterThan(reach(track));

    button.focus();
    await expect(reach(button)).toBeGreaterThan(0);
    await expect(space).toBeGreaterThan(reach(button));
  },
};

/** The same, at night. */
export const FocusRingsClearDark: Story = {
  ...FocusRingsClear,
  tags: ['test-only', '!autodocs'],
  globals: { theme: 'dark' },
};

/** Pinned to dark mode, so its test also checks dark-mode contrast. */
export const Dark: Story = { globals: { theme: 'dark' } };

/**
 * Each row's options button opens its menu below it, right-aligned, in the
 * top layer, with focus on the first option.
 */
export const MenuOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Options for news.site' });
    await expect(button).toHaveAttribute('aria-haspopup', 'menu');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);

    const menu = canvas.getByRole('menu', { name: 'Options for news.site' });
    await expect(menu).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() =>
      expect(canvas.getByRole('menuitem', { name: 'Set a schedule' })).toHaveFocus(),
    );

    // In the top layer, 4px under the button, their right edges lined up.
    await expect(menu.parentElement?.matches(':popover-open')).toBe(true);
    const buttonBox = button.getBoundingClientRect();
    const menuBox = menu.getBoundingClientRect();
    await expect(menuBox.top - buttonBox.bottom).toBeCloseTo(4, 0);
    await expect(menuBox.right).toBeCloseTo(buttonBox.right, 0);
  },
};

/**
 * With no room below the last row, at the bottom of the window, its menu
 * opens above the button instead, the same 4px away.
 */
export const MenuAtBottom: Story = {
  tags: ['test-only', '!autodocs'],
  decorators: [
    (Story) => (
      <div style={{ position: 'fixed', insetInline: 0, bottom: 0 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Options for video.site' });
    await userEvent.click(button);
    const menu = canvas.getByRole('menu', { name: 'Options for video.site' });
    await waitFor(() =>
      expect(canvas.getByRole('menuitem', { name: 'Set a schedule' })).toHaveFocus(),
    );

    const buttonBox = button.getBoundingClientRect();
    const menuBox = menu.getBoundingClientRect();
    await expect(menuBox.bottom).toBeLessThanOrEqual(window.innerHeight);
    await expect(buttonBox.top - menuBox.bottom).toBeCloseTo(4, 0);
    await expect(menuBox.right).toBeCloseTo(buttonBox.right, 0);
  },
};

/** The open menu on the dark tokens. */
export const MenuOpenDark: Story = { ...MenuOpen, globals: { theme: 'dark' } };

/**
 * From the keyboard: Enter opens the menu on its first option, and Escape
 * closes it with focus back on the button. Tab closes it too.
 */
export const MenuKeyboard: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Options for social.site' });
    const option = () => canvas.getByRole('menuitem', { name: 'Set a schedule' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(option()).toHaveFocus());

    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('menu')).toBeNull();
    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(option()).toHaveFocus());
    await userEvent.tab();
    await expect(canvas.queryByRole('menu')).toBeNull();
  },
};

/**
 * Only one menu is open at a time, and its button closes it again. (A click
 * outside closes it too, but the browser only does that for real pointer
 * input, which a story can't send.)
 */
export const MenuClosing: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Options for social.site' }));
    const video = canvas.getByRole('button', { name: 'Options for video.site' });
    await userEvent.click(video);
    await expect(canvas.getAllByRole('menu')).toHaveLength(1);
    await expect(canvas.getByRole('menu')).toHaveAccessibleName('Options for video.site');

    await userEvent.click(video);
    await expect(canvas.queryByRole('menu')).toBeNull();
    await expect(video).toHaveAttribute('aria-expanded', 'false');
  },
};

/** Choosing "Remove site" closes the menu and calls onRemove with the site. */
export const Remove: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Options for news.site' }));
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove site' }));
    await expect(args.onRemove).toHaveBeenCalledWith('news.site');
    await expect(canvas.queryByRole('menu')).toBeNull();
  },
};

/**
 * Holds the list itself: removing a site shows a toast and moves focus to the
 * next row, or the previous one at the end of the list, and Undo puts the site
 * back where it was, as it was, with focus on its options button again.
 */
export const RemoveAndUndo: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Options for news.site' }));
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove site' }));

    await waitFor(() => expect(canvas.queryByRole('switch', { name: 'news.site' })).toBeNull());
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'news.site was removed from your garden.',
    );
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Options for video.site' })).toHaveFocus(),
    );

    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull());
    const switches = canvas.getAllByRole('switch');
    await expect(switches).toHaveLength(3);
    await expect(switches[1]).toHaveAccessibleName('news.site');
    await expect(switches[1]).toHaveAttribute('aria-checked', 'true');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Options for news.site' })).toHaveFocus(),
    );
  },
};

/** The last row's neighbor is the one before it. */
export const RemoveLastRow: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Options for video.site' }));
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove site' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Options for news.site' })).toHaveFocus(),
    );
  },
};

/** Each removal keeps its own Undo, which brings back its own site. */
export const RemoveThreeUndoEach: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    for (const hostname of ['social.site', 'news.site', 'video.site']) {
      await userEvent.click(canvas.getByRole('button', { name: `Options for ${hostname}` }));
      await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove site' }));
      await waitFor(() => expect(canvas.queryByRole('switch', { name: hostname })).toBeNull());
    }
    await expect(canvas.getAllByRole('button', { name: 'Undo' })).toHaveLength(3);

    const undos = canvas.getAllByRole('button', { name: 'Undo' });
    await userEvent.click(undos[1] as HTMLElement);
    await waitFor(() => expect(canvas.getByRole('switch', { name: 'news.site' })).toBeVisible());
    await expect(canvas.getAllByRole('switch')).toHaveLength(1);
    await waitFor(() => expect(canvas.getAllByRole('button', { name: 'Undo' })).toHaveLength(2));
  },
};

const nineToFive = { start: 9 * 60, end: 17 * 60 };
const scheduledSites: BlockedSite[] = [
  { hostname: 'social.site', addedAt, enabled: true, schedule: { start: 21 * 60, end: 7 * 60 } },
  { hostname: 'news.site', addedAt, enabled: true },
  { hostname: 'video.site', addedAt, enabled: false, schedule: nineToFive },
  { hostname: 'plain.site', addedAt, enabled: false },
];

/**
 * A scheduled site shows its hours beside a clock. Switched off, it says the
 * schedule is paused, and keeps the hours for when it is switched on again.
 */
export const Scheduled: Story = {
  args: { sites: scheduledSites },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', { name: 'social.site' })).toHaveAccessibleDescription(
      'Rests 9:00 pm – 7:00 am',
    );
    await expect(canvas.getByRole('switch', { name: 'news.site' })).toHaveAccessibleDescription(
      'Resting',
    );
    await expect(canvas.getByRole('switch', { name: 'video.site' })).toHaveAccessibleDescription(
      'Open · schedule paused (9:00 am – 5:00 pm)',
    );
    await expect(canvas.getByRole('switch', { name: 'plain.site' })).toHaveAccessibleDescription(
      'Open',
    );
  },
};

/** The schedule status on the dark tokens. */
export const ScheduledDark: Story = { ...Scheduled, globals: { theme: 'dark' } };

/** A site without a schedule offers to set one, above a line and "Remove site". */
export const MenuWithoutSchedule: Story = {
  tags: ['test-only', '!autodocs'],
  args: { sites: scheduledSites },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Options for news.site' });
    await userEvent.click(button);
    await expect(canvas.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Set a schedule',
      'Remove site',
    ]);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Set a schedule' }));
    await expect(args.onSchedule).toHaveBeenCalledWith('news.site');
    await expect(canvas.queryByRole('menu')).toBeNull();
    await expect(button).toHaveFocus();
  },
};

/** A site with a schedule offers to edit or remove it. */
export const MenuWithSchedule: Story = {
  args: { sites: scheduledSites },
  play: async ({ args, canvas, userEvent }) => {
    const options = canvas.getByRole('button', { name: 'Options for social.site' });
    await userEvent.click(options);
    await expect(canvas.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Edit schedule',
      'Remove schedule',
      'Remove site',
    ]);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Edit schedule' }));
    await expect(args.onSchedule).toHaveBeenCalledWith('social.site');

    await userEvent.click(options);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove schedule' }));
    await expect(args.onClearSchedule).toHaveBeenCalledWith('social.site');
    await expect(args.onRemove).not.toHaveBeenCalled();
  },
};

/** The menu with a schedule on the dark tokens. */
export const MenuWithScheduleDark: Story = { ...MenuWithSchedule, globals: { theme: 'dark' } };

/**
 * Holds the list itself, with the modal: a schedule is set, edited and removed,
 * the row's status following along and focus back on its options button each time.
 */
export const ScheduleRoundTrip: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    const news = () => canvas.getByRole('switch', { name: 'news.site' });
    const options = canvas.getByRole('button', { name: 'Options for news.site' });
    const pick = async (field: RegExp, time: string) => {
      const button = canvas.getByRole('button', { name: field });
      await userEvent.click(button);
      const list = document.getElementById(button.getAttribute('popovertarget') ?? '');
      if (list === null) throw new Error('No list');
      await waitFor(() => expect(list).toHaveFocus());
      await userEvent.click(within(list).getByRole('option', { name: time }));
    };

    await userEvent.click(options);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Set a schedule' }));
    await expect(canvas.getByRole('dialog')).toHaveAccessibleName('Set a schedule');
    await pick(/^Start time/, '9:00 am');
    await pick(/^End time/, '5:00 pm');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(news()).toHaveAccessibleDescription('Rests 9:00 am – 5:00 pm');
    await expect(options).toHaveFocus();

    await userEvent.click(options);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Edit schedule' }));
    await expect(canvas.getByRole('dialog')).toHaveAccessibleName('Edit schedule');
    await pick(/^End time/, '6:00 pm');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(news()).toHaveAccessibleDescription('Rests 9:00 am – 6:00 pm');

    await userEvent.click(options);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove schedule' }));
    await expect(news()).toHaveAccessibleDescription('Resting');
    await expect(options).toHaveFocus();
  },
};
