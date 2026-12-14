import type { Transaction } from '../types';
import { monthKey } from './dates';

export const inMonth = (list: Transaction[], key: string): Transaction[] => list.filter((t) => monthKey(t.date) === key);

export const totals = (list: Transaction[]): { income: number; expense: number } =>
  list.reduce(
    (acc, t) => {
      if (t.type === 'income') acc.income += t.amount;
      else acc.expense += t.amount;
      return acc;
    },
    { income: 0, expense: 0 },
  );

/** Expense totals per category id, in cents. */
export const spendingByCategory = (list: Transaction[]): Record<string, number> => {
  const map: Record<string, number> = {};
  for (const t of list) if (t.type === 'expense') map[t.categoryId] = (map[t.categoryId] ?? 0) + t.amount;
  return map;
};
