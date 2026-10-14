import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { Stack } from '@/components/Stack';
import { SwitchRow } from './SwitchRow';
import type { SwitchRowProps } from './SwitchRow';

/** Holds the value itself, starting from `checked`, as a page wired to storage would. */
function ControlledRow({ checked: initial, onCheckedChange, ...props }: SwitchRowProps) {
  const [checked, setChecked] = useState(initial);
  return (
    <SwitchRow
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
  component: SwitchRow,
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
} satisfies Meta<typeof SwitchRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The label names the switch and the description describes it. */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await expect(control).toHaveAccessibleDescription('Saturday and Sunday stay quiet too');
    await userEvent.click(control);
    await expect(args.onCheckedChange).toHaveBeenCalledOnce();
    await expect(args.onCheckedChange).toHaveBeenCalledWith(true);
  },
};

/** Without a description, the label stands alone. */
export const LabelOnly: Story = {
  args: { description: undefined },
  play: async ({ canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await expect(control).not.toHaveAttribute('aria-describedby');
  },
};

/** Clicking the label flips the switch too. */
export const ClickLabel: Story = {
  render: (args) => <ControlledRow {...args} />,
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Block on weekends' });
    await userEvent.click(canvas.getByText('Block on weekends'));
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await expect(args.onCheckedChange).toHaveBeenCalledWith(true);
  },
};

/** A disabled row mutes its label, and neither the label nor the switch flips it. */
export const Disabled: Story = {
  render: (args) => (
    <Stack>
      <SwitchRow {...args} disabled />
      <SwitchRow
        {...args}
        label="Show a quote"
        description="A short line instead of a plain message"
        checked
        disabled
      />
    </Stack>
  ),
  play: async ({ args, canvas }) => {
    const off = canvas.getByRole('switch', { name: 'Block on weekends' });
    const on = canvas.getByRole('switch', { name: 'Show a quote' });
    await expect(off).toBeDisabled();
    await expect(on).toBeDisabled();
    await expect(on).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(off, { pointerEventsCheck: 0 });
    await userEvent.click(canvas.getByText('Block on weekends'));
    await expect(args.onCheckedChange).not.toHaveBeenCalled();
  },
};

export const DisabledDark: Story = {
  ...Disabled,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

const settings = [
  {
    key: 'weekends',
    label: 'Block on weekends',
    description: 'Saturday and Sunday stay quiet too',
    checked: true,
  },
  {
    key: 'quote',
    label: 'Show a quote on the blocked screen',
    description: 'A short line instead of a plain message',
    checked: true,
  },
  {
    key: 'wait',
    label: 'Ask me to wait before pausing early',
    description: 'A ten-second pause before a site reopens',
    checked: false,
  },
];

/** The rows of a settings page, separated by the list that holds them. */
export const SettingsList: Story = {
  render: (args) => (
    <Stack as="ul" p="$0" m="$0" style={{ listStyle: 'none' }}>
      {settings.map(({ key, ...setting }) => (
        <li key={key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <ControlledRow {...setting} onCheckedChange={args.onCheckedChange} />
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

/** The same rows on the dark tokens, so the test checks their contrast at night too. */
export const SettingsListDark: Story = {
  ...SettingsList,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** A long label wraps within its column; the switch stays put at the right. */
export const LongContent: Story = {
  args: {
    label:
      'Keep every site on the list quiet, including the ones added from the popup while the garden is resting',
    description: 'This also covers subdomains such as averyveryverylongsubdomain.example.com',
  },
  play: async ({ canvas }) => {
    const control = canvas.getByRole('switch');
    await expect(control.offsetWidth).toBe(52);
    await expect(control.offsetHeight).toBe(44);
  },
};
