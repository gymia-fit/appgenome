import type { Account, Category, Transaction, TransactionType } from '../types';
import { toIsoDate } from '../utils/dates';

export const ACCOUNTS: Account[] = [
  { id: 'checking', name: 'Everyday Checking', kind: 'checking', openingBalance: 184_250 },
  { id: 'savings', name: 'Rainy Day Savings', kind: 'savings', openingBalance: 865_000 },
  { id: 'credit', name: 'Travel Credit Card', kind: 'credit', openingBalance: -31_240 },
];

export const CATEGORIES: Category[] = [
  { id: 'housing', name: 'Housing', type: 'expense', color: '#0f8b8d' },
  { id: 'groceries', name: 'Groceries', type: 'expense', color: '#3f7d20' },
  { id: 'dining', name: 'Dining out', type: 'expense', color: '#c2571a' },
  { id: 'transport', name: 'Transport', type: 'expense', color: '#3b6fb6' },
  { id: 'utilities', name: 'Utilities', type: 'expense', color: '#7a5bb0' },
  { id: 'shopping', name: 'Shopping', type: 'expense', color: '#b8336a' },
  { id: 'entertainment', name: 'Entertainment', type: 'expense', color: '#8a6d00' },
  { id: 'health', name: 'Health', type: 'expense', color: '#01585a' },
  { id: 'salary', name: 'Salary', type: 'income', color: '#02823b' },
  { id: 'freelance', name: 'Freelance', type: 'income', color: '#10687a' },
  { id: 'interest', name: 'Interest', type: 'income', color: '#539bc5' },
];

/** Monthly budgets per expense category, in cents. */
export const BUDGETS: Record<string, number> = {
  housing: 125_000,
  groceries: 42_000,
  dining: 15_000,
  transport: 12_000,
  utilities: 18_000,
  shopping: 10_000,
  entertainment: 8_000,
  health: 6_000,
};

type SeedRow = [day: number, type: TransactionType, cents: number, category: string, account: string, note: string];

/**
 * Days are written on a 28-day scale and squeezed into the part of the current
 * month that has already happened, so no seeded transaction lies in the future.
 */
const ROWS: SeedRow[] = [
  [1, 'income', 342_000, 'salary', 'checking', 'Monthly salary'],
  [1, 'expense', 115_000, 'housing', 'checking', 'Rent'],
  [2, 'expense', 6_420, 'groceries', 'checking', 'Weekly shop'],
  [2, 'expense', 280, 'dining', 'credit', 'Flat white'],
  [3, 'expense', 4_900, 'transport', 'checking', 'Monthly transit pass'],
  [4, 'expense', 1_299, 'entertainment', 'credit', 'Streaming subscription'],
  [5, 'expense', 3_850, 'dining', 'credit', 'Dinner with Sam'],
  [6, 'expense', 8_940, 'utilities', 'checking', 'Electricity'],
  [7, 'expense', 5_210, 'groceries', 'checking', 'Farmers market'],
  [8, 'income', 45_000, 'freelance', 'checking', 'Logo design invoice'],
  [9, 'expense', 2_499, 'health', 'credit', 'Pharmacy'],
  [10, 'expense', 6_999, 'shopping', 'credit', 'Running shoes'],
  [10, 'expense', 1_250, 'dining', 'credit', 'Lunch'],
  [11, 'expense', 3_200, 'utilities', 'checking', 'Mobile plan'],
  [12, 'expense', 7_315, 'groceries', 'checking', 'Weekly shop'],
  [13, 'expense', 2_400, 'entertainment', 'credit', 'Cinema tickets'],
  [14, 'expense', 3_580, 'transport', 'credit', 'Train to Bristol'],
  [15, 'income', 20_000, 'freelance', 'checking', 'Website copy'],
  [15, 'expense', 4_500, 'utilities', 'checking', 'Broadband'],
  [16, 'expense', 4_560, 'dining', 'credit', 'Birthday brunch'],
  [17, 'expense', 3_850, 'shopping', 'credit', 'Books'],
  [18, 'expense', 6_830, 'groceries', 'checking', 'Weekly shop'],
  [19, 'expense', 1_800, 'transport', 'checking', 'Taxi home'],
  [20, 'expense', 3_000, 'health', 'checking', 'Yoga class pack'],
  [21, 'expense', 2_890, 'dining', 'credit', 'Takeaway'],
  [22, 'expense', 4_200, 'entertainment', 'credit', 'Concert ticket'],
  [23, 'expense', 2_340, 'groceries', 'checking', 'Top-up shop'],
  [24, 'expense', 1_999, 'shopping', 'credit', 'Phone case'],
  [26, 'expense', 3_120, 'dining', 'credit', 'Team dinner'],
  [28, 'income', 1_842, 'interest', 'savings', 'Savings interest'],
];

export const seedTransactions = (now: Date = new Date()): Transaction[] => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDay = now.getDate();
  return ROWS.map(([day, type, amount, categoryId, accountId, note], i) => {
    const scaledDay = Math.max(1, Math.min(lastDay, Math.round((day / 28) * lastDay)));
    return {
      id: `seed-${i + 1}`,
      amount,
      type,
      categoryId,
      accountId,
      date: toIsoDate(new Date(year, month, scaledDay)),
      note,
    };
  });
};
