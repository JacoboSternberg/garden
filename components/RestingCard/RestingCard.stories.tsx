import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { RestingCard } from './RestingCard';

const meta = {
  component: RestingCard,
  args: { title: 'Your garden is resting', children: 'Three sites are set aside for now' },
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
        <div style={{ maxWidth: '24rem' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof RestingCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Follows the Theme toolbar: by day the turning-leaf gradient, at night the
 * surface with a lantern halo in its corner and a lichen edge.
 */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Your garden is resting')).toBeVisible();
  },
};

/** Pinned to night. */
export const Dark: Story = {
  globals: { theme: 'dark' },
};

/** The garden before any site is set aside. */
export const Empty: Story = {
  args: { title: 'Plant your garden', children: 'Add some sites to get started.' },
};

/** Every site is switched off. */
export const Awake: Story = {
  args: { title: 'Your garden is awake', children: 'Every site is open for now.' },
};

/** Long copy wraps instead of pushing the card wider. */
export const LongContent: Story = {
  args: {
    title: 'Your garden is resting while the afternoon passes quietly by',
    children:
      'Seven sites, including a-very-long-subdomain.of-a-rather-wordy-website.example.com, are set aside for now',
  },
};

/** The same, at night. */
export const LongContentDark: Story = {
  ...LongContent,
  globals: { theme: 'dark' },
};
