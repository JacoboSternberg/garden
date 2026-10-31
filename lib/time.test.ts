import { describe, expect, it } from 'vitest';
import { formatTime } from './time';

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
