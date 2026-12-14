export type CurrencyCode = 'EUR' | 'USD' | 'GBP';

export type TransactionType = 'income' | 'expense';

export type AccountKind = 'checking' | 'savings' | 'credit';

export type Account = {
  id: string;
  name: string;
  kind: AccountKind;
  /** Balance before the seeded transactions, in cents. */
  openingBalance: number;
};

export type Category = {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
};

export type Transaction = {
  id: string;
  /** Always positive, in cents. The type says which way the money moved. */
  amount: number;
  type: TransactionType;
  categoryId: string;
  accountId: string;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  note: string;
};

export type TransactionDraft = Omit<Transaction, 'id'>;

export type TabKey = 'overview' | 'transactions' | 'budgets' | 'accounts' | 'settings';
