import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { IconName } from '../../src/ui';
import { TODO_SECTIONS } from './domain';

/**
 * A small state navigator: five tabs, each with its own stack of detail
 * screens on top. The library's TopBar and TabBar draw it; the library's
 * router is tied to its fitness catalogue, so it is not used here.
 */

export type Tab = 'today' | 'upcoming' | 'lists' | 'stats' | 'settings';
export type Route = { name: 'task'; id: string } | { name: 'list'; id: string } | { name: 'brand' };

/** The engine designed the sections (domain.ts); the app picks each one's icon. */
const ICONS: Readonly<Record<Tab, IconName>> = { today: 'home', upcoming: 'classes', lists: 'list', stats: 'progress', settings: 'profile' };
export const TABS: readonly { id: Tab; label: string; icon: IconName }[] = TODO_SECTIONS.map((p) => ({ id: p.id as Tab, label: p.label, icon: ICONS[p.id as Tab] }));

export type Nav = {
  tab: Tab;
  /** The screen on top of the current tab, if any. */
  top: Route | null;
  depth: number;
  go: (tab: Tab) => void;
  push: (r: Route) => void;
  back: () => void;
  /** Close every detail screen on the current tab. */
  reset: () => void;
};

export const useNavState = (): Nav => {
  const [tab, setTab] = useState<Tab>('today');
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>({ today: [], upcoming: [], lists: [], stats: [], settings: [] });
  const go = useCallback(
    (t: Tab) => {
      // Tapping the tab you are on takes you back to its start.
      if (t === tab) setStacks((s) => ({ ...s, [t]: [] }));
      setTab(t);
    },
    [tab],
  );
  const push = useCallback((r: Route) => setStacks((s) => ({ ...s, [tab]: [...s[tab], r] })), [tab]);
  const back = useCallback(() => setStacks((s) => ({ ...s, [tab]: s[tab].slice(0, -1) })), [tab]);
  const reset = useCallback(() => setStacks((s) => ({ ...s, [tab]: [] })), [tab]);
  const stack = stacks[tab];
  return useMemo(() => ({ tab, top: stack[stack.length - 1] ?? null, depth: stack.length, go, push, back, reset }), [tab, stack, go, push, back, reset]);
};

export type Ui = Nav & {
  toast: (message: string, undo?: () => void) => void;
  /** Open quick add, with what the current screen implies (a list, a day). */
  quickAdd: (preset?: { listId?: string; due?: string | null }) => void;
};

export const UiContext = createContext<Ui | null>(null);

export const useUi = (): Ui => {
  const v = useContext(UiContext);
  if (!v) throw new Error('useUi must be used inside the todo shell');
  return v;
};

/** What floats over the current screen: the app's snackbar. (The new-task button is placed by AppNav, per platform.) Each screen's Page stacks it. */
export type Floating = { snackbar: ReactNode };

export const FloatingContext = createContext<Floating>({ snackbar: null });

export const useFloating = (): Floating => useContext(FloatingContext);
