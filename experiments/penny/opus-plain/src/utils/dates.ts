const pad = (n: number): string => String(n).padStart(2, '0');

export const toIsoDate = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = (): string => toIsoDate(new Date());

export const addDays = (iso: string, days: number): string => {
  const d = parseIsoDate(iso) ?? new Date();
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
};

/** Parses YYYY-MM-DD as a local date. Returns null when invalid. */
export const parseIsoDate = (iso: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
};

export const monthKey = (iso: string): string => iso.slice(0, 7);

export const currentMonthKey = (): string => monthKey(todayIso());

export const formatMonth = (key: string): string => {
  const d = parseIsoDate(`${key}-01`);
  return d ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : key;
};

/** "Today", "Yesterday" or e.g. "Mon 8 December". */
export const formatDayHeading = (iso: string): string => {
  const today = todayIso();
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' });
};

export const formatShortDate = (iso: string): string => {
  const d = parseIsoDate(iso);
  return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : iso;
};
