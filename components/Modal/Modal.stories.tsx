import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { TimeRangeInput } from '@/components/TimeRangeInput';
import { Modal } from './Modal';
import type { ModalProps } from './Modal';

/**
 * Opens from a button, as a page would, and closes through `onClose`. Every story
 * starts closed: `showModal()` makes the whole page inert, so an open modal would
 * take over the Docs page.
 */
function Demo({ onClose, actions, ...props }: ModalProps) {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    onClose();
  };
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setOpen(true);
        }}
      >
        Open modal
      </Button>
      <Modal
        {...props}
        open={open}
        onClose={close}
        actions={
          actions ?? (
            <>
              <Button variant="quiet" onClick={close}>
                Cancel
              </Button>
              <Button variant="primary" onClick={close}>
                Save
              </Button>
            </>
          )
        }
      />
    </>
  );
}

/** Holds the range, as the page around it will. */
function ScheduleBody() {
  const [range, setRange] = useState<{ start: number | null; end: number | null }>({
    start: 9 * 60,
    end: 17 * 60,
  });
  return (
    <TimeRangeInput
      label="Rest between"
      {...range}
      onChange={(start, end) => {
        setRange({ start, end });
      }}
    />
  );
}

const meta = {
  component: Modal,
  args: {
    open: false,
    title: 'Set a schedule',
    description: 'news.site rests between these hours every day.',
    onClose: fn(),
    children: <Text variant="body">Whatever the holder puts here.</Text>,
  },
  render: (args) => <Demo {...args} />,
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

async function openModal(canvas: Canvas) {
  const trigger = canvas.getByRole('button', { name: 'Open modal' });
  await userEvent.click(trigger);
  const dialog = canvas.getByRole<HTMLDialogElement>('dialog');
  await expect(dialog.open).toBe(true);
  return { trigger, dialog };
}

/**
 * Named by its title and described by its line. Focus moves to the first control
 * inside, can't reach the page behind, and returns to the button that opened it.
 */
export const Default: Story = {
  play: async ({ args, canvas }) => {
    const { trigger, dialog } = await openModal(canvas);
    await expect(dialog).toHaveAccessibleName('Set a schedule');
    await expect(dialog).toHaveAccessibleDescription(
      'news.site rests between these hours every day.',
    );
    await expect(dialog.matches(':modal')).toBe(true);

    const cancel = canvas.getByRole('button', { name: 'Cancel' });
    await expect(cancel).toHaveFocus();
    // The page behind is inert, so it can't take focus even when asked to.
    trigger.focus();
    await expect(cancel).toHaveFocus();

    await userEvent.click(cancel);
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(dialog.open).toBe(false);
    await expect(trigger).toHaveFocus();
  },
};

/** The surface's sizes, from the design. */
export const Surface: Story = {
  play: async ({ canvas }) => {
    const { dialog } = await openModal(canvas);
    await expect(dialog.getBoundingClientRect().top).toBe(72);
    await expect(dialog.offsetWidth).toBe(348);
    const surface = dialog.firstElementChild;
    if (surface === null) throw new Error('No surface');
    // Filling the dialog is what makes a click on the dialog a click on the scrim.
    await expect(surface.getBoundingClientRect().height).toBe(dialog.offsetHeight);
    await expect(getComputedStyle(surface).padding).toBe('20px');
    await expect(getComputedStyle(surface).borderRadius).toBe('14px');
  },
};

/** Without a line below the title, nothing describes the modal. */
export const WithoutDescription: Story = {
  args: { description: undefined },
  play: async ({ canvas }) => {
    const { dialog } = await openModal(canvas);
    await expect(dialog).toHaveAccessibleName('Set a schedule');
    await expect(dialog).not.toHaveAttribute('aria-describedby');
  },
};

/** Escape asks the holder to close it, and focus goes back. */
export const Escape: Story = {
  play: async ({ args, canvas }) => {
    const { trigger, dialog } = await openModal(canvas);
    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(dialog.open).toBe(false);
    await expect(trigger).toHaveFocus();
  },
};

/** A click on the scrim closes it. A click on the surface doesn't. */
export const ScrimClick: Story = {
  play: async ({ args, canvas }) => {
    const { dialog } = await openModal(canvas);
    await userEvent.click(canvas.getByRole('heading', { name: 'Set a schedule' }));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.open).toBe(true);
    // The scrim is the dialog's ::backdrop, whose events land on the dialog.
    await userEvent.click(dialog);
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(dialog.open).toBe(false);
  },
};

/** A press that starts on the surface and ends on the scrim, like a drag, doesn't close it. */
export const DragOffTheSurface: Story = {
  play: async ({ args, canvas }) => {
    const { dialog } = await openModal(canvas);
    const heading = canvas.getByRole('heading', { name: 'Set a schedule' });
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: heading },
      { target: dialog },
      { keys: '[/MouseLeft]', target: dialog },
    ]);
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.open).toBe(true);
  },
};

/**
 * The design's use: the first field takes focus, its list isn't clipped by the
 * modal, and Escape closes only the list.
 */
export const WithTimeRangeInput: Story = {
  args: { children: <ScheduleBody /> },
  play: async ({ args, canvas }) => {
    const { dialog } = await openModal(canvas);
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await expect(start).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    const list = canvas.getByRole('listbox', { name: 'Start time', hidden: true });
    await waitFor(() => expect(list).toHaveFocus());
    await expect(list.getBoundingClientRect().height).toBe(200);
    await expect(list.getBoundingClientRect().bottom).toBeGreaterThan(
      dialog.firstElementChild?.getBoundingClientRect().bottom ?? 0,
    );

    await userEvent.keyboard('{Escape}');
    await expect(list.matches(':popover-open')).toBe(false);
    await expect(start).toHaveFocus();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.open).toBe(true);

    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(dialog.open).toBe(false);
  },
};

/** The same on the dark tokens, so the test checks their contrast at night too. */
export const WithTimeRangeInputDark: Story = {
  ...WithTimeRangeInput,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

const paragraph =
  'A site rests between these hours every day, and stays open the rest of the time. ';

/** Too tall for the window: the content scrolls, between a title and actions that stay put. */
export const LongContent: Story = {
  args: {
    title: 'A title long enough to run onto a second line of this quite narrow modal',
    description: paragraph,
    children: <Text variant="body">{paragraph.repeat(30)}</Text>,
  },
  parameters: {
    // Browsers make a scrolling box reachable with Tab on their own (checked with
    // real input in Chromium), which this rule can't see without a tabindex.
    a11y: { config: { rules: [{ id: 'scrollable-region-focusable', enabled: false }] } },
  },
  play: async ({ canvas }) => {
    const { dialog } = await openModal(canvas);
    const body = canvas.getByText(/^A site rests.*time\.\s+A site/).parentElement;
    if (body === null) throw new Error('No body');
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    const box = dialog.getBoundingClientRect();
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
    const save = canvas.getByRole('button', { name: 'Save' });
    await expect(save.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
    await waitFor(() => expect(save).toBeVisible());
  },
};

/** The open modal on the dark tokens, scrim included. */
export const Dark: Story = {
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    const { dialog } = await openModal(canvas);
    await expect(dialog.open).toBe(true);
  },
};

/** Under reduced motion it appears at once, with nothing to wait for. */
export const StillUnderReducedMotion: Story = {
  tags: ['motion', '!autodocs'],
  play: async ({ canvas }) => {
    const { dialog } = await openModal(canvas);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    await expect(getComputedStyle(dialog).transitionDuration.split(', ')[0]).toBe(
      reduced ? '0s' : '0.16s',
    );
  },
};
