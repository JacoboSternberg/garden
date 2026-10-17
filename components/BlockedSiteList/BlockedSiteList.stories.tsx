import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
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
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { viewMode }) => (
      <div
        style={{
          minHeight: viewMode === 'docs' ? undefined : '100vh',
          boxSizing: 'border-box',
          padding: 'var(--space-6)',
          background: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ maxWidth: '23.75rem' }}>
          <Story />
        </div>
      </div>
    ),
  ],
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

/** Pinned to dark mode, so its test also checks dark-mode contrast. */
export const Dark: Story = { globals: { theme: 'dark' } };
