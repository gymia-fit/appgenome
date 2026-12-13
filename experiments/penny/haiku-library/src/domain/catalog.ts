import type { Account, AccountId, Category, CategoryId, TxType } from './types';

export const CATEGORIES: readonly Category[] = [
  { id: 'groceries', label: 'Groceries', kind: 'expense', icon: 'cart' },
  { id: 'dining', label: 'Dining out', kind: 'expense', icon: 'nutrition' },
  { id: 'transport', label: 'Transport', kind: 'expense', icon: 'train' },
  { id: 'housing', label: 'Housing', kind: 'expense', icon: 'home' },
  { id: 'bills', label: 'Bills', kind: 'expense', icon: 'card' },
  { id: 'shopping', label: 'Shopping', kind: 'expense', icon: 'bag' },
  { id: 'health', label: 'Health', kind: 'expense', icon: 'heart' },
  { id: 'leisure', label: 'Leisure', kind: 'expense', icon: 'star' },
  { id: 'salary', label: 'Salary', kind: 'income', icon: 'work' },
  { id: 'freelance', label: 'Freelance', kind: 'income', icon: 'award' },
  { id: 'other', label: 'Other income', kind: 'income', icon: 'tag' },
];

export const ACCOUNTS: readonly Account[] = [
  { id: 'checking', name: 'Checking', kind: 'checking', kindLabel: 'Checking account', icon: 'card', opening: 1850 },
  { id: 'savings', name: 'Savings', kind: 'savings', kindLabel: 'Savings account', icon: 'award', opening: 6200 },
  { id: 'credit', name: 'Credit card', kind: 'credit', kindLabel: 'Credit card', icon: 'bag', opening: -412.5 },
];

export const EXPENSE_CATEGORIES: readonly Category[] = CATEGORIES.filter((c) => c.kind === 'expense');

export const categoryOf = (id: CategoryId): Category => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0]!;

export const accountOf = (id: AccountId): Account => ACCOUNTS.find((a) => a.id === id) ?? ACCOUNTS[0]!;

export const categoriesFor = (type: TxType): readonly Category[] => CATEGORIES.filter((c) => c.kind === type);

export const defaultCategoryFor = (type: TxType): CategoryId => categoriesFor(type)[0]!.id;
