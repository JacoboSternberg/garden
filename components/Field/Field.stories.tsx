import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Text } from '@/components/Text';
import { Field } from './Field';

const meta = {
  component: Field,
  args: {
    label: 'Name this garden',
    hint: 'Shown on the blocked screen',
    children: (control) => <input type="text" placeholder="Evening calm" {...control} />,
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
        <div style={{ maxWidth: '24rem' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Field renders the label and helper line and hands the control its id,
 * description and the shared `.field-control` well. LineInput is this with an
 * `input` and TextArea with a `textarea`; Select will follow the same way.
 */
export const Default: Story = {
  play: async ({ canvas }) => {
    const control = canvas.getByRole('textbox', { name: 'Name this garden' });
    await expect(control).toHaveClass('field-control');
    await expect(control).toHaveAccessibleDescription('Shown on the blocked screen');
  },
};

/** A given id is kept, so a page can point at the control. */
export const WithId: Story = {
  args: { id: 'garden-name' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Name this garden' })).toHaveAttribute(
      'id',
      'garden-name',
    );
  },
};

/** Other descriptions are read after the hint, e.g. a note elsewhere on the page. */
export const ExtraDescription: Story = {
  args: { 'aria-describedby': 'name-note' },
  render: (args) => (
    <>
      <Field {...args} />
      <Text variant="body-sm" id="name-note">
        Only you will see it.
      </Text>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('textbox', { name: 'Name this garden' }),
    ).toHaveAccessibleDescription('Shown on the blocked screen Only you will see it.');
  },
};
