const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

const pad = (n: number): string => String(n).padStart(2, '0');

/** A date as YYYY-MM-DD, in the device's local calendar. */
export const isoOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = (): string => isoOf(new Date());

/** The YYYY-MM part of a date: the month a transaction belongs to. */
export const monthOf = (iso: string): string => iso.slice(0, 7);

/** A real calendar date for a YYYY-MM-DD string, or null (so 2026-02-31 is refused). */
export const parseIso = (iso: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  return date.getDate() === Number(d) && date.getMonth() === Number(m) - 1 ? date : null;
};

/** "Sat 12 Dec": the heading over a day's transactions. */
export const dayLabel = (iso: string): string => {
  const d = parseIso(iso);
  return d ? `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]?.slice(0, 3)}` : iso;
};

/** "December 2026" for a YYYY-MM-DD date. */
export const monthTitle = (iso: string): string => {
  const d = parseIso(iso);
  return d ? `${MONTHS[d.getMonth()]} ${d.getFullYear()}` : iso;
};
