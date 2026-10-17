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
 * Follows the Theme toolbar: by day the turning-leaf gradient and the sage
 * logo, at night the lantern halo and the slate night one. The test runs by
 * day, in a light browser.
 */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Your garden is resting')).toBeVisible();
    // Exactly one logo shows, never both.
    const shown = canvas
      .getAllByRole('presentation', { hidden: true })
      .filter((image) => getComputedStyle(image).display !== 'none');
    await expect(shown).toHaveLength(1);
    await expect(shown[0]).toHaveAttribute('src', expect.stringContaining('garden-logo-light'));
  },
};

/** Pinned to night: the surface with a lantern halo in its corner, a lichen edge and the slate night logo. */
export const Dark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    const shown = canvas
      .getAllByRole('presentation', { hidden: true })
      .filter((image) => getComputedStyle(image).display !== 'none');
    await expect(shown).toHaveLength(1);
    await expect(shown[0]).toHaveAttribute('src', expect.stringContaining('garden-logo-dark'));
  },
};

/** Long copy wraps beside the logo instead of pushing the card wider. */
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
