import type { CurrencyCode } from './types';

const LOCALES: Record<CurrencyCode, string> = {
  EUR: 'en-IE',
  USD: 'en-US',
  GBP: 'en-GB',
};

export const CURRENCIES: { code: CurrencyCode; name: string; symbol: string }[] = [
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'USD', name: 'US dollar', symbol: '$' },
  { code: 'GBP', name: 'British pound', symbol: '£' },
];

const formatters = new Map<CurrencyCode, Intl.NumberFormat>();

function formatter(currency: CurrencyCode): Intl.NumberFormat {
  let f = formatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat(LOCALES[currency], {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(currency, f);
  }
  return f;
}

/** Formats cents as money. `signed` adds a leading + for positive values. */
export function formatMoney(cents: number, currency: CurrencyCode, signed = false): string {
  const abs = formatter(currency).format(Math.abs(cents) / 100);
  if (cents < 0) return `−${abs}`;
  if (signed && cents > 0) return `+${abs}`;
  return abs;
}

/** Spoken form for screen readers, e.g. "minus 12.50 euros". */
export function spokenMoney(cents: number, currency: CurrencyCode): string {
  const name = CURRENCIES.find((c) => c.code === currency)?.name ?? currency;
  const value = (Math.abs(cents) / 100).toFixed(2);
  return `${cents < 0 ? 'minus ' : ''}${value} ${name}`;
}

/** Parses user input like "12", "12.5", "1,234.56" or "12,50" into cents. */
export function parseAmount(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, '');
  if (!trimmed) return null;
  let normal = trimmed;
  // "12,50" with a comma as the only separator is a decimal comma.
  if (/^\d+,\d{1,2}$/.test(normal)) normal = normal.replace(',', '.');
  else normal = normal.replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(normal)) return null;
  const cents = Math.round(parseFloat(normal) * 100);
  return cents > 0 ? cents : null;
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

// Dates ------------------------------------------------------------------

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    return null;
  }
  return d;
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso) ?? new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function currentMonthKey(): string {
  return monthKey(todayISO());
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "Today", "Yesterday" or e.g. "Tuesday 9 December". */
export function dayHeading(iso: string): string {
  const today = todayISO();
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  return longDate(iso, false);
}

export function longDate(iso: string, withYear = true): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  const base = `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return withYear ? `${base} ${d.getFullYear()}` : base;
}

export function shortDate(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}
