import type { IconName } from 'appgenome';

export type Currency = 'EUR' | 'USD' | 'GBP';

export type TxType = 'expense' | 'income';

export type CategoryId =
  | 'groceries'
  | 'dining'
  | 'transport'
  | 'housing'
  | 'bills'
  | 'shopping'
  | 'health'
  | 'leisure'
  | 'salary'
  | 'freelance'
  | 'other';

export type AccountId = 'checking' | 'savings' | 'credit';

export type Category = {
  id: CategoryId;
  label: string;
  kind: TxType;
  icon: IconName;
};

export type AccountKind = 'checking' | 'savings' | 'credit';

export type Account = {
  id: AccountId;
  name: string;
  kind: AccountKind;
  kindLabel: string;
  icon: IconName;
  /** Balance at the start of the current month. A credit card's is negative while it is owed. */
  opening: number;
};

/** A dated money movement. `amount` is always positive; `type` gives the sign. `date` is YYYY-MM-DD. */
export type Transaction = {
  id: string;
  type: TxType;
  amount: number;
  category: CategoryId;
  account: AccountId;
  date: string;
  note: string;
};

export type AppState = {
  transactions: Transaction[];
  /** Monthly budget per expense category. A missing key means no budget set. */
  budgets: Partial<Record<CategoryId, number>>;
  currency: Currency;
};
