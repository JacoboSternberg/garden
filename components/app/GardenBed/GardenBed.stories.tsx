import { startTransition, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import { AddSiteForm } from '@/components/app/AddSiteForm';
import { BlockedSiteList } from '@/components/app/BlockedSiteList';
import { addSite } from '@/lib/blocklist';
import type { BlockedSite } from '@/lib/blocklist';
import { GardenBed, gardenBedMode } from './GardenBed';

const inputId = 'garden-bed-add-site';
const addedAt = Date.UTC(2026, 9, 12);

function sitesNamed(...hostnames: string[]): BlockedSite[] {
  return hostnames.map((hostname) => ({ hostname, addedAt, enabled: true }));
}

/** The popup's column below its resting card, at the height it gets there. */
function PopupColumn({
  initialSites,
  tabSite,
}: {
  initialSites: BlockedSite[];
  tabSite: string | null;
}) {
  const [sites, setSites] = useState(initialSites);

  function add(input: string): Promise<string | null> {
    const result = addSite(sites, input, addedAt);
    if (!result.ok) return Promise.resolve('That doesn’t look like a web address');
    startTransition(() => {
      setSites(result.sites);
    });
    return Promise.resolve(null);
  }

  const mode = gardenBedMode(sites.length, tabSite);

  return (
    <Stack gap="$4" style={{ height: '25rem' }}>
      <AddSiteForm onAdd={add} inputId={inputId} />
      <Stack as="section" gap="$1" style={{ flex: '1 1 auto', minHeight: 0 }}>
        <Text variant="title-3" as="h2">
          Manage your sites
        </Text>
        <BlockedSiteList
          sites={sites}
          onToggle={() => undefined}
          onRemove={() => undefined}
          onSchedule={() => undefined}
          onClearSchedule={() => undefined}
        />
        {mode === 'suggest' && tabSite !== null && (
          <GardenBed
            mode="suggest"
            hostname={tabSite}
            onSetAside={() => {
              void add(tabSite);
            }}
          />
        )}
        {mode === 'prompt' && <GardenBed mode="prompt" inputId={inputId} />}
        {mode === 'quiet' && <GardenBed mode="quiet" />}
      </Stack>
    </Stack>
  );
}

const meta = {
  component: GardenBed,
  args: { mode: 'quiet' },
  parameters: { canvas: { maxWidth: '20.75rem' } },
} satisfies Meta<typeof GardenBed>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Empty, on a website: pressing the card's button adds the site, and the card goes. */
export const EmptyOnWebsite: Story = {
  render: () => <PopupColumn initialSites={[]} tabSite="news.site" />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('The tab you’re on')).toBeVisible();
    await expect(canvas.queryByText('Nothing set aside yet')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Set it aside' }));
    await expect(await canvas.findByRole('switch', { name: 'news.site' })).toBeChecked();
    await expect(canvas.queryByText('The tab you’re on')).toBeNull();
  },
};

export const EmptyOnWebsiteDark: Story = {
  ...EmptyOnWebsite,
  globals: { theme: 'dark' },
};

/** Empty, on a new tab or anything else that isn't a website: a click focuses the add field. */
export const EmptyOnNewTab: Story = {
  render: () => <PopupColumn initialSites={[]} tabSite={null} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: 'Set it aside' })).toBeNull();
    await userEvent.click(canvas.getByText('Nothing set aside yet'));
    await expect(canvas.getByRole('textbox')).toHaveFocus();
  },
};

export const EmptyOnNewTabDark: Story = {
  ...EmptyOnNewTab,
  globals: { theme: 'dark' },
};

/** One to three sites: the bed fills what the list leaves, with no copy and no offer. */
export const ShortList: Story = {
  render: () => (
    <PopupColumn
      initialSites={sitesNamed('social.site', 'video.site', 'news.site')}
      tabSite="forum.site"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByText('The tab you’re on')).toBeNull();
    await expect(canvas.queryByText('Nothing set aside yet')).toBeNull();
    const bed = canvasElement.querySelector('.garden-bed');
    await expect(bed).toHaveAttribute('aria-hidden', 'true');
    await expect(bed?.getBoundingClientRect().height).toBeGreaterThanOrEqual(72);
    // Three rows and the bed both fit: only a longer list scrolls.
    const list = canvasElement.querySelector('ul');
    await expect(list?.scrollHeight).toBeLessThanOrEqual(list?.clientHeight ?? 0);
  },
};

export const ShortListDark: Story = {
  ...ShortList,
  globals: { theme: 'dark' },
};

/** Four or more sites: the list scrolls inside the section, and the bed is gone. */
export const LongList: Story = {
  render: () => (
    <PopupColumn
      initialSites={sitesNamed(
        'social.site',
        'video.site',
        'news.site',
        'forum.site',
        'shop.site',
        'games.site',
        'photos.site',
      )}
      tabSite="other.site"
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.garden-bed')).toBeNull();
    const list = canvasElement.querySelector('ul');
    await expect(list?.scrollHeight).toBeGreaterThan(list?.clientHeight ?? 0);
  },
};

export const LongListDark: Story = {
  ...LongList,
  globals: { theme: 'dark' },
};

/** A long hostname on the card trims to one line, and its button stays whole. */
export const LongHostnameOnCard: Story = {
  args: {
    mode: 'suggest',
    hostname: 'a-very-long-subdomain.of-a-rather-wordy-website.example.com',
    onSetAside: fn(),
  },
  decorators: [
    (Story) => (
      <Stack style={{ height: '14rem' }}>
        <Story />
      </Stack>
    ),
  ],
  play: async ({ args, canvas, userEvent }) => {
    const hostname = canvas.getByText(
      'a-very-long-subdomain.of-a-rather-wordy-website.example.com',
    );
    await expect(hostname.scrollWidth).toBeGreaterThan(hostname.clientWidth);
    const button = canvas.getByRole('button', { name: 'Set it aside' });
    await expect(button).toHaveAccessibleDescription(
      'a-very-long-subdomain.of-a-rather-wordy-website.example.com',
    );
    await userEvent.click(button);
    await expect(args.mode === 'suggest' && args.onSetAside).toHaveBeenCalledTimes(1);
  },
};

export const LongHostnameOnCardDark: Story = {
  ...LongHostnameOnCard,
  globals: { theme: 'dark' },
};
