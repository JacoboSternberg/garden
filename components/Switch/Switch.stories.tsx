import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { Stack } from '@/components/Stack';
import { Switch } from './Switch';

/** Holds the value itself, as a page wired to storage would. */
function Controlled({ initial = false, ...props }: Omit<React.ComponentProps<typeof Switch>, 'checked' | 'onCheckedChange'> & { initial?: boolean }) {
  const [checked, setChecked] = useState(initial);
  return <Switch {...props} checked={checked} onCheckedChange={setChecked} />;
}

const meta = {
  component: Switch,
  args: {
    label: 'Block on weekends',
    description: 'Saturday and Sunday stay quiet too',
    checked: false,
    onCheckedChange: fn(),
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
        <div style={{ maxWidth: '30rem' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Off, with a description. Flipping it reports the new value at once. */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await expect(control).toHaveAccessibleDescription('Saturday and Sunday stay quiet too');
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

/** Off, on and disabled, as the setting rows of a settings page. */
export const SettingsList: Story = {
  render: () => (
    <Stack as="ul" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {[
        <Controlled key="weekends" initial label="Block on weekends" description="Saturday and Sunday stay quiet too" />,
        <Controlled key="quote" initial label="Show a quote on the blocked screen" description="A short line instead of a plain message" />,
        <Controlled key="wait" label="Ask me to wait before pausing early" description="A ten-second pause before a site reopens" />,
      ].map((row) => (
        <li key={row.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          {row}
        </li>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const wait = canvas.getByRole('switch', { name: 'Ask me to wait before pausing early' });
    await expect(wait).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(wait);
    await expect(wait).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(wait);
    await expect(wait).toHaveAttribute('aria-checked', 'false');
  },
};

/** The same switches on the dark tokens, so the test checks their contrast at night too. */
export const SettingsListDark: Story = {
  ...SettingsList,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** Without a description, the label stands alone. */
export const LabelOnly: Story = {
  args: { description: undefined },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).not.toHaveAttribute('aria-describedby');
  },
};

/** Clicking the label flips the switch too. */
export const ClickLabel: Story = {
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await userEvent.click(canvas.getByText('Block on weekends'));
    await expect(control).toHaveAttribute('aria-checked', 'true');
  },
};

/** A disabled switch, off and on, can't be flipped. */
export const Disabled: Story = {
  render: (args) => (
    <Stack>
      <Switch {...args} label="Block on weekends" disabled />
      <Switch {...args} label="Show a quote" description="A short line instead of a plain message" checked disabled />
    </Stack>
  ),
  play: async ({ args, canvas }) => {
    const [off, on] = canvas.getAllByRole('switch');
    await expect(off).toBeDisabled();
    await expect(on).toBeDisabled();
    await expect(on).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(off as HTMLElement, { pointerEventsCheck: 0 });
    await expect(args.onCheckedChange).not.toHaveBeenCalled();
  },
};

export const DisabledDark: Story = {
  ...Disabled,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** Keyboard focus rings the track: 2px, 2px out. Space and Enter both flip it. */
export const KeyboardFocus: Story = {
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas }) => {
    await userEvent.tab();
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toHaveFocus();
    const track = control.querySelector('.switch__track');
    await expect(track).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px', outlineOffset: '2px' });
    await userEvent.keyboard(' ');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{Enter}');
    await expect(control).toHaveAttribute('aria-checked', 'false');
  },
};

/** A long label wraps within its column; the switch stays put at the right. */
export const LongContent: Story = {
  args: {
    label: 'Keep every site on the list quiet, including the ones added from the popup while the garden is resting',
    description: 'This also covers subdomains such as averyveryverylongsubdomain.example.com',
  },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas }) => {
    const control = canvas.getByRole('switch');
    await expect(control.offsetWidth).toBe(52);
    await expect(control.offsetHeight).toBe(44);
  },
};
