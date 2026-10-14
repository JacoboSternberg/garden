import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { Switch } from './Switch';
import type { SwitchProps } from './Switch';

/**
 * The stories' args: a switch named by `aria-label`. Storybook can't infer
 * args from SwitchProps' union of names, so the stories use this half of it.
 */
type LabelledSwitchProps = Extract<SwitchProps, { 'aria-label': string }>;

/** Holds the value itself, starting from `checked`, as a page wired to storage would. */
function ControlledSwitch({ checked: initial, onCheckedChange, ...props }: SwitchProps) {
  const [checked, setChecked] = useState(initial);
  return (
    <Switch
      {...props}
      checked={checked}
      onCheckedChange={(next) => {
        setChecked(next);
        onCheckedChange(next);
      }}
    />
  );
}

const meta = {
  component: Switch,
  args: { 'aria-label': 'Block on weekends', checked: false, onCheckedChange: fn() },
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
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<LabelledSwitchProps>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Off. Flipping it reports the new value at once. */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await expect(control).toHaveAttribute('type', 'button');
    // The hit area is 52 × 44px around the 44 × 26px track.
    await expect(control.offsetWidth).toBe(52);
    await expect(control.offsetHeight).toBe(44);
    await userEvent.click(control);
    await expect(args.onCheckedChange).toHaveBeenCalledOnce();
    await expect(args.onCheckedChange).toHaveBeenCalledWith(true);
  },
};

export const On: Story = {
  args: { checked: true },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(control);
    await expect(args.onCheckedChange).toHaveBeenCalledOnce();
    await expect(args.onCheckedChange).toHaveBeenCalledWith(false);
  },
};

const states = [
  { name: 'Off', checked: false, disabled: false },
  { name: 'On', checked: true, disabled: false },
  { name: 'Disabled off', checked: false, disabled: true },
  { name: 'Disabled on', checked: true, disabled: true },
] as const;

/** Off, on and both disabled. Hover and press them to see those states. */
export const States: Story = {
  render: (args) => (
    <Stack gap="$2">
      {states.map(({ name, checked, disabled }) => (
        <Stack key={name} direction="horizontal" gap="$4" align="center">
          <Text variant="code" style={{ width: '8rem' }}>
            {name}
          </Text>
          <ControlledSwitch {...args} aria-label={name} checked={checked} disabled={disabled} />
        </Stack>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const { name, checked, disabled } of states) {
      const control = canvas.getByRole('switch', { name });
      await expect(control).toHaveAttribute('aria-checked', String(checked));
      await expect(control).toHaveProperty('disabled', disabled);
    }
  },
};

/** The same states on the dark tokens, so the test checks their contrast at night too. */
export const StatesDark: Story = {
  ...States,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** A disabled switch can't be flipped. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toBeDisabled();
    await userEvent.click(control, { pointerEventsCheck: 0 });
    await expect(args.onCheckedChange).not.toHaveBeenCalled();
  },
};

/** Keyboard focus rings the track: 2px, 2px out. Space and Enter both flip it. */
export const KeyboardFocus: Story = {
  render: (args) => <ControlledSwitch {...args} />,
  play: async ({ canvas }) => {
    await userEvent.tab();
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toHaveFocus();
    const track = control.querySelector('.switch__track');
    await expect(track).toHaveStyle({
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineOffset: '2px',
    });
    await userEvent.keyboard(' ');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{Enter}');
    await expect(control).toHaveAttribute('aria-checked', 'false');
  },
};

/** Named by text elsewhere on the page with `aria-labelledby`, e.g. a table's column header. */
export const LabelledBy: Story = {
  render: (args) => (
    <Stack direction="horizontal" gap="$4" align="center">
      <Text variant="body" id="weekends-heading">
        Weekends
      </Text>
      <ControlledSwitch
        checked={args.checked}
        onCheckedChange={args.onCheckedChange}
        aria-labelledby="weekends-heading"
      />
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', { name: 'Weekends' })).toBeInTheDocument();
  },
};
