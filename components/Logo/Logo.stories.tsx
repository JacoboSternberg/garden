import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Logo, logoSizes } from './Logo';

const meta = {
  component: Logo,
  args: { size: 56 },
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div
        style={{
          padding: 'var(--space-6)',
          background: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Follows the Theme toolbar: sage in light mode, slate night in dark. */
export const Default: Story = {};

/** Pinned to dark mode: slate night. */
export const Dark: Story = { globals: { theme: 'dark' } };

/** The sizes it is offered in, none below 32px. */
export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
      {logoSizes.map((size) => (
        <Logo key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

/** Where the logo stands alone it takes a label; otherwise it is hidden from screen readers. */
export const Labelled: Story = {
  args: { label: 'Garden' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Garden' })).toBeVisible();
  },
};
