import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '@/components/base/Button';
import { Icon } from '@/components/base/Icon';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import { ToastStack } from './ToastStack';
import { useToasts } from './useToasts';
import type { ToastEntry } from './useToasts';

/** Long enough that the toasts on these pages stay put to be looked at. */
const hold = 10 * 60 * 1000;

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const undoButton = (
  <Button variant="link" size="compact">
    Undo
  </Button>
);

/** A toast as the popup would show one after removing this site. */
const removal = (hostname: string): ToastEntry => ({
  key: hostname,
  open: true,
  message: `${hostname} was removed from your garden.`,
  icon: <Icon name="check" />,
  action: undoButton,
  duration: hold,
});

const three = [removal('forum.site'), removal('games.site'), removal('music.site')];

/** The popup: 380 × 600, the positioned holder the stack pins itself to. */
function Popup({ children }: { children: ReactNode }) {
  return (
    <div
      data-testid="popup"
      style={{
        position: 'relative',
        width: '23.75rem',
        height: '37.5rem',
        overflow: 'hidden',
        borderRadius: 'var(--radius-xl)',
        background: 'var(--bg-surface)',
      }}
    >
      {children}
    </div>
  );
}

const inPopup: Decorator = (Story) => (
  <Popup>
    <Story />
  </Popup>
);

const meta = {
  component: ToastStack,
  decorators: [inPopup],
  args: { toasts: three, onDismiss: fn() },
} satisfies Meta<typeof ToastStack>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shows toasts from buttons, as a page would, through `useToasts`. */
function Demo({ duration = hold }: { duration?: number }) {
  const { toasts, show, remove } = useToasts();
  const count = useRef(0);
  return (
    <>
      <Stack gap="$2" p="$5" align="flex-start">
        <Button
          variant="secondary"
          onClick={() => {
            count.current += 1;
            show({ ...removal(`site-${String(count.current)}.site`), duration });
          }}
        >
          Remove a site
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            count.current += 1;
            show({ id: 'schedule', message: `Schedule ${String(count.current)} saved`, duration });
          }}
        >
          Save the schedule
        </Button>
      </Stack>
      <ToastStack toasts={toasts} onDismiss={remove} />
    </>
  );
}

/** An older toast about to run out, under which a newer one stays. */
function OldestLeaving() {
  const [toasts, setToasts] = useState([
    { ...removal('forum.site'), duration: 400 },
    removal('games.site'),
  ]);
  return (
    <ToastStack
      toasts={toasts}
      onDismiss={(key) => {
        setToasts((current) => current.filter((toast) => toast.key !== key));
      }}
    />
  );
}

/** Nothing to show: the live region stays on the page, with no height to get in the way. */
export const Empty: Story = {
  args: { toasts: [] },
  play: async ({ canvas }) => {
    const stack = canvas.getByRole('status');
    await expect(stack).toBeEmptyDOMElement();
    await expect(stack.offsetHeight).toBe(0);
    await expect(getComputedStyle(stack).pointerEvents).toBe('none');
  },
};

/**
 * Three, the most it shows. The newest is at the bottom, `space-4` from the
 * popup's edges, so each toast is 348px wide, with `space-2` between them.
 */
export const Three: Story = {
  play: async ({ canvas }) => {
    const popup = canvas.getByTestId('popup').getBoundingClientRect();
    const boxes = ['forum.site', 'games.site', 'music.site'].map((hostname) => {
      const toast = canvas.getByText(`${hostname} was removed from your garden.`).closest('.toast');
      if (toast === null) throw new Error(`No toast for ${hostname}`);
      return toast.getBoundingClientRect();
    });
    const [oldest, middle, newest] = boxes;
    if (oldest === undefined || middle === undefined || newest === undefined) return;
    await expect(newest.width).toBe(348);
    await expect(newest.left - popup.left).toBe(16);
    await expect(newest.top - middle.bottom).toBe(8);
    await expect(middle.top - oldest.bottom).toBe(8);
    // It rises the last 8px as it enters.
    await waitFor(async () => {
      const toast = canvas.getByText('music.site was removed from your garden.').closest('.toast');
      await expect(popup.bottom - (toast?.getBoundingClientRect().bottom ?? 0)).toBe(16);
    });
  },
};

