import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Stack } from '@/components/base/Stack';
import { TimeRangeInput } from './TimeRangeInput';
import type { TimeRangeInputProps } from './TimeRangeInput';

const nine = 9 * 60;
const five = 17 * 60;

/** Holds the range, as the page around it will. */
function Controlled({ onChange, ...props }: TimeRangeInputProps) {
  const [range, setRange] = useState({ start: props.start, end: props.end });
  return (
    <TimeRangeInput
      {...props}
      {...range}
      onChange={(start, end) => {
        setRange({ start, end });
        onChange(start, end);
      }}
    />
  );
}

const meta = {
  component: TimeRangeInput,
  args: { label: 'Rest between', start: null, end: null, onChange: fn() },
  render: (args) => <Controlled {...args} />,
  // The width of the fields on the design's board.
  parameters: { canvas: { maxWidth: '19.125rem' } },
} satisfies Meta<typeof TimeRangeInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The list, once it has opened and taken focus. Popovers aren't in the story's canvas. */
async function openedList(field: HTMLElement) {
  const listId = field.getAttribute('popovertarget') ?? '';
  const list = document.getElementById(listId);
  if (list === null) throw new Error(`No list with the id ${listId}`);
  await waitFor(() => expect(list).toHaveFocus());
  return list;
}

function activeOption(list: HTMLElement) {
  return document.getElementById(list.getAttribute('aria-activedescendant') ?? '');
}

/**
 * Nothing picked yet: each field shows its placeholder time. Picking a time
 * reports the whole range, returns focus to the field and updates the line
 * below.
 */
export const Empty: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Rest between' })).toBeVisible();
    const start = canvas.getByRole('button', { name: 'Start time, not set, e.g. 9:00 am' });
    const end = canvas.getByRole('button', { name: 'End time, not set, e.g. 5:00 pm' });
    await expect(start).toHaveAccessibleDescription('Every day, in your local time');
    await expect(start.offsetHeight).toBe(44);
    await expect(start.offsetWidth).toBe(end.offsetWidth);
    await expect(start).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(start);
    const list = await openedList(start);
    await expect(start).toHaveAttribute('aria-expanded', 'true');
    // The list opens on the placeholder, with nothing chosen yet.
    await expect(activeOption(list)).toHaveTextContent('9:00 am');
    await expect(within(list).queryByRole('option', { selected: true })).toBeNull();

    await userEvent.click(within(list).getByRole('option', { name: '10:30 am' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(10 * 60 + 30, null);
    await expect(list).not.toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Start time, 10:30 am' })).toHaveFocus();
  },
};

/** A complete range says how long it rests. */
export const Filled: Story = {
  args: { start: nine, end: five },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await expect(start).toHaveAccessibleDescription('Rests 8 hours a day.');
    await expect(start).not.toHaveAttribute('aria-invalid');
  },
};

/** An end before the start runs through midnight, and the line says so. */
export const Overnight: Story = {
  args: { start: 21 * 60, end: 7 * 60 + 30 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'End time, 7:30 am' }),
    ).toHaveAccessibleDescription('Rests 10 hours 30 min a day, overnight.');
  },
};

/** The same time at both ends rests nothing: both fields take the caution until one changes. */
export const SameTimes: Story = {
  args: { start: nine, end: nine },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    const end = canvas.getByRole('button', { name: 'End time, 9:00 am' });
    await expect(start).toHaveAttribute('aria-invalid', 'true');
    await expect(end).toHaveAttribute('aria-invalid', 'true');
    await expect(end).toHaveAccessibleDescription('Pick two different times');
    await expect(canvas.getByText('Pick two different times')).toHaveStyle({ fontWeight: '500' });

    await userEvent.click(end);
    const list = await openedList(end);
    await userEvent.click(within(list).getByRole('option', { name: '9:30 am' }));
    await expect(end).not.toHaveAttribute('aria-invalid');
    await expect(end).toHaveAccessibleDescription('Rests 30 min a day.');
  },
};

