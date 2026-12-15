/** Calendar days as 'YYYY-MM-DD' keys, counted in UTC so no daylight saving shift creeps in. */

const DAY_MS = 86_400_000;

const pad = (n: number): string => String(n).padStart(2, '0');

/** Today's key in the device's own time zone. */
export const dayKey = (d: Date = new Date()): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const utcOf = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

export const addDays = (key: string, n: number): string => new Date(utcOf(key) + n * DAY_MS).toISOString().slice(0, 10);

/** Days from `from` to `to` (negative when `to` is earlier). */
export const daysBetween = (from: string, to: string): number => Math.round((utcOf(to) - utcOf(from)) / DAY_MS);

export const formatDay = (key: string, options: Intl.DateTimeFormatOptions): string =>
  new Date(utcOf(key)).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });

/** "Today", "Tomorrow", or the weekday and date. */
export const dayTitle = (key: string, today: string): string => {
  const n = daysBetween(today, key);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return formatDay(key, { weekday: 'long', day: 'numeric', month: 'short' });
};

export const shortDate = (key: string): string => formatDay(key, { day: 'numeric', month: 'short' });

/** How far away a due day is, in words. */
export const dueWords = (due: string, today: string): string => {
  const n = daysBetween(today, due);
  if (n < 0) return n === -1 ? 'Overdue by 1 day' : `Overdue by ${-n} days`;
  if (n === 0) return 'Due today';
  if (n === 1) return 'Due tomorrow';
  return `Due in ${n} days`;
};

/** A short due label for lists: "Today", "Tomorrow", "In 5 days", "2 days late". */
export const shortDue = (due: string, today: string): string => {
  const n = daysBetween(today, due);
  if (n < 0) return `${-n} ${-n === 1 ? 'day' : 'days'} late`;
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return `In ${n} days`;
};
