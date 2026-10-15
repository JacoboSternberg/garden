import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Stack } from '@/components/Stack';
import { TextArea } from './TextArea';
import type { TextAreaProps } from './TextArea';

const meta = {
  component: TextArea,
  args: {
    label: 'A note to your future self',
    hint: 'Shown on the blocked screen',
    placeholder: 'You wanted the evening back. Here it is.',
    onChange: fn(),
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
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The label names the field and the hint describes it. Enter starts a new line. */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    await expect(field.tagName).toBe('TEXTAREA');
    await expect(field).toHaveAccessibleDescription('Shown on the blocked screen');
    await expect(field).toHaveClass('field-control');
    // Starts 96px tall.
    await expect(field.offsetHeight).toBe(96);
    await userEvent.type(field, 'Read{Enter}Walk');
    await expect(field).toHaveValue('Read\nWalk');
    await expect(args.onChange).toHaveBeenCalled();
  },
};

/** Past three lines, the field grows downward with its content instead of scrolling. */
export const Grows: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    await userEvent.type(field, 'One{Enter}Two{Enter}Three{Enter}Four{Enter}Five{Enter}Six');
    await expect(field.offsetHeight).toBeGreaterThan(96);
    await expect(field.scrollHeight).toBeLessThanOrEqual(field.clientHeight);
  },
};

/** With `maxLength`, the browser stops at the limit. Say the limit in the hint. */
export const WithLimit: Story = {
  args: { maxLength: 140, hint: 'Up to 140 characters, shown on the blocked screen' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    await userEvent.type(field, 'a'.repeat(150));
    await expect(field).toHaveValue('a'.repeat(140));
  },
};

/** A caution replaces the hint, edges the field in --caution and marks it invalid. */
export const Caution: Story = {
  args: {
    defaultValue: '   ',
    caution: 'Write a few words, or turn the note off',
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('Write a few words, or turn the note off');
    await expect(canvas.queryByText('Shown on the blocked screen')).toBeNull();
  },
};

/** Disabled fields can't be typed in or resized. The hint says how to turn it on. */
export const Disabled: Story = {
  args: { disabled: true, hint: 'Turn on the blocked-screen quote to write one' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    await expect(field).toBeDisabled();
    await expect(field).toHaveStyle({ resize: 'none' });
    await userEvent.type(field, 'Read', { pointerEventsCheck: 0 });
    await expect(field).toHaveValue('');
  },
};

/** Keyboard focus lifts the fill to the surface and adds the ring: 2px, 2px out. */
export const KeyboardFocus: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    const restingFill = getComputedStyle(field).backgroundColor;
    await userEvent.tab();
    await expect(field).toHaveFocus();
    await expect(field).toHaveStyle({
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineOffset: '2px',
    });
    // The fill eases over 120ms.
    await waitFor(() => expect(getComputedStyle(field).backgroundColor).not.toBe(restingFill));
  },
};

/** A long value shows in full, and long words wrap rather than scroll sideways. */
export const LongContent: Story = {
  args: {
    defaultValue:
      'You wanted the evening back. Here it is: the walk you keep meaning to take, the book on the nightstand, dinner without a screen beside the plate, and https://a-very-long-address-that-never-seems-to-end.example.com.',
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'A note to your future self' });
    await expect(field.offsetHeight).toBeGreaterThan(96);
    await expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
  },
};

const states = [
  { name: 'Rest', props: {} },
  { name: 'Filled', props: { defaultValue: 'You wanted the evening back. Here it is.' } },
  {
    name: 'Caution',
    props: { defaultValue: '   ', caution: 'Write a few words, or turn the note off' },
  },
  {
    name: 'Disabled',
    props: { disabled: true, hint: 'Turn on the blocked-screen quote to write one' },
  },
  {
    name: 'Disabled filled',
    props: {
      disabled: true,
      defaultValue: 'You wanted the evening back. Here it is.',
      hint: 'Turn on the blocked-screen quote to write one',
    },
  },
] as const satisfies readonly { name: string; props: Partial<TextAreaProps> }[];

/** Rest, filled, caution and both disabled. Hover and focus them to see those states. */
export const States: Story = {
  render: (args) => (
    <Stack gap="$6">
      {states.map(({ name, props }) => (
        <TextArea key={name} {...args} label={name} {...props} />
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const { name, props } of states) {
      const field = canvas.getByRole('textbox', { name });
      await expect(field).toHaveProperty('disabled', 'disabled' in props);
      await expect(field.getAttribute('aria-invalid')).toBe('caution' in props ? 'true' : null);
    }
  },
};

/** The same states on the dark tokens, so the test checks their contrast at night too. */
export const StatesDark: Story = {
  ...States,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
