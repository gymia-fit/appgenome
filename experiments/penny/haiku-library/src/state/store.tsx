import { createContext, useCallback, useContext, useMemo, useReducer, useState, type ReactNode } from 'react';
import { useSnackbar } from 'appgenome';
import { ACCOUNTS, SEED_BUDGETS, seedTransactions } from '../domain/seed';
import type { Account, Budgets, Currency, Transaction } from '../domain/types';

type LedgerState = { transactions: readonly Transaction[]; budgets: Budgets; currency: Currency };

type LedgerAction =
  | { type: 'save'; transaction: Transaction }
  | { type: 'delete'; id: string }
  | { type: 'budget'; categoryId: string; limit: number }
  | { type: 'currency'; currency: Currency };

const reducer = (state: LedgerState, action: LedgerAction): LedgerState => {
  switch (action.type) {
    case 'save': {
      const exists = state.transactions.some((t) => t.id === action.transaction.id);
      const transactions = exists
        ? state.transactions.map((t) => (t.id === action.transaction.id ? action.transaction : t))
        : [...state.transactions, action.transaction];
      return { ...state, transactions };
    }
    case 'delete':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) };
    case 'budget':
      return { ...state, budgets: { ...state.budgets, [action.categoryId]: action.limit } };
    case 'currency':
      return { ...state, currency: action.currency };
  }
};

export type LedgerValue = LedgerState & {
  accounts: readonly Account[];
  /** Fixed when the app starts: the month the seed data and every total refer to. */
  now: Date;
  saveTransaction: (transaction: Transaction) => void;
  deleteTransaction: (id: string) => void;
  setBudget: (categoryId: string, limit: number) => void;
  setCurrency: (currency: Currency) => void;
};

const LedgerContext = createContext<LedgerValue | null>(null);

export const LedgerProvider = ({ children }: { children: ReactNode }) => {
  const [now] = useState(() => new Date());
  const [state, dispatch] = useReducer(reducer, undefined, (): LedgerState => ({
    transactions: seedTransactions(now),
    budgets: SEED_BUDGETS,
    currency: 'EUR',
  }));
  const saveTransaction = useCallback((transaction: Transaction) => dispatch({ type: 'save', transaction }), []);
  const deleteTransaction = useCallback((id: string) => dispatch({ type: 'delete', id }), []);
  const setBudget = useCallback((categoryId: string, limit: number) => dispatch({ type: 'budget', categoryId, limit }), []);
  const setCurrency = useCallback((currency: Currency) => dispatch({ type: 'currency', currency }), []);
  const value = useMemo<LedgerValue>(
    () => ({ ...state, accounts: ACCOUNTS, now, saveTransaction, deleteTransaction, setBudget, setCurrency }),
    [state, now, saveTransaction, deleteTransaction, setBudget, setCurrency],
  );
  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>;
};

export const useLedger = (): LedgerValue => {
  const value = useContext(LedgerContext);
  if (!value) throw new Error('useLedger must be used inside LedgerProvider');
  return value;
};

export type SheetState = { kind: 'transaction'; id: string | null } | { kind: 'budget'; categoryId: string } | null;

type UiValue = {
  sheet: SheetState;
  openTransaction: (id?: string | null) => void;
  openBudget: (categoryId: string) => void;
  closeSheet: () => void;
  /** Shows a short confirmation at the foot of the current screen. */
  notify: (message: string) => void;
  snackbar: ReturnType<typeof useSnackbar>['props'];
};

const UiContext = createContext<UiValue | null>(null);

export const UiProvider = ({ children }: { children: ReactNode }) => {
  const [sheet, setSheet] = useState<SheetState>(null);
  const snack = useSnackbar();
  const openTransaction = useCallback((id?: string | null) => setSheet({ kind: 'transaction', id: id ?? null }), []);
  const openBudget = useCallback((categoryId: string) => setSheet({ kind: 'budget', categoryId }), []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const value = useMemo<UiValue>(
    () => ({ sheet, openTransaction, openBudget, closeSheet, notify: snack.show, snackbar: snack.props }),
    // snack.show is stable per render of useSnackbar; the props change with each message.
    [sheet, openTransaction, openBudget, closeSheet, snack.show, snack.props],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
};

export const useUi = (): UiValue => {
  const value = useContext(UiContext);
  if (!value) throw new Error('useUi must be used inside UiProvider');
  return value;
};
