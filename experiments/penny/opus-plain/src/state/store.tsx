import React, { createContext, useCallback, useContext, useMemo, useReducer } from 'react';
import type { Account, Budgets, Category, CurrencyCode, Transaction } from '../types';
import { ACCOUNTS, BUDGETS, CATEGORIES, seedTransactions } from '../data/seed';
import { currentMonthKey, formatMoney, monthKey } from '../format';

interface State {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  budgets: Budgets;
  currency: CurrencyCode;
}

type Action =
  | { type: 'addTx'; tx: Transaction }
  | { type: 'updateTx'; tx: Transaction }
  | { type: 'deleteTx'; id: string }
  | { type: 'setBudget'; categoryId: string; limit: number }
  | { type: 'setCurrency'; currency: CurrencyCode };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'addTx':
      return { ...state, transactions: [action.tx, ...state.transactions] };
    case 'updateTx':
      return {
        ...state,
        transactions: state.transactions.map((t) => (t.id === action.tx.id ? action.tx : t)),
      };
    case 'deleteTx':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) };
    case 'setBudget':
      return { ...state, budgets: { ...state.budgets, [action.categoryId]: action.limit } };
    case 'setCurrency':
      return { ...state, currency: action.currency };
  }
}

function initialState(): State {
  return {
    transactions: seedTransactions(),
    accounts: ACCOUNTS,
    categories: CATEGORIES,
    budgets: BUDGETS,
    currency: 'EUR',
  };
}

interface Store extends State {
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  setBudget: (categoryId: string, limit: number) => void;
  setCurrency: (currency: CurrencyCode) => void;
  /** Format cents in the selected currency. */
  money: (cents: number, signed?: boolean) => string;
  category: (id: string) => Category | undefined;
  account: (id: string) => Account | undefined;
  accountBalance: (id: string) => number;
}

const StoreContext = createContext<Store | null>(null);

let idCounter = 0;
function newId(): string {
  idCounter += 1;
  return `tx-${Date.now().toString(36)}-${idCounter}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  const addTransaction = useCallback((tx: Omit<Transaction, 'id'>) => {
    dispatch({ type: 'addTx', tx: { ...tx, id: newId() } });
  }, []);
  const updateTransaction = useCallback((tx: Transaction) => dispatch({ type: 'updateTx', tx }), []);
  const deleteTransaction = useCallback((id: string) => dispatch({ type: 'deleteTx', id }), []);
  const setBudget = useCallback(
    (categoryId: string, limit: number) => dispatch({ type: 'setBudget', categoryId, limit }),
    [],
  );
  const setCurrency = useCallback((currency: CurrencyCode) => dispatch({ type: 'setCurrency', currency }), []);

  const value = useMemo<Store>(() => {
    const categoryMap = new Map(state.categories.map((c) => [c.id, c]));
    const accountMap = new Map(state.accounts.map((a) => [a.id, a]));
    const balances = new Map<string, number>(state.accounts.map((a) => [a.id, a.openingBalance]));
    for (const t of state.transactions) {
      const prev = balances.get(t.accountId) ?? 0;
      balances.set(t.accountId, prev + (t.kind === 'income' ? t.amount : -t.amount));
    }
    return {
      ...state,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      setBudget,
      setCurrency,
      money: (cents, signed) => formatMoney(cents, state.currency, signed),
      category: (id) => categoryMap.get(id),
      account: (id) => accountMap.get(id),
      accountBalance: (id) => balances.get(id) ?? 0,
    };
  }, [state, addTransaction, updateTransaction, deleteTransaction, setBudget, setCurrency]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}

/** Newest first; ties keep insertion order (newest added first). */
export function sortByDateDesc(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export interface MonthSummary {
  income: number;
  spending: number;
  byCategory: { categoryId: string; total: number }[];
}

export function summarizeMonth(transactions: Transaction[], key: string = currentMonthKey()): MonthSummary {
  let income = 0;
  let spending = 0;
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (monthKey(t.date) !== key) continue;
    if (t.kind === 'income') income += t.amount;
    else {
      spending += t.amount;
      totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
    }
  }
  const byCategory = [...totals.entries()]
    .map(([categoryId, total]) => ({ categoryId, total }))
    .sort((a, b) => b.total - a.total);
  return { income, spending, byCategory };
}
