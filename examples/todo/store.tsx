import { createContext, useContext, type Dispatch } from 'react';
import { Platform } from 'react-native';
import { parseDesignBrandJson, type DesignBrand, type LogoPalette } from '../../src/ui';
import { isTodoState, type Action, type TodoState } from './model';
import { seedState } from './seed';

/**
 * App state lives above AppgenomeProvider, so a new brand restyles the app
 * without resetting it. Web keeps it in localStorage when it can.
 */

export type TodoStore = {
  state: TodoState;
  dispatch: Dispatch<Action>;
  /** The applied brand, or null while the app runs on the grey skeleton. */
  brand: DesignBrand | null;
  applyBrand: (brand: DesignBrand | null) => void;
  /** The dropped logo (an object URL, this session only). */
  logo: string | null;
  setLogo: (uri: string | null) => void;
  /** Reads a logo's main colours (web: an offscreen canvas). */
  readPalette: (uri: string) => Promise<LogoPalette>;
  onboarded: boolean;
  setOnboarded: (v: boolean) => void;
};

export const TodoContext = createContext<TodoStore | null>(null);

export const useTodo = (): TodoStore => {
  const v = useContext(TodoContext);
  if (!v) throw new Error('useTodo must be used inside <TodoApp>');
  return v;
};

const KEY = { state: 'todo-demo.state', brand: 'todo-demo.brand', onboarded: 'todo-demo.onboarded' } as const;

const storage = (): Storage | null => {
  if (Platform.OS !== 'web') return null;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
};

const read = (key: string): string | null => {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null): void => {
  try {
    const s = storage();
    if (!s) return;
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
  } catch {
    // Private mode or a full quota: the demo just forgets.
  }
};

export const loadState = (): TodoState => {
  const raw = read(KEY.state);
  if (!raw) return seedState();
  try {
    const parsed: unknown = JSON.parse(raw);
    return isTodoState(parsed) ? parsed : seedState();
  } catch {
    return seedState();
  }
};
export const saveState = (s: TodoState): void => write(KEY.state, JSON.stringify(s));

export const loadBrand = (): DesignBrand | null => {
  const raw = read(KEY.brand);
  if (!raw) return null;
  const r = parseDesignBrandJson(raw);
  return r.ok ? r.brand : null;
};
export const saveBrand = (b: DesignBrand | null): void => write(KEY.brand, b ? JSON.stringify(b) : null);

export const loadOnboarded = (): boolean => read(KEY.onboarded) === 'yes';
export const saveOnboarded = (v: boolean): void => write(KEY.onboarded, v ? 'yes' : null);
