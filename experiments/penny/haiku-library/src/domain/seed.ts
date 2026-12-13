import { isoOf } from './dates';
import type { AccountId, AppState, CategoryId, Transaction, TxType } from './types';

/** One movement in the current month: the day of the month, then the details. */
type Row = [day: number, type: TxType, amount: number, category: CategoryId, account: AccountId, note: string];

const ROWS: readonly Row[] = [
  [1, 'income', 2400, 'salary', 'checking', 'Salary'],
  [1, 'expense', 980, 'housing', 'checking', 'Rent'],
  [1, 'income', 4.2, 'other', 'savings', 'Savings interest'],
  [2, 'expense', 86.45, 'groceries', 'credit', 'Weekly shop'],
  [2, 'expense', 49, 'transport', 'checking', 'Monthly transit pass'],
  [3, 'expense', 23.5, 'dining', 'credit', 'Lunch with Sam'],
  [3, 'expense', 28, 'leisure', 'credit', 'Cinema'],
  [4, 'expense', 64.2, 'groceries', 'credit', 'Market and bakery'],
  [4, 'expense', 17.8, 'health', 'checking', 'Pharmacy'],
  [5, 'expense', 72.15, 'bills', 'checking', 'Electricity'],
  [5, 'expense', 119, 'shopping', 'credit', 'Winter boots'],
  [6, 'income', 640, 'freelance', 'checking', 'Design invoice 114'],
  [6, 'expense', 41.3, 'dining', 'credit', 'Team dinner'],
  [6, 'expense', 58, 'transport', 'checking', 'Fuel'],
  [7, 'expense', 92.75, 'groceries', 'credit', 'Weekly shop'],
  [7, 'expense', 65, 'leisure', 'credit', 'Concert tickets'],
  [8, 'expense', 34.9, 'shopping', 'credit', 'Books'],
  [8, 'expense', 6.4, 'dining', 'credit', 'Coffee'],
  [8, 'expense', 24.99, 'bills', 'checking', 'Phone plan'],
  [9, 'expense', 45, 'health', 'checking', 'Gym membership'],
  [9, 'expense', 210, 'shopping', 'credit', 'Jacket'],
  [10, 'expense', 51.1, 'groceries', 'credit', 'Midweek shop'],
  [10, 'expense', 18.6, 'transport', 'credit', 'Taxi home'],
  [10, 'expense', 56.8, 'dining', 'credit', 'Birthday dinner'],
  [11, 'expense', 12, 'leisure', 'credit', 'Board game night'],
  [11, 'expense', 73.25, 'groceries', 'credit', 'Weekly shop'],
  [12, 'expense', 39.9, 'bills', 'checking', 'Internet'],
  [12, 'expense', 14.5, 'dining', 'credit', 'Lunch'],
  [12, 'expense', 36, 'health', 'checking', 'Dentist co-pay'],
  [13, 'expense', 9.8, 'dining', 'credit', 'Coffee and croissant'],
];

/** Seeds the current month. A day after today is moved to today, so nothing is dated in the future. */
const seedTransactions = (today: Date): Transaction[] =>
  ROWS.map(([day, type, amount, category, account, note], index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), Math.min(day, today.getDate()));
    return { id: `seed-${index + 1}`, type, amount, category, account, date: isoOf(date), note };
  });

export const seedState = (today: Date = new Date()): AppState => ({
  transactions: seedTransactions(today),
  budgets: {
    groceries: 350,
    dining: 150,
    transport: 120,
    housing: 1000,
    bills: 200,
    shopping: 200,
    health: 100,
    leisure: 120,
  },
  currency: 'EUR',
});
