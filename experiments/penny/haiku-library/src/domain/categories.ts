import type { Category, EntryType } from './types';

export const CATEGORIES: readonly Category[] = [
  { id: 'groceries', name: 'Groceries', icon: 'cart', type: 'expense' },
  { id: 'dining', name: 'Dining out', icon: 'nutrition', type: 'expense' },
  { id: 'transport', name: 'Transport', icon: 'place', type: 'expense' },
  { id: 'shopping', name: 'Shopping', icon: 'bag', type: 'expense' },
  { id: 'bills', name: 'Bills', icon: 'calendar', type: 'expense' },
  { id: 'home', name: 'Home', icon: 'home', type: 'expense' },
  { id: 'health', name: 'Health', icon: 'heart', type: 'expense' },
  { id: 'fun', name: 'Fun', icon: 'star', type: 'expense' },
  { id: 'other', name: 'Other', icon: 'tag', type: 'expense' },
  { id: 'salary', name: 'Salary', icon: 'work', type: 'income' },
  { id: 'freelance', name: 'Freelance', icon: 'award', type: 'income' },
  { id: 'interest', name: 'Interest', icon: 'trend-up', type: 'income' },
];

export const categoryById = (id: string): Category | undefined => CATEGORIES.find((c) => c.id === id);

export const categoriesOf = (type: EntryType): readonly Category[] => CATEGORIES.filter((c) => c.type === type);
