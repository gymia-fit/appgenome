import type { Account, Budgets, EntryType, Transaction } from './types';
import { monthKey } from './dates';

export const ACCOUNTS: readonly Account[] = [
  { id: 'checking', name: 'Everyday checking', kind: 'checking', opening: 2140.6, icon: 'inbox' },
  { id: 'savings', name: 'Savings', kind: 'savings', opening: 6400, icon: 'trend-up' },
  { id: 'credit', name: 'Credit card', kind: 'credit', opening: -412.35, icon: 'card' },
];

export const SEED_BUDGETS: Budgets = {
  groceries: 350,
  dining: 150,
  transport: 120,
  shopping: 150,
  bills: 260,
  home: 1250,
  health: 100,
  fun: 60,
  other: 50,
};

/** [day of month, type, amount, category, account, note]. Days are clamped to today, so the month always has data. */
const SEED_ROWS: ReadonlyArray<readonly [number, EntryType, number, string, string, string]> = [
  [1, 'income', 3200, 'salary', 'checking', 'December salary'],
  [1, 'expense', 1150, 'home', 'checking', 'Flat rent'],
  [2, 'expense', 84.2, 'groceries', 'checking', 'Weekly shop'],
  [2, 'expense', 38, 'transport', 'credit', 'Train pass top-up'],
  [3, 'expense', 62.99, 'bills', 'credit', 'Mobile plan'],
  [3, 'expense', 24.5, 'dining', 'credit', 'Lunch with Sam'],
  [4, 'expense', 14.99, 'fun', 'credit', 'Streaming'],
  [4, 'expense', 41.75, 'groceries', 'checking', 'Corner shop'],
  [5, 'expense', 32, 'health', 'checking', 'Pharmacy'],
  [5, 'expense', 119, 'shopping', 'credit', 'Winter boots'],
  [6, 'income', 480, 'freelance', 'checking', 'Logo design invoice'],
  [6, 'expense', 56.3, 'dining', 'credit', 'Birthday dinner'],
  [7, 'expense', 12.4, 'transport', 'checking', 'Taxi home'],
  [7, 'expense', 73.15, 'groceries', 'checking', 'Weekly shop'],
  [8, 'expense', 118.4, 'bills', 'checking', 'Electricity'],
  [8, 'expense', 22, 'fun', 'credit', 'Cinema'],
  [8, 'expense', 18.9, 'dining', 'credit', 'Coffee and cake'],
  [9, 'expense', 46.5, 'shopping', 'credit', 'Books'],
  [9, 'expense', 35.6, 'groceries', 'checking', 'Fruit and veg'],
  [10, 'expense', 64, 'transport', 'credit', 'Fuel'],
  [10, 'expense', 39.8, 'dining', 'credit', 'Team lunch'],
  [10, 'expense', 27.85, 'home', 'checking', 'Cleaning supplies'],
  [11, 'expense', 45, 'health', 'checking', 'Physio session'],
  [11, 'expense', 92.1, 'groceries', 'checking', 'Weekly shop'],
  [12, 'expense', 88, 'shopping', 'credit', 'Gift for Mum'],
  [12, 'expense', 31.4, 'dining', 'credit', 'Sushi night'],
  [13, 'expense', 35, 'fun', 'credit', 'Concert ticket'],
  [13, 'expense', 9.8, 'transport', 'checking', 'Bus fare'],
  [14, 'expense', 26, 'other', 'checking', 'Post office parcel'],
  [14, 'expense', 17.2, 'dining', 'credit', 'Breakfast out'],
  [14, 'income', 6.12, 'interest', 'savings', 'Savings interest'],
];

/** About 30 transactions across the current month, relative to the given day. */
export const seedTransactions = (today: Date): Transaction[] => {
  const prefix = monthKey(today);
  const lastDay = today.getDate();
  return SEED_ROWS.map(([day, type, amount, categoryId, accountId, note], i) => ({
    id: `seed-${String(i + 1).padStart(2, '0')}`,
    type,
    amount,
    categoryId,
    accountId,
    date: `${prefix}-${String(Math.min(day, lastDay)).padStart(2, '0')}`,
    note,
  }));
};
