const pad = (n: number): string => String(n).padStart(2, '0');

/** YYYY-MM for a date, in local time. */
export const monthKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** YYYY-MM-DD for a date, in local time. */
export const dayKey = (d: Date): string => `${monthKey(d)}-${pad(d.getDate())}`;

/** A real calendar day written as YYYY-MM-DD (rejects 2026-02-30). */
export const isDayKey = (text: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number) as [number, number, number];
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
};

/** The Date at local midnight of a YYYY-MM-DD key. */
export const dateOfKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};

export const yesterdayOf = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);

const dayFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

/** "Today", "Yesterday", or "Mon, Dec 8" for a day key, relative to now. */
export const dayLabel = (key: string, now: Date): string => {
  if (key === dayKey(now)) return 'Today';
  if (key === dayKey(yesterdayOf(now))) return 'Yesterday';
  return dayFormat.format(dateOfKey(key));
};

export const monthLabel = (d: Date): string => monthFormat.format(d);
