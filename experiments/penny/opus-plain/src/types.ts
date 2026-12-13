export type CurrencyCode = 'EUR' | 'USD' | 'GBP';

export type TxKind = 'income' | 'expense';

export type AccountType = 'checking' | 'savings' | 'credit';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Balance at the start of the month, in cents. Negative for money owed. */
  openingBalance: number;
}

export interface Category {
  id: string;
  name: string;
  kind: TxKind;
  color: string;
}

export interface Transaction {
  id: string;
  /** Always positive, in cents; `kind` says which way the money went. */
  amount: number;
  kind: TxKind;
  categoryId: string;
  accountId: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  note: string;
}

/** Monthly limit per expense category, in cents. */
export type Budgets = Record<string, number>;

export type TabKey = 'overview' | 'transactions' | 'budgets' | 'accounts' | 'settings';
