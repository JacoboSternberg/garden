import { startTransition, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { Button } from '@/components/Button';
import { Stack } from '@/components/Stack';
import { addSite } from '@/lib/blocklist';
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
  },
  parameters: { canvas: { maxWidth: '23.75rem' } },
} satisfies Meta<typeof BlockedSiteList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithSites: Story = {};

/** Switching a site calls onToggle with the new value. */
export const Toggle: Story = {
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

function Controlled() {
  const [sites, setSites] = useState(meta.args.sites);
  return (
    <BlockedSiteList
      sites={sites}
      onToggle={(hostname, enabled) => {
        setSites((current) =>
          current.map((site) => (site.hostname === hostname ? { ...site, enabled } : site)),
        );
      }}
    />
  );
}

/** Holds the list itself, so the row's status follows its switch. */
export const Interactive: Story = {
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
      <BlockedSiteList sites={sites} onToggle={fn()} />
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
  tags: ['motion'],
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

/** Pinned to dark mode, so its test also checks dark-mode contrast. */
export const Dark: Story = { globals: { theme: 'dark' } };
