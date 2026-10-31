import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatTime, formatTimeRange, isWithinTimeRange, nextTimeRangeEdge } from './time';

/** Epoch milliseconds for a time on the local clock. */
function at(hours: number, minutes = 0, day = 30): number {
  return new Date(2026, 9, day, hours, minutes).getTime();
}

const nineToFive = { start: 9 * 60, end: 17 * 60 };
const overnight = { start: 21 * 60, end: 7 * 60 };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('formatTime', () => {
  it('reads morning and afternoon times', () => {
    expect(formatTime(9 * 60)).toBe('9:00 am');
    expect(formatTime(17 * 60 + 30)).toBe('5:30 pm');
  });

  it('reads midnight and noon as 12', () => {
    expect(formatTime(0)).toBe('12:00 am');
    expect(formatTime(12 * 60)).toBe('12:00 pm');
  });

  it('pads the minutes', () => {
    expect(formatTime(23 * 60 + 5)).toBe('11:05 pm');
  });
});

describe('formatTimeRange', () => {
  it('reads both ends, even through midnight', () => {
    expect(formatTimeRange(nineToFive)).toBe('9:00 am – 5:00 pm');
    expect(formatTimeRange(overnight)).toBe('9:00 pm – 7:00 am');
  });
});

describe('isWithinTimeRange', () => {
  it('includes the start and stops at the end', () => {
    expect(isWithinTimeRange(nineToFive, at(8, 59))).toBe(false);
    expect(isWithinTimeRange(nineToFive, at(9))).toBe(true);
    expect(isWithinTimeRange(nineToFive, at(16, 59))).toBe(true);
    expect(isWithinTimeRange(nineToFive, at(17))).toBe(false);
  });

  it('runs through midnight when the end is before the start', () => {
    expect(isWithinTimeRange(overnight, at(20, 59))).toBe(false);
    expect(isWithinTimeRange(overnight, at(21))).toBe(true);
    expect(isWithinTimeRange(overnight, at(0))).toBe(true);
    expect(isWithinTimeRange(overnight, at(6, 59))).toBe(true);
    expect(isWithinTimeRange(overnight, at(7))).toBe(false);
  });

  it('covers nothing when both ends are the same time', () => {
    const same = { start: 9 * 60, end: 9 * 60 };
    expect(isWithinTimeRange(same, at(9))).toBe(false);
    expect(isWithinTimeRange(same, at(12))).toBe(false);
  });

  it('reads the clock of the time zone the user is in', () => {
    // 14:00 UTC: 10:00 am in New York, 11:00 pm in Tokyo.
    const instant = Date.UTC(2026, 6, 15, 14);
    vi.stubEnv('TZ', 'America/New_York');
    expect(isWithinTimeRange(nineToFive, instant)).toBe(true);
    vi.stubEnv('TZ', 'Asia/Tokyo');
    expect(isWithinTimeRange(nineToFive, instant)).toBe(false);
  });
});

describe('nextTimeRangeEdge', () => {
  it('finds the next start or end today', () => {
    expect(nextTimeRangeEdge(nineToFive, at(8))).toBe(at(9));
    expect(nextTimeRangeEdge(nineToFive, at(12))).toBe(at(17));
  });

  it('moves on to tomorrow after the last edge today', () => {
    expect(nextTimeRangeEdge(nineToFive, at(18))).toBe(at(9, 0, 31));
  });

  it('looks strictly after now, so an edge reached is not found again', () => {
    expect(nextTimeRangeEdge(nineToFive, at(9))).toBe(at(17));
    expect(nextTimeRangeEdge(nineToFive, at(17))).toBe(at(9, 0, 31));
  });

  it('handles a range through midnight', () => {
    expect(nextTimeRangeEdge(overnight, at(22))).toBe(at(7, 0, 31));
    expect(nextTimeRangeEdge(overnight, at(3))).toBe(at(7));
    expect(nextTimeRangeEdge(overnight, at(12))).toBe(at(21));
  });

  it('has no edge when both ends are the same time', () => {
    expect(nextTimeRangeEdge({ start: 9 * 60, end: 9 * 60 }, at(8))).toBeNull();
  });

  it('stays on the clock across a daylight saving change', () => {
    vi.stubEnv('TZ', 'America/New_York');
    // Clocks went back on Nov 1, 2026, so that day has 25 hours.
    const edge = nextTimeRangeEdge(nineToFive, new Date(2026, 9, 31, 18).getTime());
    expect(edge).toBe(new Date(2026, 10, 1, 9).getTime());
    expect(new Date(edge ?? 0).getHours()).toBe(9);
  });

  it('lands just after a time the clocks skip', () => {
    vi.stubEnv('TZ', 'America/New_York');
    // Clocks jump from 2:00 to 3:00 am on Mar 8, 2026, so 2:30 am doesn't exist.
    const edge = nextTimeRangeEdge(
      { start: 2 * 60 + 30, end: 5 * 60 },
      new Date(2026, 2, 8, 1).getTime(),
    );
    expect(new Date(edge ?? 0).getHours()).toBe(3);
  });
});
