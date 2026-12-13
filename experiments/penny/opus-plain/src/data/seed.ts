import type { Account, Budgets, Category, Transaction } from '../types';
import { toISODate } from '../format';

export const CATEGORIES: Category[] = [
  { id: 'salary', name: 'Salary', kind: 'income', color: '#02823b' },
  { id: 'freelance', name: 'Freelance', kind: 'income', color: '#10687a' },
  { id: 'interest', name: 'Interest', kind: 'income', color: '#2f6f9f' },
  { id: 'housing', name: 'Housing', kind: 'expense', color: '#10687a' },
  { id: 'groceries', name: 'Groceries', kind: 'expense', color: '#0a7a7c' },
  { id: 'dining', name: 'Eating out', kind: 'expense', color: '#b3405a' },
  { id: 'transport', name: 'Transport', kind: 'expense', color: '#2f6f9f' },
  { id: 'utilities', name: 'Bills & utilities', kind: 'expense', color: '#4f5b66' },
  { id: 'shopping', name: 'Shopping', kind: 'expense', color: '#6b4fa0' },
  { id: 'entertainment', name: 'Entertainment', kind: 'expense', color: '#a15c00' },
  { id: 'health', name: 'Health', kind: 'expense', color: '#8a5a2b' },
];

export const ACCOUNTS: Account[] = [
  { id: 'checking', name: 'Everyday checking', type: 'checking', openingBalance: 184250 },
  { id: 'savings', name: 'Rainy-day savings', type: 'savings', openingBalance: 1250000 },
  { id: 'credit', name: 'Credit card', type: 'credit', openingBalance: -31840 },
];

export const BUDGETS: Budgets = {
  housing: 125000,
  groceries: 42000,
  dining: 15000,
  transport: 12000,
  utilities: 22000,
  shopping: 20000,
  entertainment: 6000,
  health: 8000,
};

type Template = [day: number, amount: number, kind: Transaction['kind'], categoryId: string, accountId: string, note: string];

// `day` is the nominal day in a 30-day month; it is scaled to the days that
// have passed so far, so no seeded transaction lies in the future.
const TEMPLATES: Template[] = [
  [1, 320000, 'income', 'salary', 'checking', 'Monthly salary'],
  [1, 125000, 'expense', 'housing', 'checking', 'Rent'],
  [2, 6842, 'expense', 'groceries', 'checking', 'Weekly shop'],
  [2, 450, 'expense', 'dining', 'credit', 'Coffee'],
  [3, 7900, 'expense', 'transport', 'checking', 'Monthly transit pass'],
  [4, 1599, 'expense', 'entertainment', 'credit', 'Streaming subscription'],
  [5, 8975, 'expense', 'utilities', 'checking', 'Electricity'],
  [6, 4280, 'expense', 'dining', 'credit', 'Dinner with Sam'],
  [7, 2399, 'expense', 'health', 'credit', 'Pharmacy'],
  [8, 5413, 'expense', 'groceries', 'checking', 'Market and bakery'],
  [9, 3999, 'expense', 'utilities', 'checking', 'Mobile and internet'],
  [10, 6499, 'expense', 'shopping', 'credit', 'Running shoes'],
  [11, 1250, 'expense', 'dining', 'credit', 'Lunch'],
  [12, 45000, 'income', 'freelance', 'checking', 'Logo design invoice'],
  [13, 2600, 'expense', 'transport', 'credit', 'Taxi home'],
  [14, 7231, 'expense', 'groceries', 'checking', 'Weekly shop'],
  [15, 3600, 'expense', 'entertainment', 'credit', 'Concert tickets'],
  [16, 5490, 'expense', 'dining', 'credit', 'Birthday brunch'],
  [17, 8850, 'expense', 'shopping', 'credit', 'Winter jacket (sale)'],
  [18, 4500, 'expense', 'health', 'checking', 'Gym membership'],
  [19, 1840, 'expense', 'transport', 'checking', 'Fuel top-up'],
  [20, 6120, 'expense', 'groceries', 'checking', 'Weekly shop'],
  [21, 3275, 'expense', 'dining', 'credit', 'Takeaway night'],
  [22, 5200, 'expense', 'utilities', 'checking', 'Water and heating'],
  [23, 2150, 'expense', 'shopping', 'credit', 'Books'],
  [24, 1650, 'expense', 'dining', 'credit', 'Coffee beans and pastries'],
  [25, 5890, 'expense', 'groceries', 'checking', 'Groceries'],
  [26, 1999, 'expense', 'entertainment', 'credit', 'Cinema'],
  [27, 3000, 'expense', 'transport', 'credit', 'Train to the coast'],
  [28, 1835, 'income', 'interest', 'savings', 'Monthly interest'],
  [29, 4120, 'expense', 'dining', 'credit', 'Team lunch'],
  [30, 4688, 'expense', 'groceries', 'checking', 'Weekly shop'],
];

export function seedTransactions(now: Date = new Date()): Transaction[] {
  const today = now.getDate();
  return TEMPLATES.map(([day, amount, kind, categoryId, accountId, note], i) => {
    const scaled = Math.max(1, Math.min(today, Math.round((day / 30) * today)));
    const date = toISODate(new Date(now.getFullYear(), now.getMonth(), scaled));
    return { id: `seed-${i + 1}`, amount, kind, categoryId, accountId, date, note };
  });
}
