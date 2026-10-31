/** Minutes in a day. A time of day is stored as the minutes after midnight, 0 to 1439. */
export const MINUTES_PER_DAY = 1440;

/** Reads a time of day the way Garden shows it, e.g. 570 as "9:30 am" and 0 as "12:00 am". */
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const period = hours < 12 ? 'am' : 'pm';
  const clockMinutes = String(minutes % 60).padStart(2, '0');
  return `${String(hours % 12 || 12)}:${clockMinutes} ${period}`;
}

/**
 * A daily range of hours in the user's local time, each end in minutes after
 * midnight. It includes `start` and stops at `end`, so 9:00 am to 5:00 pm is
 * over at 5:00 pm exactly. An `end` before `start` runs through midnight, and
 * the same time at both ends covers nothing.
 */
export interface TimeRange {
  start: number;
  end: number;
}

/** Reads a range the way Garden shows it, e.g. "9:00 am – 5:00 pm". */
export function formatTimeRange({ start, end }: TimeRange): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

/** True when the local time at `now` (epoch milliseconds) is inside the range. */
export function isWithinTimeRange({ start, end }: TimeRange, now: number): boolean {
  const date = new Date(now);
  const minutes = date.getHours() * 60 + date.getMinutes();
  return start <= end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

/**
 * When the range next starts or ends after `now`, in epoch milliseconds, or
 * null if it never does (the same time at both ends). Built from the calendar
 * date rather than by adding hours, so it stays on the clock's time across a
 * daylight saving change. A time the clocks skip lands just after the skip, and
 * a time they repeat counts its first pass.
 */
export function nextTimeRangeEdge({ start, end }: TimeRange, now: number): number | null {
  if (start === end) return null;
  const date = new Date(now);
  const edges = [0, 1].flatMap((days) =>
    [start, end].map((minutes) =>
      new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 0, minutes).getTime(),
    ),
  );
  return Math.min(...edges.filter((edge) => edge > now));
}
