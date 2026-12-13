import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { formatPrice } from 'appgenome';
import { seedState } from '../domain/seed';
import type { AppState, CategoryId, Currency, Transaction } from '../domain/types';

type Action =
  | { type: 'upsert'; tx: Transaction }
  | { type: 'delete'; id: string }
  | { type: 'budget'; category: CategoryId; amount: number | null }
  | { type: 'currency'; currency: Currency };

const reducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'upsert':
      return { ...state, transactions: [...state.transactions.filter((t) => t.id !== action.tx.id), action.tx] };
    case 'delete':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) };
    case 'budget': {
      const budgets = { ...state.budgets };
      if (action.amount === null) delete budgets[action.category];
      else budgets[action.category] = action.amount;
      return { ...state, budgets };
    }
    case 'currency':
      return { ...state, currency: action.currency };
  }
};

export type Store = AppState & {
  newId: () => string;
  saveTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  setBudget: (category: CategoryId, amount: number | null) => void;
  setCurrency: (currency: Currency) => void;
};

const StoreContext = createContext<Store | null>(null);

const initial = seedState();

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initial);
  const newId = useCallback(() => `tx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, []);
  const value = useMemo<Store>(
    () => ({
      ...state,
      newId,
      saveTransaction: (tx) => dispatch({ type: 'upsert', tx }),
      deleteTransaction: (id) => dispatch({ type: 'delete', id }),
      setBudget: (category, amount) => dispatch({ type: 'budget', category, amount }),
      setCurrency: (currency) => dispatch({ type: 'currency', currency }),
    }),
    [state, newId],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = (): Store => {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
};

/** Formats an amount in the chosen currency, with cents (totals always read the same way). */
export const useMoney = (): ((amount: number) => string) => {
  const { currency } = useStore();
  return useCallback((amount: number) => formatPrice(amount, { currency, exact: true }), [currency]);
};
