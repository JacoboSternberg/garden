import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AddSiteForm } from './AddSiteForm';

const meta = {
  component: AddSiteForm,
  args: { onAdd: fn((): Promise<string | null> => Promise.resolve(null)) },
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
} satisfies Meta<typeof AddSiteForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The field fills the row, so the Add button ends at the form's right edge. */
export const Empty: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: '23.75rem' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('Set aside a site');
    const button = canvas.getByRole('button', { name: 'Add' });
    const form = input.closest('form');
    await expect(form).not.toBeNull();
    const freeSpace =
      (form?.getBoundingClientRect().right ?? 0) - button.getBoundingClientRect().right;
    await expect(freeSpace).toBeCloseTo(0, 0);
  },
};

/** Adding a site clears the field. */
export const Added: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByLabelText('Set aside a site');
    await userEvent.type(input, 'example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }));
    await expect(args.onAdd).toHaveBeenCalledWith('example.com');
    await expect(input).toHaveValue('');
  },
};

/** When onAdd returns a message, it's shown and the input is marked invalid. */
export const WithError: Story = {
  args: {
    onAdd: fn(() => Promise.resolve('That doesn’t look like a website address.')),
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText('Set aside a site');
    await userEvent.type(input, 'example');
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }));
    await expect(
      await canvas.findByText('That doesn’t look like a website address.'),
    ).toBeVisible();
    await expect(input).toHaveAccessibleDescription('That doesn’t look like a website address.');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    // Editing the value clears the caution.
    await userEvent.type(input, '.com');
    await expect(input).not.toHaveAttribute('aria-invalid');
  },
};

/** Pinned to dark mode, so its test also checks dark-mode contrast. */
export const Dark: Story = { globals: { theme: 'dark' } };
