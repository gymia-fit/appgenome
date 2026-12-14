import { cents } from './money';
import { monthKey } from './dates';
import type { Account, Budgets, Transaction } from './types';
import { CATEGORIES } from './categories';

const signed = (t: Transaction): number => (t.type === 'income' ? t.amount : -t.amount);

export const accountBalance = (account: Account, transactions: readonly Transaction[]): number =>
  cents(account.opening + transactions.filter((t) => t.accountId === account.id).reduce((sum, t) => sum + signed(t), 0));

export const totalBalance = (accounts: readonly Account[], transactions: readonly Transaction[]): number =>
  cents(accounts.reduce((sum, a) => sum + accountBalance(a, transactions), 0));

export const inMonth = (transactions: readonly Transaction[], now: Date): Transaction[] => {
  const prefix = monthKey(now);
  return transactions.filter((t) => t.date.startsWith(prefix));
};

export const monthTotals = (transactions: readonly Transaction[]): { income: number; spending: number } => {
  let income = 0;
  let spending = 0;
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount;
    else spending += t.amount;
  }
  return { income: cents(income), spending: cents(spending) };
};

/** Spending per expense category, largest first. */
export const spendingByCategory = (transactions: readonly Transaction[]): Array<{ categoryId: string; spent: number }> => {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === 'expense') totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
  }
  return [...totals.entries()].map(([categoryId, spent]) => ({ categoryId, spent: cents(spent) })).sort((a, b) => b.spent - a.spent);
};

export type BudgetRow = { categoryId: string; name: string; limit: number; spent: number; left: number; ratio: number; over: boolean };

/** One row per budgeted category, in category order. */
export const budgetRows = (budgets: Budgets, transactions: readonly Transaction[]): BudgetRow[] => {
  const spent = new Map(spendingByCategory(transactions).map((r) => [r.categoryId, r.spent]));
  return CATEGORIES.filter((c) => c.type === 'expense' && budgets[c.id] !== undefined).map((c) => {
    const limit = budgets[c.id] ?? 0;
    const used = spent.get(c.id) ?? 0;
    return { categoryId: c.id, name: c.name, limit, spent: used, left: cents(limit - used), ratio: limit > 0 ? used / limit : 0, over: used > limit };
  });
};

/** Day keys newest first, with their transactions newest first inside each day. */
export const groupByDay = (transactions: readonly Transaction[]): Array<{ day: string; items: Transaction[] }> => {
  const sorted = [...transactions].sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
  const groups: Array<{ day: string; items: Transaction[] }> = [];
  for (const t of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.day === t.date) last.items.push(t);
    else groups.push({ day: t.date, items: [t] });
  }
  return groups;
};
