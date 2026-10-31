import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '@/components/base/Button';
import { ScheduleModal } from './ScheduleModal';
import type { ScheduleModalProps } from './ScheduleModal';

/**
 * Mounts it from a button, as the popup does from a site's menu. Every story starts
 * closed: a modal makes the whole page inert, so it would take over the Docs page.
 */
function Demo({ onSave, onClose, ...props }: ScheduleModalProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setOpen(true);
        }}
      >
        Open
      </Button>
      {open && (
        <ScheduleModal
          {...props}
          onSave={(schedule) => {
            setOpen(false);
            onSave(schedule);
          }}
          onClose={() => {
            setOpen(false);
            onClose();
          }}
        />
      )}
    </>
  );
}

const meta = {
  component: ScheduleModal,
  args: { hostname: 'news.site', onSave: fn(), onClose: fn() },
  render: (args) => <Demo {...args} />,
} satisfies Meta<typeof ScheduleModal>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

async function open(canvas: Canvas) {
  await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
}

async function pick(canvas: Canvas, field: RegExp, time: string) {
  const button = canvas.getByRole('button', { name: field });
  await userEvent.click(button);
  const list = document.getElementById(button.getAttribute('popovertarget') ?? '');
  if (list === null) throw new Error('No list');
  await waitFor(() => expect(list).toHaveFocus());
  await userEvent.click(within(list).getByRole('option', { name: time }));
}

/** A new schedule: nothing picked, focus on the first field, and Save off until both are. */
export const SetNew: Story = {
  play: async ({ args, canvas }) => {
    await open(canvas);
    const dialog = canvas.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Set a schedule');
    await expect(dialog).toHaveAccessibleDescription(
      'news.site rests between these hours every day, and stays open the rest of the time.',
    );
    await expect(canvas.getByRole('button', { name: /^Start time, not set/ })).toHaveFocus();
    const save = canvas.getByRole('button', { name: 'Save' });
    await expect(save).toBeDisabled();

    await pick(canvas, /^Start time/, '9:00 am');
    await expect(save).toBeDisabled();
    await pick(canvas, /^End time/, '5:00 pm');
    await expect(save).toBeEnabled();
    await userEvent.click(save);
    await expect(args.onSave).toHaveBeenCalledWith({ start: 9 * 60, end: 17 * 60 });
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

/** An existing schedule starts from its hours, and an overnight range can be saved. */
export const Edit: Story = {
  args: { schedule: { start: 9 * 60, end: 17 * 60 } },
  play: async ({ args, canvas }) => {
    await open(canvas);
    await expect(canvas.getByRole('dialog')).toHaveAccessibleName('Edit schedule');
    await expect(canvas.queryByRole('button', { name: 'Start time, 9:00 am' })).not.toBeNull();
    await pick(canvas, /^Start time/, '10:00 pm');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith({ start: 22 * 60, end: 17 * 60 });
  },
};

/** The same time at both ends rests nothing, so Save goes off until one changes. */
export const SameTimes: Story = {
  args: { schedule: { start: 9 * 60, end: 17 * 60 } },
  play: async ({ canvas }) => {
    await open(canvas);
    await pick(canvas, /^End time/, '9:00 am');
    await expect(canvas.queryByText('Pick two different times')).not.toBeNull();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

/** Cancel closes it without saving, and reopening starts from the saved hours again. */
export const Cancel: Story = {
  tags: ['test-only', '!autodocs'],
  args: { schedule: { start: 9 * 60, end: 17 * 60 } },
  play: async ({ args, canvas }) => {
    await open(canvas);
    await pick(canvas, /^End time/, '6:00 pm');
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Open' })).toHaveFocus();

    await open(canvas);
    await expect(canvas.queryByRole('button', { name: 'End time, 5:00 pm' })).not.toBeNull();
  },
};

/**
 * Modal with a popover inside: the first field takes focus, its list isn't clipped
 * by the modal, and Escape closes only the list. The next one closes the modal.
 */
export const ListInsideTheModal: Story = {
  args: { schedule: { start: 9 * 60, end: 17 * 60 } },
  play: async ({ args, canvas }) => {
    await open(canvas);
    const dialog = canvas.getByRole<HTMLDialogElement>('dialog');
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
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};

/** The same on the dark tokens, so the test checks their contrast at night too. */
export const ListInsideTheModalDark: Story = {
  ...ListInsideTheModal,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** A long hostname wraps in the line under the title. */
export const LongHostname: Story = {
  args: { hostname: 'a-very-long-subdomain.of-a-rather-wordy-website.example.com' },
  play: async ({ canvas }) => {
    await open(canvas);
    await expect(canvas.getByRole('dialog').scrollWidth).toBeLessThanOrEqual(
      canvas.getByRole('dialog').clientWidth,
    );
  },
};

/** The modal on the dark tokens, so the test checks their contrast at night too. */
export const Dark: Story = {
  ...Edit,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
