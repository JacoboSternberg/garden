/** Minutes in a day. A time of day is stored as the minutes after midnight, 0 to 1439. */
export const MINUTES_PER_DAY = 1440;

/** Reads a time of day the way Garden shows it, e.g. 570 as "9:30 am" and 0 as "12:00 am". */
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const period = hours < 12 ? 'am' : 'pm';
  const clockMinutes = String(minutes % 60).padStart(2, '0');
  return `${String(hours % 12 || 12)}:${clockMinutes} ${period}`;
}