/** A fourth toast sends the oldest out; the live region is still the same element. */
export const FourthPushesOutOldest: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Demo />,
  play: async ({ canvas }) => {
    const stack = canvas.getByRole('status');
    const add = canvas.getByRole('button', { name: 'Remove a site' });
    await userEvent.click(add);
    await userEvent.click(add);
    await userEvent.click(add);
    await expect(canvas.getAllByRole('button', { name: 'Undo' })).toHaveLength(3);
    await userEvent.click(add);
    await waitFor(async () => {
      await expect(canvas.queryByText(/^site-1\.site/)).not.toBeInTheDocument();
    });
    await expect(canvas.getAllByRole('button', { name: 'Undo' })).toHaveLength(3);
    await expect(canvas.getByText(/^site-4\.site/)).toBeInTheDocument();
    await expect(canvas.getByRole('status')).toBe(stack);
  },
};

/** Showing the same `id` again replaces the toast, rather than adding a second. */
export const SameIdReplaces: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Demo />,
  play: async ({ canvas }) => {
    const save = canvas.getByRole('button', { name: 'Save the schedule' });
    await userEvent.click(save);
    await userEvent.click(save);
    await waitFor(async () => {
      await expect(canvas.queryByText('Schedule 1 saved')).not.toBeInTheDocument();
    });
    await expect(canvas.getByText('Schedule 2 saved')).toBeInTheDocument();
  },
};

/** The pointer over one toast pauses them all, and leaving resumes them. */
export const HoverPausesAll: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <Demo duration={800} />,
  play: async ({ canvas }) => {
    const add = canvas.getByRole('button', { name: 'Remove a site' });
    await userEvent.click(add);
    await userEvent.click(add);
    const newest = canvas.getByText(/^site-2\.site/);
    await userEvent.hover(newest);
    // Past the whole duration, and both are still here.
    await wait(1100);
    await expect(canvas.getByText(/^site-1\.site/)).toBeInTheDocument();
    await expect(newest).toBeInTheDocument();
    await userEvent.unhover(newest);
    await waitFor(async () => {
      await expect(canvas.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    });
  },
};

/** The oldest is on top and leaves first, so nothing below it moves. */
export const OldestLeavesWithoutMovingTheRest: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <OldestLeaving />,
  play: async ({ canvas }) => {
    const newest = canvas.getByText(/^games\.site/);
    // Once its entrance has finished, it should stay exactly where it is.
    await wait(200);
    const before = newest.getBoundingClientRect().top;
    await waitFor(async () => {
      await expect(canvas.queryByText(/^forum\.site/)).not.toBeInTheDocument();
    });
    await expect(newest.getBoundingClientRect().top).toBe(before);
    await expect(newest.closest('.toast-stack__item')?.getAnimations()).toHaveLength(0);
  },
};

/** The site list the stack covers while it's showing, for the In Popup stories. */
function PopupContent() {
  return (
    <Stack gap="$3" p="$5">
      <Text variant="title-2" as="h1">
        Garden
      </Text>
      <Text variant="title-3" as="h2">
        Manage your sites
      </Text>
      {['social.site', 'video.site', 'news.site', 'mail.site', 'shop.site', 'chat.site'].map(
        (hostname) => (
          <Text key={hostname} variant="body">
            {hostname}
          </Text>
        ),
      )}
    </Stack>
  );
}

/** Over the popup's content, which it covers without pushing, on light tokens. */
export const InPopupLight: Story = {
  globals: { theme: 'light' },
  render: (args) => (
    <>
      <PopupContent />
      <ToastStack {...args} />
    </>
  ),
};

/** Over the popup's content, which it covers without pushing, on dark tokens. */
export const InPopupDark: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <>
      <PopupContent />
      <ToastStack {...args} />
    </>
  ),
};
