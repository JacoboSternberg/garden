import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import { Banner } from './Banner';
import type { BannerProps } from './Banner';

/** A clock, for messages about schedules. */
const ClockIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

/**
 * The stories' args: an inline banner. Storybook can't infer args from
 * BannerProps' union of layouts, so the block stories render their own.
 */
type InlineArgs = Extract<BannerProps, { layout?: 'inline' }>;

const meta = {
  component: Banner,
  args: { tone: 'info', children: 'news.site opens again at 6:00 pm' },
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
} satisfies Meta<InlineArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One line in the tone's color, announced politely. */
export const Inline: Story = {
  args: { icon: <ClockIcon /> },
  play: async ({ canvas }) => {
    const banner = canvas.getByRole('status');
    await expect(banner).toHaveTextContent('news.site opens again at 6:00 pm');
    // 10px padding around a 20px line.
    await expect(banner.offsetHeight).toBe(40);
  },
};

/** One text action at the end. The banner stays one line high. */
export const InlineWithAction: Story = {
  args: {
    tone: 'calm',
    children: 'video.site is set aside',
    action: (
      <Button variant="link" size="compact" onClick={fn()}>
        Undo
      </Button>
    ),
  },
  play: async ({ canvas }) => {
    const banner = canvas.getByRole('status');
    await expect(banner.offsetHeight).toBe(40);
    await expect(canvas.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  },
};

/** Long messages wrap, with the icon on the first line. */
export const LongContent: Story = {
  args: {
    tone: 'caution',
    children:
      'Pausing early resets today’s rest for social.site, news.site, video.site and https://a-very-long-address-that-never-seems-to-end.example.com',
  },
  play: async ({ canvas }) => {
    const banner = canvas.getByRole('status');
    await expect(banner.offsetHeight).toBeGreaterThan(40);
    await expect(banner.scrollWidth).toBeLessThanOrEqual(banner.clientWidth);
  },
};

/** A block: title, message and a text action, with a dismiss. */
export const InfoBlock: Story = {
  render: () => <InfoBlockBanner onDismiss={fn()} />,
  play: async ({ canvas }) => {
    const banner = canvas.getByRole('status');
    await expect(banner).toHaveTextContent('Schedules use this computer’s clock');
    await expect(canvas.getByRole('link', { name: 'See schedules' })).toBeInTheDocument();
    const dismiss = canvas.getByRole('button', { name: 'Dismiss' });
    // A 44px hit area.
    await expect(dismiss.offsetWidth).toBe(44);
    await expect(dismiss.offsetHeight).toBe(44);
  },
};

function InfoBlockBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <Banner
      tone="info"
      layout="block"
      title="Schedules use this computer’s clock"
      onDismiss={onDismiss}
      actions={
        <Button as="a" variant="link" size="compact" href="#schedules">
          See schedules
        </Button>
      }
    >
      If you travel, your weekday hours move with you.
    </Banner>
  );
}

const dismissed = fn();

/** Dismissing calls `onDismiss`; the page then removes the banner. */
export const Dismiss: Story = {
  render: () => <InfoBlockBanner onDismiss={dismissed} />,
  play: async ({ canvas }) => {
    dismissed.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await expect(dismissed).toHaveBeenCalledOnce();
  },
};

/**
 * A caution block that blocks what the user was doing is an alert, answered
 * by its buttons. It has no dismiss.
 */
export const CautionBlock: Story = {
  render: () => (
    <Banner
      tone="caution"
      layout="block"
      title="Remove social.site from your garden?"
      actions={
        <>
          <Button variant="caution" size="compact">
            Remove
          </Button>
          <Button variant="quiet" size="compact">
            Keep it
          </Button>
        </>
      }
    >
      Its schedule and pause history will be cleared.
    </Banner>
  ),
  play: async ({ canvas }) => {
    const banner = canvas.getByRole('alert');
    await expect(banner).toHaveTextContent('Remove social.site from your garden?');
    await expect(canvas.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  },
};

/** A calm block confirms, with a next step. */
export const CalmBlock: Story = {
  render: () => (
    <Banner
      tone="calm"
      layout="block"
      title="Your garden is planted"
      onDismiss={fn()}
      actions={
        <Button variant="primary" size="compact">
          Add another site
        </Button>
      }
    >
      Two sites will rest on weekdays from 9 to 5.
    </Banner>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Your garden is planted');
  },
};

/** The painted logo can stand in for the calm block's check, at 40px. */
export const CalmBlockWithLogo: Story = {
  render: () => (
    <Banner tone="calm" layout="block" title="Your garden is planted" icon={<Logo size={40} />}>
      Two sites will rest on weekdays from 9 to 5.
    </Banner>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Your garden is planted');
  },
};

/** Every tone, inline and as a block. */
function AllTones() {
  return (
    <Stack gap="$8">
      <Stack gap="$3">
        <Text variant="overline" as="h2">
          Inline
        </Text>
        <Banner tone="info" icon={<ClockIcon />}>
          news.site opens again at 6:00 pm
        </Banner>
        <Banner tone="caution">Pausing early resets today’s rest</Banner>
        <Banner
          tone="calm"
          action={
            <Button variant="link" size="compact">
              Undo
            </Button>
          }
        >
          video.site is set aside
        </Banner>
      </Stack>
      <Stack gap="$3">
        <Text variant="overline" as="h2">
          Block
        </Text>
        <InfoBlockBanner onDismiss={fn()} />
        <Banner
          tone="caution"
          layout="block"
          role="status"
          title="Remove social.site from your garden?"
          actions={
            <>
              <Button variant="caution" size="compact">
                Remove
              </Button>
              <Button variant="quiet" size="compact">
                Keep it
              </Button>
            </>
          }
        >
          Its schedule and pause history will be cleared.
        </Banner>
        <Banner
          tone="calm"
          layout="block"
          title="Your garden is planted"
          onDismiss={fn()}
          actions={
            <Button variant="primary" size="compact">
              Add another site
            </Button>
          }
        >
          Two sites will rest on weekdays from 9 to 5.
        </Banner>
      </Stack>
    </Stack>
  );
}

export const Tones: Story = {
  render: () => <AllTones />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('status')).toHaveLength(6);
  },
};

/** The same tones on the dark tokens, so the test checks their contrast at night too. */
export const TonesDark: Story = {
  ...Tones,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
