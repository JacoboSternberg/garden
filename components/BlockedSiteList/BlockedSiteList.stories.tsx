import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { BlockedSiteList } from './BlockedSiteList';

const addedAt = Date.UTC(2026, 9, 12);

const meta = {
  component: BlockedSiteList,
  args: {
    sites: [
      { hostname: 'social.site', addedAt },
      { hostname: 'news.site', addedAt },
      { hostname: 'video.site', addedAt },
    ],
    onRemove: fn(),
  },
} satisfies Meta<typeof BlockedSiteList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithSites: Story = {};

export const Empty: Story = {
  args: { sites: [] },
};

/** Long hostnames wrap instead of pushing the Remove button out of view. */
export const LongHostname: Story = {
  args: {
    sites: [{ hostname: 'a-very-long-subdomain.of-a-rather-wordy-website.example.com', addedAt }],
  },
};
