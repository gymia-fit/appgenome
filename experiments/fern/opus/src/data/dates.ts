import type { ISODate } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(date: Date): ISODate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO(): ISODate {
  return toISO(new Date());
}

function toUTC(iso: ISODate): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUTC(ms: number): ISODate {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

const DAY = 86_400_000;

export function addDays(iso: ISODate, days: number): ISODate {
  return fromUTC(toUTC(iso) + days * DAY);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b) - toUTC(a)) / DAY);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parts(iso: ISODate) {
  const d = new Date(toUTC(iso));
  return { wd: d.getUTCDay(), m: d.getUTCMonth(), d: d.getUTCDate() };
}

/** "Mon, Dec 15" */
export function formatShort(iso: ISODate): string {
  const p = parts(iso);
  return `${WEEKDAYS[p.wd].slice(0, 3)}, ${MONTHS[p.m]} ${p.d}`;
}

/** "Dec 15" */
export function formatMonthDay(iso: ISODate): string {
  const p = parts(iso);
  return `${MONTHS[p.m]} ${p.d}`;
}

/** "Monday, December 15" */
export function formatLong(iso: ISODate): string {
  const p = parts(iso);
  return `${WEEKDAYS[p.wd]}, ${MONTHS_LONG[p.m]} ${p.d}`;
}

export function weekdayName(iso: ISODate): string {
  return WEEKDAYS[parts(iso).wd];
}

export function weekdayShort(iso: ISODate): string {
  return WEEKDAYS[parts(iso).wd].slice(0, 3);
}

export function dayOfMonth(iso: ISODate): number {
  return parts(iso).d;
}

/** "Today", "Tomorrow", "Yesterday", "In 3 days", "4 days ago" */
export function relativeDay(iso: ISODate, today: ISODate): string {
  const diff = daysBetween(today, iso);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1) return diff < 7 ? `In ${diff} days` : formatShort(iso);
  return -diff < 7 ? `${-diff} days ago` : formatShort(iso);
}

/** Minutes after midnight to "8:00 AM". */
export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}
