import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { spaceTokens } from '@/components/Box';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { Button, buttonSizes, buttonVariants } from './Button';
import type { ButtonVariant } from './Button';

// Stroke icons from the design's Buttons board. They take the button's text color.
function LeafIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 21V11" />
      <path d="M12 11c0-4 3-7 8-7 0 5-3 8-8 7z" />
      <path d="M12 14c0-3-2.5-5.5-7-5.5 0 4 2.5 6 7 5.5z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </svg>
  );
}

const marginControl = { control: 'select', options: [undefined, ...spaceTokens, 'auto'] } as const;

const meta = {
  component: Button,
  args: { variant: 'primary', children: 'Add site', onClick: fn() },
  argTypes: {
    variant: { control: 'select', options: buttonVariants },
    size: { control: 'inline-radio', options: buttonSizes },
    icon: { control: false },
    m: marginControl,
    'm-x': marginControl,
    'm-y': marginControl,
    'm-l': marginControl,
    'm-r': marginControl,
    'm-t': marginControl,
    'm-b': marginControl,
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
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Button<'button'>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A primary button, with controls for the other variants and sizes. */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button', { name: 'Add site' });
    await expect(button).toHaveAttribute('type', 'button');
    await expect(button).toHaveClass('button', 'button--primary', 'button--default');
    // 44px tall at the default font size.
    await expect(button.offsetHeight).toBe(44);
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

/** Labels from the design: what each variant is for. */
const labels: Record<ButtonVariant, string> = {
  primary: 'Add site',
  secondary: 'Schedule',
  quiet: 'Cancel',
  caution: 'Remove',
  link: 'Edit garden',
};

/** Every variant, enabled and disabled. Hover and press them to see their states. */
export const Variants: Story = {
  render: () => (
    <Stack gap="$4">
      {buttonVariants.map((variant) => (
        <Stack key={variant} direction="horizontal" gap="$6" align="center">
          <Text variant="code" style={{ width: '6rem' }}>
            {variant}
          </Text>
          <Button variant={variant}>{labels[variant]}</Button>
          <Button variant={variant} disabled>
            {labels[variant]}
          </Button>
        </Stack>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const variant of buttonVariants) {
      const [enabled, disabled] = canvas.getAllByRole('button', { name: labels[variant] });
      await expect(enabled).toHaveClass(`button--${variant}`);
      await expect(enabled).toBeEnabled();
      await expect(disabled).toBeDisabled();
    }
  },
};

/** Variants on the dark tokens, so the test checks their contrast at night too. */
export const VariantsDark: Story = {
  ...Variants,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** Large for the blocked screen and onboarding, compact for dense settings tables. */
export const Sizes: Story = {
  render: () => (
    <Stack direction="horizontal" gap="$4" align="center">
      <Button variant="primary" size="large">
        Start resting
      </Button>
      <Button variant="primary">Add site</Button>
      <Button variant="secondary" size="compact">
        Edit
      </Button>
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Start resting' }).offsetHeight).toBe(52);
    await expect(canvas.getByRole('button', { name: 'Add site' }).offsetHeight).toBe(44);
    const compact = canvas.getByRole('button', { name: 'Edit' });
    await expect(compact.offsetHeight).toBe(36);
    // The compact button still answers clicks across a 44px band.
    const hitArea = getComputedStyle(compact, '::before');
    await expect(hitArea.top).toBe('-4px');
    await expect(hitArea.bottom).toBe('-4px');
  },
};

/** An icon leads the label; an icon alone makes a square button that needs an `aria-label`. */
export const WithIcons: Story = {
  render: () => (
    <Stack direction="horizontal" gap="$4" align="center">
      <Button variant="primary" icon={<LeafIcon />}>
        Rest now
      </Button>
      <Button variant="secondary" icon={<PlusIcon />}>
        Add site
      </Button>
      <Button variant="quiet" icon={<SettingsIcon />} aria-label="Settings" />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const withLabel = canvas.getByRole('button', { name: 'Rest now' });
    await expect(withLabel).toHaveClass('button--with-icon');
    const iconOnly = canvas.getByRole('button', { name: 'Settings' });
    await expect(iconOnly).toHaveClass('button--icon-only');
    await expect(iconOnly.offsetWidth).toBe(44);
    await expect(iconOnly.offsetHeight).toBe(44);
  },
};

/** A disabled button can't be clicked. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button', { name: 'Add site' });
    await expect(button).toBeDisabled();
    await userEvent.click(button, { pointerEventsCheck: 0 });
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

/** Keyboard focus shows the focus ring: 2px, 2px out. */
export const KeyboardFocus: Story = {
  args: { variant: 'secondary', children: 'Schedule' },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    const button = canvas.getByRole('button', { name: 'Schedule' });
    await expect(button).toHaveFocus();
    await expect(button).toHaveStyle({
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineOffset: '2px',
    });
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

/** `type="submit"` makes the button a form's action. */
export const Submit: Story = {
  args: { type: 'submit' },
  render: (args) => (
    <form
      aria-label="Add a site"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <Button {...args} />
    </form>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add site' })).toHaveAttribute(
      'type',
      'submit',
    );
  },
};

/** Buttons take Box's margin props, but not padding, which the size sets. */
export const Margin: Story = {
  render: () => (
    <Stack direction="horizontal" align="center" p="$3" style={{ background: 'var(--bg-surface)' }}>
      <Text variant="body">social.site</Text>
      <Button variant="caution" size="compact" m-l="auto">
        Remove
      </Button>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Remove' });
    await expect(button.style.marginLeft).toBe('auto');
    await expect(button.hasAttribute('m-l')).toBe(false);
  },
};

/** A long label stays on one line rather than wrapping; the design asks for shorter copy instead. */
export const LongContent: Story = {
  args: { children: 'Set aside averyveryverylongsubdomain.example.com' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button');
    await expect(button.offsetHeight).toBe(44);
  },
};

/** `as="a"` renders a link styled as the variant, e.g. a link out to an event from the blocked screen. */
export const AsLink: Story = {
  render: () => (
    <Stack direction="horizontal" gap="$4" align="center">
      <Button as="a" variant="link" href="https://example.com/events">
        See what’s on nearby
      </Button>
      <Button as="a" variant="primary" href="https://example.com/events" icon={<LeafIcon />}>
        Find an event
      </Button>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'See what’s on nearby' });
    await expect(link.tagName).toBe('A');
    await expect(link).toHaveAttribute('href', 'https://example.com/events');
    await expect(link).not.toHaveAttribute('type');
    await expect(link).toHaveClass('button', 'button--link');
    await expect(getComputedStyle(link).textDecorationLine).toBe('underline');

    // Other variants keep their look as links: no underline, the same height.
    const primary = canvas.getByRole('link', { name: 'Find an event' });
    await expect(getComputedStyle(primary).textDecorationLine).toBe('none');
    await expect(primary.offsetHeight).toBe(44);

    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(link).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' });
  },
};

/** Links on the dark tokens, so the test checks their contrast at night too. */
export const AsLinkDark: Story = {
  ...AsLink,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
