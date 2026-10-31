import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ToggleEvent } from 'react';
import { Icon } from '@/components/base/Icon';
import { Stack } from '@/components/base/Stack';
import { Text } from '@/components/base/Text';
import { MINUTES_PER_DAY, formatTime } from '@/lib/time';
// After Text, whose color the caution line overrides.
import '@/components/base/Field/Field.css';
import './TimeRangeInput.css';

/** The list offers every 30 minutes, midnight to 11:30 pm. */
const STEP = 30;
const LAST_SLOT = MINUTES_PER_DAY - STEP;
const SLOTS = Array.from({ length: MINUTES_PER_DAY / STEP }, (_, index) => index * STEP);

/** PageUp and PageDown move by two hours. */
const PAGE = 4 * STEP;

const FIELDS = {
  // An empty field shows this time as its placeholder, and its list opens on it.
  start: { label: 'Start time', placeholder: 9 * 60 },
  end: { label: 'End time', placeholder: 17 * 60 },
} as const;

interface TimeFieldProps {
  field: keyof typeof FIELDS;
  value: number | null;
  invalid: boolean;
  /** The id of the line below the fields, which describes both. */
  describedBy: string;
  onPick: (minutes: number) => void;
}

/**
 * One time: a field that opens a list of times. The list is an auto popover,
 * so it sits in the top layer (a dialog or scrolling parent can't clip it),
 * opening it closes the other field's, and a click outside closes it. Focus
 * moves to the list, which points at its active option with
 * aria-activedescendant, as the arrow keys move it.
 */
