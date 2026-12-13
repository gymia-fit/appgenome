import { ACCOUNTS, categoryOf } from './catalog';
import type { Account, AccountId, CategoryId, Transaction, TxType } from './types';

/** Money in cents-safe form: sums of decimals are rounded back to two places. */
export const cents = (n: number): number => Math.round(n * 100) / 100;

export const signed = (tx: Transaction): number => (tx.type === 'income' ? tx.amount : -tx.amount);

export const inMonth = (txs: readonly Transaction[], month: string): Transaction[] => txs.filter((t) => t.date.startsWith(month));

export const totalOf = (txs: readonly Transaction[], type: TxType): number =>
  cents(txs.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0));

export const spentByCategory = (txs: readonly Transaction[]): Partial<Record<CategoryId, number>> => {
  const spent: Partial<Record<CategoryId, number>> = {};
  for (const t of txs) {
    if (t.type !== 'expense') continue;
    spent[t.category] = cents((spent[t.category] ?? 0) + t.amount);
  }
  return spent;
};

export const balanceOf = (account: Account, txs: readonly Transaction[]): number =>
  cents(account.opening + txs.filter((t) => t.account === account.id).reduce((sum, t) => sum + signed(t), 0));

export const totalBalance = (txs: readonly Transaction[]): number => cents(ACCOUNTS.reduce((sum, a) => sum + balanceOf(a, txs), 0));

/** Newest day first; within a day, the most recently entered first. */
export const newestFirst = (txs: readonly Transaction[]): Transaction[] =>
  [...txs].sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));

export const groupByDay = (txs: readonly Transaction[]): { date: string; items: Transaction[] }[] => {
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const t of newestFirst(txs)) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }
  return groups;
};

/** Plain-text search over note, category label, account name and amount. */
export const matchesQuery = (t: Transaction, query: string): boolean => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [t.note, categoryOf(t.category).label, accountName(t.account), String(t.amount), t.date].join(' ').toLowerCase();
  return haystack.includes(q);
};

const accountName = (id: AccountId): string => ACCOUNTS.find((a) => a.id === id)?.name ?? '';

/** An amount typed by a person ("12", "12.5", "12,50"): positive, at most two decimals, or null. */
export const parseAmount = (text: string): number | null => {
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? n : null;
};
