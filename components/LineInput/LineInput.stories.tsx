import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Stack } from '@/components/Stack';
import { LineInput } from './LineInput';
import type { LineInputProps } from './LineInput';

/** Checks the address on blur and clears the caution on edit, as the spec asks. */
function AddressLineInput({ onChange, onBlur, ...props }: LineInputProps) {
  const [caution, setCaution] = useState<string>();
  return (
    <LineInput
      {...props}
      caution={caution}
      onChange={(event) => {
        setCaution(undefined);
        onChange?.(event);
      }}
      onBlur={(event) => {
        const value = event.target.value.trim();
        setCaution(
          value === '' || value.includes('.') ? undefined : 'That doesn’t look like a web address',
        );
        onBlur?.(event);
      }}
    />
  );
}

const meta = {
  component: LineInput,
  args: {
    label: 'Name this garden',
    hint: 'Shown on the blocked screen',
    placeholder: 'Evening calm',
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
} satisfies Meta<typeof LineInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The label names the field and the hint describes it. Typing reports each change. */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name this garden' });
    await expect(field).toHaveAccessibleDescription('Shown on the blocked screen');
    await expect(field).toHaveAttribute('type', 'text');
    await expect(field).not.toHaveAttribute('aria-invalid');
    // 44px tall, the height of a button.
    await expect(field.offsetHeight).toBe(44);
    await userEvent.type(field, 'Quiet hours');
    await expect(field).toHaveValue('Quiet hours');
    await expect(args.onChange).toHaveBeenCalledTimes('Quiet hours'.length);
  },
};

/** Without a hint, nothing sits below the field and nothing describes it. */
export const WithoutHint: Story = {
  args: { hint: undefined },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name this garden' });
    await expect(field).not.toHaveAttribute('aria-describedby');
  },
};

/** A value already set reads in --text-primary. */
export const Filled: Story = {
  args: { defaultValue: 'Evening calm' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Name this garden' })).toHaveValue(
      'Evening calm',
    );
  },
};

/**
 * A caution replaces the hint, edges the field in --caution and marks it
 * invalid, so screen readers read the note with the field.
 */
export const Caution: Story = {
  args: {
    label: 'Set aside a site',
    hint: 'Paste a full address or just the domain',
    caution: 'That doesn’t look like a web address',
    type: 'url',
    placeholder: 'example.com',
    defaultValue: 'social site',
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Set aside a site' });
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('That doesn’t look like a web address');
    await expect(canvas.queryByText('Paste a full address or just the domain')).toBeNull();
    // The edge doubles to 2px without moving the field.
    await expect(field.offsetHeight).toBe(44);
  },
};

/** The caution shows when the field loses focus, never while typing, and clears on the next edit. */
export const CautionOnBlur: Story = {
  args: {
    label: 'Set aside a site',
    hint: 'Paste a full address or just the domain',
    type: 'url',
    placeholder: 'example.com',
  },
  render: (args) => <AddressLineInput {...args} />,
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Set aside a site' });
    await userEvent.type(field, 'social site');
    await expect(field).not.toHaveAttribute('aria-invalid');
    await userEvent.tab();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('That doesn’t look like a web address');
    await userEvent.clear(field);
    await expect(field).not.toHaveAttribute('aria-invalid');
    await expect(field).toHaveAccessibleDescription('Paste a full address or just the domain');
  },
};

/** Disabled fields can't be typed in. The hint says why it is off and how to turn it on. */
export const Disabled: Story = {
  args: { disabled: true, hint: 'You can rename it when the garden wakes' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name this garden' });
    await expect(field).toBeDisabled();
    await userEvent.type(field, 'Quiet hours', { pointerEventsCheck: 0 });
    await expect(field).toHaveValue('');
  },
};

/** Keyboard focus lifts the fill to the surface and adds the ring: 2px, 2px out. */
export const KeyboardFocus: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name this garden' });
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

/** Long labels and hints wrap; the field keeps its height. */
export const LongContent: Story = {
  args: {
    label: 'A name for this garden that you will see each time a site is set aside',
    hint: 'Shown on the blocked screen, above the quote, in the same quiet type as the rest of the page',
    defaultValue: 'An evening garden for reading, walking and slow dinners without the feed',
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: /A name for this garden/ });
    await expect(field.offsetHeight).toBe(44);
  },
};

const states = [
  { name: 'Rest', props: {} },
  { name: 'Filled', props: { defaultValue: 'social.site' } },
  {
    name: 'Caution',
    props: { defaultValue: 'social site', caution: 'That doesn’t look like a web address' },
  },
  {
    name: 'Disabled',
    props: { disabled: true, hint: 'Unavailable while your garden is resting' },
  },
  {
    name: 'Disabled filled',
    props: {
      disabled: true,
      defaultValue: 'social.site',
      hint: 'Unavailable while your garden is resting',
    },
  },
] as const satisfies readonly { name: string; props: Partial<LineInputProps> }[];

/** Rest, filled, caution and both disabled. Hover and focus them to see those states. */
export const States: Story = {
  args: { hint: 'Paste a full address or just the domain', placeholder: 'example.com' },
  render: (args) => (
    <Stack gap="$6">
      {states.map(({ name, props }) => (
        <LineInput key={name} {...args} type="url" label={name} {...props} />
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