/** The fieldset disables both fields, and the hint says how to turn them on. */
export const Disabled: Story = {
  args: { start: nine, end: five, disabled: true, hint: 'Turn on schedules to set hours' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Rest between' })).toBeDisabled();
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await expect(start).toBeDisabled();
    await expect(start).toHaveAccessibleDescription('Turn on schedules to set hours');
    await userEvent.click(start, { pointerEventsCheck: 0 });
    await expect(start).toHaveAttribute('aria-expanded', 'false');
  },
};

/** The arrow keys, PageUp, PageDown, Home and End move the highlight; Enter picks. */
export const Keyboard: Story = {
  tags: ['test-only', '!autodocs'],
  args: { start: nine, end: five },
  play: async ({ args, canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await userEvent.tab();
    await expect(start).toHaveFocus();
    await expect(start).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' });

    await userEvent.keyboard('{ArrowDown}');
    const list = await openedList(start);
    await expect(activeOption(list)).toHaveTextContent('9:00 am');
    await expect(within(list).getByRole('option', { selected: true })).toHaveTextContent('9:00 am');

    await userEvent.keyboard('{ArrowDown}');
    await expect(activeOption(list)).toHaveTextContent('9:30 am');
    await expect(activeOption(list)).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' });
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await expect(activeOption(list)).toHaveTextContent('8:30 am');
    await userEvent.keyboard('{PageDown}');
    await expect(activeOption(list)).toHaveTextContent('10:30 am');
    await userEvent.keyboard('{PageUp}');
    await expect(activeOption(list)).toHaveTextContent('8:30 am');
    await userEvent.keyboard('{End}');
    await expect(activeOption(list)).toHaveTextContent('11:30 pm');
    // The active option scrolls into view, and the ends don't wrap.
    await expect(list.scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard('{ArrowDown}');
    await expect(activeOption(list)).toHaveTextContent('11:30 pm');
    await userEvent.keyboard('{Home}');
    await expect(activeOption(list)).toHaveTextContent('12:00 am');
    await expect(list.scrollTop).toBe(0);

    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith(30, five);
    await expect(list).not.toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Start time, 12:30 am' })).toHaveFocus();
  },
};

/** Escape closes the list and nothing else, without changing the time. */
export const Escape: Story = {
  tags: ['test-only', '!autodocs'],
  args: { start: nine, end: five },
  play: async ({ args, canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await userEvent.click(start);
    const list = await openedList(start);
    await userEvent.keyboard('{ArrowDown}{Escape}');
    await expect(list).not.toBeVisible();
    await expect(start).toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Tab closes the list and moves on to the next field. */
export const TabOut: Story = {
  tags: ['test-only', '!autodocs'],
  args: { start: nine, end: five },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await userEvent.click(start);
    const list = await openedList(start);
    await userEvent.tab();
    await expect(list).not.toBeVisible();
    await expect(canvas.getByRole('button', { name: 'End time, 5:00 pm' })).toHaveFocus();
  },
};

/** Opening one field's list closes the other's. */
export const OneListAtATime: Story = {
  tags: ['test-only', '!autodocs'],
  args: { start: nine, end: five },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    const end = canvas.getByRole('button', { name: 'End time, 5:00 pm' });
    await userEvent.click(start);
    const startList = await openedList(start);
    await userEvent.click(end);
    const endList = await openedList(end);
    await expect(startList).not.toBeVisible();
    await expect(activeOption(endList)).toHaveTextContent('5:00 pm');
    await expect(start).toHaveAttribute('aria-expanded', 'false');
  },
};

/** A time the list doesn't offer still reads in its field; the list opens on the placeholder. */
export const OffTheList: Story = {
  tags: ['test-only', '!autodocs'],
  args: { start: 9 * 60 + 15, end: five },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:15 am' });
    await userEvent.click(start);
    const list = await openedList(start);
    await expect(activeOption(list)).toHaveTextContent('9:00 am');
    await expect(within(list).queryByRole('option', { selected: true })).toBeNull();
  },
};

/** The list sits on the field's width, 4px below, its chosen time checked and centered. */
export const Open: Story = {
  args: { start: nine, end: five },
  parameters: { canvas: { maxWidth: '19.125rem', padding: '1rem 1rem 15rem' } },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await userEvent.click(start);
    const list = await openedList(start);
    const fieldBox = start.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    await expect(listBox.left).toBe(fieldBox.left);
    await expect(listBox.width).toBe(fieldBox.width);
    await expect(listBox.top - fieldBox.bottom).toBe(4);
    await expect(listBox.height).toBe(200);
    await expect(getComputedStyle(list).fontFamily).toBe(getComputedStyle(start).fontFamily);
    await expect(within(list).getByRole('option', { selected: true })).toBeVisible();
    const chosen = activeOption(list)?.getBoundingClientRect();
    await expect(Math.abs((chosen?.top ?? 0) + 20 - (listBox.top + 100))).toBeLessThan(1);
  },
};

/** The open list on the dark tokens, so the test checks its contrast at night too. */
export const OpenDark: Story = {
  ...Open,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};

/** Without room below the field, the list opens above it, the same 4px away. */
export const OpenAtBottom: Story = {
  args: { start: nine, end: five },
  tags: ['!autodocs'],
  render: (args) => (
    <div style={{ marginTop: 'calc(100vh - 14rem)' }}>
      <Controlled {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 9:00 am' });
    await userEvent.click(start);
    const list = await openedList(start);
    await expect(start.getBoundingClientRect().top - list.getBoundingClientRect().bottom).toBe(4);
  },
};

/** The longest times fit their fields at the design's width, and a long label wraps. */
export const LongContent: Story = {
  args: {
    label: 'Rest between these hours every day, whichever days this garden happens to be awake',
    start: 11 * 60 + 30,
    end: 23 * 60 + 30,
  },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 11:30 am' });
    await expect(start.offsetHeight).toBe(44);
    await expect(start.firstElementChild?.scrollWidth).toBe(start.firstElementChild?.clientWidth);
  },
};

/** In a column too narrow for them, times end in an ellipsis rather than break onto two lines. */
export const Narrow: Story = {
  args: { start: 11 * 60 + 30, end: 23 * 60 + 30 },
  parameters: { canvas: { maxWidth: '14rem' } },
  play: async ({ canvas }) => {
    const start = canvas.getByRole('button', { name: 'Start time, 11:30 am' });
    await expect(start.offsetHeight).toBe(44);
    await expect(getComputedStyle(start).whiteSpace).toBe('nowrap');
  },
};

const states = [
  { name: 'Empty', props: {} },
  { name: 'Filled', props: { start: nine, end: five } },
  { name: 'Same times', props: { start: nine, end: nine } },
  {
    name: 'Disabled',
    props: { start: nine, end: five, disabled: true, hint: 'Turn on schedules to set hours' },
  },
  {
    name: 'Disabled empty',
    props: { disabled: true, hint: 'Turn on schedules to set hours' },
  },
] as const satisfies readonly { name: string; props: Partial<TimeRangeInputProps> }[];

/** Empty, filled, same times and both disabled. Hover and focus them to see those states. */
export const States: Story = {
  render: (args) => (
    <Stack gap="$6">
      {states.map(({ name, props }) => (
        <Controlled key={name} {...args} label={name} {...props} />
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const { name, props } of states) {
      await expect(canvas.getByRole('group', { name })).toHaveProperty(
        'disabled',
        'disabled' in props,
      );
    }
  },
};

/** The same states on the dark tokens, so the test checks their contrast at night too. */
export const StatesDark: Story = {
  ...States,
  tags: ['!autodocs'],
  globals: { theme: 'dark' },
};