function TimeField({ field, value, invalid, describedBy, onPick }: TimeFieldProps) {
  const { label, placeholder } = FIELDS[field];
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(placeholder);
  const optionId = (minutes: number) => `${listId}-${String(minutes)}`;

  function handleBeforeToggle(event: ToggleEvent<HTMLUListElement>) {
    if (event.newState === 'open') {
      // Below the field and as wide as it, var(--space-1) under it. Kept out
      // of sight until handleToggle has measured it and checked it fits.
      if (trigger.current !== null) {
        const rect = trigger.current.getBoundingClientRect();
        const popover = event.currentTarget;
        popover.style.top = `calc(${String(rect.bottom)}px + var(--space-1))`;
        popover.style.left = `${String(rect.left)}px`;
        popover.style.width = `${String(rect.width)}px`;
        popover.style.visibility = 'hidden';
      }
      // A time the list doesn't offer, e.g. 9:15, opens on the placeholder.
      setActive(value !== null && value % STEP === 0 ? value : placeholder);
      setOpen(true);
    } else {
      // Focus goes back to the field, unless it has already moved on.
      if (event.currentTarget.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    }
  }

  // Once the list shows it can be measured: when it would run past the bottom
  // of the window, it opens above the field instead, the same gap away, if
  // there is room there. Then it takes focus, with its active option centered;
  // on beforetoggle it was still hidden, and a hidden element can't take focus.
  function handleToggle(event: ToggleEvent<HTMLUListElement>) {
    if (event.newState !== 'open') return;
    const popover = event.currentTarget;
    if (trigger.current !== null) {
      const fieldBox = trigger.current.getBoundingClientRect();
      const box = popover.getBoundingClientRect();
      const gap = box.top - fieldBox.bottom;
      const above = fieldBox.top - gap - box.height;
      if (box.bottom > document.documentElement.clientHeight && above >= 0) {
        popover.style.top = `${String(above)}px`;
      }
    }
    popover.style.visibility = '';
    popover.focus({ preventScroll: true });
    const option = document.getElementById(optionId(active));
    if (option !== null) {
      const optionTop =
        option.getBoundingClientRect().top -
        popover.getBoundingClientRect().top -
        popover.clientTop;
      popover.scrollTop += optionTop - (popover.clientHeight - option.offsetHeight) / 2;
    }
  }

  function close() {
    trigger.current?.focus();
    if (list.current?.matches(':popover-open')) list.current.hidePopover();
  }

  function pick(minutes: number) {
    onPick(minutes);
    close();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // Enter and Space already open the list: they click the popover's button.
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) list.current?.showPopover();
    }
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const move = (minutes: number) => {
      event.preventDefault();
      const next = Math.max(0, Math.min(LAST_SLOT, minutes));
      setActive(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
    };
    switch (event.key) {
      case 'ArrowDown':
        move(active + STEP);
        break;
      case 'ArrowUp':
        move(active - STEP);
        break;
      case 'PageDown':
        move(active + PAGE);
        break;
      case 'PageUp':
        move(active - PAGE);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(LAST_SLOT);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        pick(active);
        break;
      case 'Escape':
        // Only the list closes, not a dialog around it.
        event.preventDefault();
        event.stopPropagation();
        close();
        break;
      case 'Tab':
        // Back to the field first, so Tab moves on from there.
        close();
        break;
    }
  }

  return (
    <div className="time-range-input__field">
      <Icon name="clock" className="time-range-input__clock" />
      <button
        ref={trigger}
        type="button"
        className="field-control time-range-input__trigger"
        aria-label={`${label}, ${value === null ? `not set, e.g. ${formatTime(placeholder)}` : formatTime(value)}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid ? true : undefined}
        popoverTarget={listId}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={['time-range-input__value', value === null && 'time-range-input__value--empty']
            .filter(Boolean)
            .join(' ')}
        >
          {formatTime(value ?? placeholder)}
        </span>
      </button>
      <Icon name="chevron-down" className="time-range-input__chevron" />
      <ul
        ref={list}
        id={listId}
        popover="auto"
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a styled native list is the listbox, and the popover needs one element.
        role="listbox"
        tabIndex={0}
        aria-label={label}
        aria-activedescendant={open ? optionId(active) : undefined}
        className="time-range-input__list"
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        onKeyDown={handleListKeyDown}
      >
        {SLOTS.map((minutes) => (
          // biome-ignore lint/a11y/useFocusableInteractive: focus stays on the list, which points here with aria-activedescendant.
          // biome-ignore lint/a11y/useKeyWithClickEvents: the list handles the keys for its options.
          <li
            key={minutes}
            id={optionId(minutes)}
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: an option of the listbox above.
            role="option"
            aria-selected={minutes === value}
            className={[
              'time-range-input__option',
              minutes === active && 'time-range-input__option--active',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => {
              pick(minutes);
            }}
            onMouseMove={() => {
              setActive(minutes);
            }}
          >
            <span>{formatTime(minutes)}</span>
            {minutes === value && <Icon name="check" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The line under a complete range, e.g. "Rests 8 hours a day." */
function describeRange(start: number, end: number): string {
  const minutes = (end - start + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(minutes / 60);
  const parts = [
    hours > 0 && `${String(hours)} ${hours === 1 ? 'hour' : 'hours'}`,
    minutes % 60 > 0 && `${String(minutes % 60)} min`,
  ].filter(Boolean);
  return `Rests ${parts.join(' ')} a day${end < start ? ', overnight' : ''}.`;
}

export interface TimeRangeInputProps {
  /** Names the pair, always visible above it, e.g. "Rest between". */
  label: string;
  /** The range's start, in minutes after midnight. `null` until one is picked. */
  start: number | null;
  /** The range's end, in minutes after midnight. Before `start`, it runs overnight. */
  end: number | null;
  /** Called with the whole range when either time is picked. */
  onChange: (start: number | null, end: number | null) => void;
  /**
   * Replaces the line below the fields, which otherwise says how long the range
   * rests. A disabled range needs it, to say how to turn it on.
   */
  hint?: string;
  /** Disables both fields, through the fieldset. */
  disabled?: boolean;
  /** Goes on the fieldset. */
  className?: string;
}

/**
 * A daily range of hours: two fields with "to" between them, each opening a
 * list of times. It picks rather than types, so a time can't be misread. A
 * range that starts and ends at the same time gets a gentle caution, in place
 * of the line below the fields; the holder shouldn't save it.
 */
export function TimeRangeInput({
  label,
  start,
  end,
  onChange,
  hint,
  disabled = false,
  className,
}: TimeRangeInputProps) {
  const footerId = useId();
  const same = !disabled && start !== null && start === end;
  const description =
    hint ??
    (start === null || end === null || start === end
      ? 'Every day, in your local time'
      : describeRange(start, end));
  const classes = ['field', 'time-range-input', disabled && 'field--disabled', className]
    .filter(Boolean)
    .join(' ');

  return (
    <Stack as="fieldset" gap="$1_5" disabled={disabled} className={classes}>
      <Text variant="label" as="legend" className="field__label time-range-input__legend">
        {label}
      </Text>
      <Stack direction="horizontal" align="center" gap="$2">
        <TimeField
          field="start"
          value={start}
          invalid={same}
          describedBy={footerId}
          onPick={(minutes) => {
            onChange(minutes, end);
          }}
        />
        <Text variant="body-sm" as="span" className="time-range-input__to">
          to
        </Text>
        <TimeField
          field="end"
          value={end}
          invalid={same}
          describedBy={footerId}
          onPick={(minutes) => {
            onChange(start, minutes);
          }}
        />
      </Stack>
      <Text variant="caption" id={footerId} className={same ? 'field__caution' : undefined}>
        {same ? 'Pick two different times' : description}
      </Text>
    </Stack>
  );
}
