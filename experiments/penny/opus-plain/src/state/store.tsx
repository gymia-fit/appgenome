import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { ACCOUNTS, BUDGETS, CATEGORIES, seedTransactions } from '../data/seed';
import type { Account, Category, CurrencyCode, Transaction, TransactionDraft } from '../types';

type State = {
  transactions: Transaction[];
  budgets: Record<string, number>;
  currency: CurrencyCode;
};

type Action =
  | { type: 'add'; draft: TransactionDraft }
  | { type: 'update'; id: string; draft: TransactionDraft }
  | { type: 'delete'; id: string }
  | { type: 'setBudget'; categoryId: string; cents: number }
  | { type: 'setCurrency'; currency: CurrencyCode };

let nextId = 1;

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case 'add':
      return {
        ...state,
        transactions: [{ ...action.draft, id: `tx-${Date.now()}-${nextId++}` }, ...state.transactions],
      };
    case 'update':
      return {
        ...state,
        transactions: state.transactions.map((t) => (t.id === action.id ? { ...action.draft, id: t.id } : t)),
      };
    case 'delete':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) };
    case 'setBudget':
      return { ...state, budgets: { ...state.budgets, [action.categoryId]: action.cents } };
    case 'setCurrency':
      return { ...state, currency: action.currency };
  }
};

const init = (): State => ({ transactions: seedTransactions(), budgets: { ...BUDGETS }, currency: 'EUR' });

type Store = State & {
  accounts: Account[];
  categories: Category[];
  categoryById: (id: string) => Category | undefined;
  accountById: (id: string) => Account | undefined;
  /** Opening balance plus every transaction on the account, in cents. */
  balanceOf: (accountId: string) => number;
  addTransaction: (draft: TransactionDraft) => void;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  setBudget: (categoryId: string, cents: number) => void;
  setCurrency: (currency: CurrencyCode) => void;
};

const StoreContext = createContext<Store | null>(null);

export const signedAmount = (t: Transaction): number => (t.type === 'income' ? t.amount : -t.amount);

/** Newest first; same-day ties keep the most recently added first. */
export const sortByDateDesc = (list: Transaction[]): Transaction[] =>
  list
    .map((t, i) => ({ t, i }))
    .sort((a, b) => (a.t.date === b.t.date ? a.i - b.i : a.t.date < b.t.date ? 1 : -1))
    .map(({ t }) => t);

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  const categoryById = useCallback((id: string) => CATEGORIES.find((c) => c.id === id), []);
  const accountById = useCallback((id: string) => ACCOUNTS.find((a) => a.id === id), []);

  const balances = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of ACCOUNTS) map[a.id] = a.openingBalance;
    for (const t of state.transactions) map[t.accountId] = (map[t.accountId] ?? 0) + signedAmount(t);
    return map;
  }, [state.transactions]);

  const value = useMemo<Store>(
    () => ({
      ...state,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      categoryById,
      accountById,
      balanceOf: (id) => balances[id] ?? 0,
      addTransaction: (draft) => dispatch({ type: 'add', draft }),
      updateTransaction: (id, draft) => dispatch({ type: 'update', id, draft }),
      deleteTransaction: (id) => dispatch({ type: 'delete', id }),
      setBudget: (categoryId, cents) => dispatch({ type: 'setBudget', categoryId, cents }),
      setCurrency: (currency) => dispatch({ type: 'setCurrency', currency }),
    }),
    [state, balances, categoryById, accountById],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = (): Store => {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
};
