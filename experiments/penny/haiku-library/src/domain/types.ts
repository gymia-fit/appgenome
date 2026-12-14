import type { IconName } from 'appgenome';

export type Currency = 'EUR' | 'USD' | 'GBP';
export type EntryType = 'expense' | 'income';
export type AccountKind = 'checking' | 'savings' | 'credit';

export type Account = {
  id: string;
  name: string;
  kind: AccountKind;
  /** Balance before the first seeded transaction. A credit card is negative while money is owed. */
  opening: number;
  icon: IconName;
};

export type Category = {
  id: string;
  name: string;
  icon: IconName;
  type: EntryType;
};

export type Transaction = {
  id: string;
  type: EntryType;
  /** Always positive; the type gives the sign. */
  amount: number;
  categoryId: string;
  accountId: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  note: string;
};

/** Monthly limit per expense category id. A category without a limit has no budget. */
export type Budgets = Readonly<Record<string, number>>;
