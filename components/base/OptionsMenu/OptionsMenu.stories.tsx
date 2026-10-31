import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { OptionsMenu } from './OptionsMenu';
import type { MenuItem, MenuOption } from './OptionsMenu';

/** A site's options, as BlockedSiteList will give them. */
function siteOptions(
  overrides: { schedule?: Partial<MenuOption>; remove?: Partial<MenuOption> } = {},
): MenuItem[] {
  return [
    { label: 'Set schedule', icon: 'clock', onSelect: fn(), ...overrides.schedule },
    'divider',
    { label: 'Remove site', icon: 'x', variant: 'caution', onSelect: fn(), ...overrides.remove },
  ];
}

/** The option with this label, so a play function can check its onSelect. */
function optionNamed(options: readonly MenuItem[], label: string): MenuOption {
  const option = options.find((item) => item !== 'divider' && item.label === label);
  if (option === undefined || option === 'divider') throw new Error(`No option "${label}"`);
  return option;
}

const meta = {
  component: OptionsMenu,
  args: {
    label: 'Options for news.site',
    options: siteOptions(),
    onClose: fn(),
  },
} satisfies Meta<typeof OptionsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A site's options: Set schedule, then Remove site in the caution style below
 * a divider. Choosing an option calls its onSelect.
 */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('menu', { name: 'Options for news.site' })).toBeVisible();
    await expect(canvas.getByRole('separator')).toBeVisible();
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Set schedule' }));
    await expect(optionNamed(args.options, 'Set schedule').onSelect).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Remove site' }));
    await expect(optionNamed(args.options, 'Remove site').onSelect).toHaveBeenCalledTimes(1);
  },
};

/** A disabled option is muted and still reachable, but choosing it does nothing. */
export const DisabledOption: Story = {
  args: { options: siteOptions({ schedule: { disabled: true } }) },
  play: async ({ args, canvas, userEvent }) => {
    const option = canvas.getByRole('menuitem', { name: 'Set schedule' });
    await expect(option).toHaveAttribute('aria-disabled', 'true');
    await expect(option).not.toBeDisabled();
    await userEvent.click(option);
    await expect(optionNamed(args.options, 'Set schedule').onSelect).not.toHaveBeenCalled();
  },
};

/** Any number of options, with or without icons, in groups. */
export const MoreOptions: Story = {
  args: {
    options: [
      { label: 'Set schedule', icon: 'clock', onSelect: fn() },
      { label: 'Settings', icon: 'settings', onSelect: fn() },
      { label: 'No icon', onSelect: fn() },
      'divider',
      { label: 'Remove site', icon: 'x', variant: 'caution', onSelect: fn() },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('menuitem')).toHaveLength(4);
  },
};

/** A label too long for the menu ends in an ellipsis instead of wrapping. */
export const LongLabel: Story = {
  args: {
    options: [
      { label: 'Set aside a-very-long-subdomain.example.com', icon: 'leaf', onSelect: fn() },
    ],
  },
  play: async ({ canvas }) => {
    // Still one 44px line.
    await expect(canvas.getByRole('menuitem').offsetHeight).toBe(44);
  },
};

/**
 * Opened from the keyboard: the first option takes focus, the arrow keys
 * (wrapping), Home and End move between options, disabled ones included,
 * and Escape and Tab close the menu.
 */
export const Keyboard: Story = {
  tags: ['test-only', '!autodocs'],
  args: { autoFocus: true, options: siteOptions({ remove: { disabled: true } }) },
  play: async ({ args, canvas, userEvent }) => {
    const first = canvas.getByRole('menuitem', { name: 'Set schedule' });
    const last = canvas.getByRole('menuitem', { name: 'Remove site' });
    await expect(first).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    await expect(last).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(first).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(last).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(first).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(last).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await expect(optionNamed(args.options, 'Remove site').onSelect).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowUp}{Enter}');
    await expect(optionNamed(args.options, 'Set schedule').onSelect).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
};

/** Pinned to dark mode, so its test also checks dark-mode contrast, disabled option included. */
export const Dark: Story = {
  args: { options: siteOptions({ schedule: { disabled: true } }) },
  globals: { theme: 'dark' },
};
