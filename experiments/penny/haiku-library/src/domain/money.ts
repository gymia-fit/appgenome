import { formatPrice } from 'appgenome';
import type { Currency, Transaction } from './types';

const LOCALE = 'en-US';

/** A money amount in the chosen currency, always with cents. */
export const money = (amount: number, currency: Currency): string => formatPrice(amount, { currency, locale: LOCALE, exact: true });

/** The amount with its sign: "+" for income, "-" for spending. */
export const signedMoney = (t: Transaction, currency: Currency): string => `${t.type === 'income' ? '+' : '-'}${money(t.amount, currency)}`;

/** Reads a typed amount; null when it is not a positive number with at most two decimals. */
export const parseAmount = (text: string): number | null => {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const value = Number(clean);
  return value > 0 ? value : null;
};

/** Rounds to cents so float noise never reaches the screen. */
export const cents = (value: number): number => Math.round(value * 100) / 100;
