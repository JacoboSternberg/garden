import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '@/components/base/Button';
import { Icon } from '@/components/base/Icon';
import { Stack } from '@/components/base/Stack';
import { Toast } from './Toast';
import type { ToastProps } from './Toast';

/** Long enough that the toasts on these pages stay put to be looked at. */
const hold = 10 * 60 * 1000;

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const undo = (onClick?: () => void) => (
  <Button variant="link" size="compact" onClick={onClick}>
    Undo
  </Button>
);

const meta = {
  component: Toast,
  args: { children: 'news.site is set aside', duration: hold },
  // The popup's 380px less var(--space-4) either side.
  parameters: { canvas: { maxWidth: '21.75rem' } },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shows a fresh toast from a button, as a page would, so its timer starts on demand. */
function Demo(props: ToastProps) {
  const [shown, setShown] = useState(0);
  const [showing, setShowing] = useState(false);
  return (
    <Stack gap="$4">
      <div>
        <Button
          variant="primary"
          onClick={() => {
            setShown(shown + 1);
            setShowing(true);
          }}
        >
          Show toast
        </Button>
      </div>
      {showing && (
        <Toast
          key={shown}
          {...props}
          onDismiss={() => {
            setShowing(false);
            props.onDismiss?.();
          }}
        />
      )}
    </Stack>
  );
}

/** The message alone, 48px high. */
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const message = canvas.getByText('news.site is set aside');
    const toast = message.closest<HTMLElement>('.toast');
    await expect(toast?.offsetHeight).toBe(48);
    await expect(canvasElement.querySelector('.toast__bar')).toHaveAttribute('aria-hidden', 'true');
  },
};

/** An icon from the consumer, in `text-secondary` and hidden from screen readers. */
export const WithIcon: Story = {
  args: { icon: <Icon name="clock" />, children: 'Your garden rests from 9:00 to 17:00' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.toast__icon')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  },
};

/** One action at the end. The toast stays 48px high. */
export const WithAction: Story = {
  args: { icon: <Icon name="check" />, action: undo() },
  play: async ({ canvas }) => {
    const toast = canvas.getByRole('button', { name: 'Undo' }).closest<HTMLElement>('.toast');
    await expect(toast?.offsetHeight).toBe(48);
  },
};

/** The message wraps, and the action keeps its place. */
export const LongContent: Story = {
  args: {
    icon: <Icon name="leaf" />,
    action: undo(),
    children: 'social.site, video.site and news.site are set aside until tomorrow morning',
  },
};

/** On light tokens, whatever the browser prefers. */
export const Light: Story = {
  args: { icon: <Icon name="check" />, action: undo() },
  globals: { theme: 'light' },
};

/** On dark tokens, whatever the browser prefers. */
export const Dark: Story = {
  args: { icon: <Icon name="check" />, action: undo() },
  globals: { theme: 'dark' },
};

/** The full behavior: it rises in, counts down, pauses under the pointer and fades out. */
export const ShowToast: Story = {
  args: { icon: <Icon name="check" />, action: undo(), duration: 5000 },
  render: (args) => <Demo {...args} />,
};

/** When its time runs out the toast leaves the page and says so, once. */
export const LeavesWhenTimeRunsOut: Story = {
  tags: ['test-only', '!autodocs'],
  args: { duration: 300, onDismiss: fn() },
  render: (args) => <Demo {...args} />,
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    await expect(canvas.getByText('news.site is set aside')).toBeInTheDocument();
    await waitFor(async () => {
      await expect(canvas.queryByText('news.site is set aside')).not.toBeInTheDocument();
    });
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

/** Hovering freezes the countdown and the bar; leaving resumes from where it stopped. */
export const PausesOnHover: Story = {
  tags: ['test-only', '!autodocs'],
  args: { duration: 800, onDismiss: fn() },
  render: (args) => <Demo {...args} />,
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const message = canvas.getByText('news.site is set aside');
    await userEvent.hover(message);
    const bar = canvasElement.querySelector<HTMLElement>('.toast__bar');
    await wait(100);
    const frozen = bar?.style.transform;
    // Past the whole duration, and the toast and its bar haven't moved.
    await wait(1000);
    await expect(message).toBeInTheDocument();
    await expect(bar?.style.transform).toBe(frozen);
    await expect(args.onDismiss).not.toHaveBeenCalled();
    await userEvent.unhover(message);
    await waitFor(async () => {
      await expect(args.onDismiss).toHaveBeenCalledOnce();
    });
  },
};

/** Focus inside the toast freezes it too, and moving away resumes it. */
export const PausesOnFocus: Story = {
  tags: ['test-only', '!autodocs'],
  args: { duration: 800, action: undo(), onDismiss: fn() },
  render: (args) => <Demo {...args} />,
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const action = canvas.getByRole('button', { name: 'Undo' });
    action.focus();
    await wait(1100);
    await expect(action).toBeInTheDocument();
    await expect(args.onDismiss).not.toHaveBeenCalled();
    action.blur();
    await waitFor(async () => {
      await expect(args.onDismiss).toHaveBeenCalledOnce();
    });
  },
};

const onUndo = fn();

/** The action runs first, then the toast leaves straight away. */
export const ActionDismisses: Story = {
  tags: ['test-only', '!autodocs'],
  args: { action: undo(onUndo), onDismiss: fn() },
  render: (args) => <Demo {...args} />,
  play: async ({ args, canvas }) => {
    onUndo.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(onUndo).toHaveBeenCalledOnce();
    await waitFor(async () => {
      await expect(args.onDismiss).toHaveBeenCalledOnce();
    });
    await expect(canvas.queryByText('news.site is set aside')).not.toBeInTheDocument();
  },
};

/** Set to `open={false}`, it leaves through the same exit. */
export const SentAway: Story = {
  tags: ['test-only', '!autodocs'],
  args: { open: false, onDismiss: fn() },
  play: async ({ args, canvas }) => {
    await waitFor(async () => {
      await expect(args.onDismiss).toHaveBeenCalledOnce();
    });
    await expect(canvas.queryByText('news.site is set aside')).not.toBeInTheDocument();
  },
};

/** Under reduced motion there's no fade or slide, and the bar steps down once a second. */
export const StillUnderReducedMotion: Story = {
  tags: ['motion', '!autodocs', 'test-only'],
  args: { duration: 2500 },
  render: (args) => <Demo {...args} />,
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const toast = canvasElement.querySelector('.toast');
    if (toast === null) throw new Error('The toast did not appear');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    await expect(getComputedStyle(toast).transitionDuration.split(', ')[0]).toBe(
      reduced ? '0s' : '0.16s',
    );
    // 700ms in, 1.8s are left: the 2s step of 2.5s under reduced motion, and
    // already past it otherwise.
    await wait(700);
    const scale = canvasElement.querySelector<HTMLElement>('.toast__bar')?.style.transform;
    if (reduced) {
      await expect(scale).toBe('scaleX(0.8)');
    } else {
      await expect(Number(scale?.match(/[\d.]+/)?.[0])).toBeLessThan(0.8);
    }
  },
};
