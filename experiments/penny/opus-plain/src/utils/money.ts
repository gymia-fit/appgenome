import type { CurrencyCode } from '../types';

const LOCALES: Record<CurrencyCode, string> = { EUR: 'en-IE', USD: 'en-US', GBP: 'en-GB' };

const formatters = new Map<string, Intl.NumberFormat>();

const formatter = (currency: CurrencyCode, compact: boolean): Intl.NumberFormat => {
  const key = `${currency}-${compact}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALES[currency], {
      style: 'currency',
      currency,
      minimumFractionDigits: compact ? 0 : 2,
      maximumFractionDigits: compact ? 0 : 2,
    });
    formatters.set(key, f);
  }
  return f;
};

/** Formats an amount in cents. */
export const formatMoney = (
  cents: number,
  currency: CurrencyCode,
  opts: { signed?: boolean; compact?: boolean } = {},
): string => {
  const text = formatter(currency, opts.compact ?? false).format(Math.abs(cents) / 100);
  if (cents < 0) return `−${text}`;
  if (opts.signed && cents > 0) return `+${text}`;
  return text;
};

/** Parses user input like "12.50", "12,5" or "1 200" to cents. Null when invalid or not positive. */
export const parseAmountToCents = (input: string): number | null => {
  const cleaned = input.replace(/[\s ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const cents = Math.round(parseFloat(cleaned) * 100);
  return cents > 0 ? cents : null;
};

export const centsToInput = (cents: number): string => (cents / 100).toFixed(2);

export const CURRENCIES: { code: CurrencyCode; name: string; symbol: string }[] = [
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'USD', name: 'US dollar', symbol: '$' },
  { code: 'GBP', name: 'British pound', symbol: '£' },
];
