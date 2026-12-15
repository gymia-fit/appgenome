import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import type { AppData, CareEntry, CareKind, Plant, Settings } from './types';

export type Action =
  | { type: 'log'; entry: CareEntry }
  | { type: 'unlog'; plantId: string; kind: CareKind; date: string }
  | { type: 'savePlant'; plant: Plant }
  | { type: 'deletePlant'; plantId: string }
  | { type: 'settings'; patch: Partial<Settings> };

const reducer = (state: AppData, action: Action): AppData => {
  switch (action.type) {
    case 'log': {
      const exists = state.care.some((c) => c.plantId === action.entry.plantId && c.kind === action.entry.kind && c.date === action.entry.date);
      return exists ? state : { ...state, care: [...state.care, action.entry] };
    }
    case 'unlog':
      return { ...state, care: state.care.filter((c) => !(c.plantId === action.plantId && c.kind === action.kind && c.date === action.date)) };
    case 'savePlant': {
      const others = state.plants.filter((p) => p.id !== action.plant.id);
      const plants = state.plants.some((p) => p.id === action.plant.id) ? state.plants.map((p) => (p.id === action.plant.id ? action.plant : p)) : [...others, action.plant];
      return { ...state, plants };
    }
    case 'deletePlant':
      return { ...state, plants: state.plants.filter((p) => p.id !== action.plantId), care: state.care.filter((c) => c.plantId !== action.plantId) };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
  }
};

type Store = { data: AppData; dispatch: (action: Action) => void };

const StoreContext = createContext<Store | null>(null);

/** The whole app's data, in memory: plants, care history and settings. */
export const StoreProvider = ({ initial, children }: { initial: AppData; children: ReactNode }) => {
  const [data, dispatch] = useReducer(reducer, initial);
  const value = useMemo(() => ({ data, dispatch }), [data]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = (): Store => {
  const store = useContext(StoreContext);
  if (store === null) throw new Error('useStore needs a StoreProvider above it');
  return store;
};
