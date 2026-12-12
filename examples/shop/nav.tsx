import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { PRICE_CEILING, type CategoryId } from './catalog';
import type { SearchState } from './store';

/**
 * A small state navigator: four tabs, each with its own stack. Pushed screens
 * (product, checkout, orders…) sit on the current tab's stack, so switching
 * tabs and back keeps your place, and tapping the active tab pops to its root.
 */

export type Tab = 'home' | 'search' | 'bag' | 'account';

export type Route =
  | { name: 'product'; id: string }
  | { name: 'checkout' }
  | { name: 'confirmation'; orderId: string }
  | { name: 'orders' }
  | { name: 'order'; id: string }
  | { name: 'wishlist' };

/** Flows own the whole screen: no tab bar while you are checking out. */
export const isFlow = (r: Route | undefined): boolean => r?.name === 'checkout' || r?.name === 'confirmation';

type NavState = { tab: Tab; stacks: Record<Tab, Route[]> };

const EMPTY: Record<Tab, Route[]> = { home: [], search: [], bag: [], account: [] };

export const DEFAULT_SEARCH: SearchState = { query: '', categories: [], maxPrice: PRICE_CEILING, sort: 'featured' };

type NavValue = {
  tab: Tab;
  /** Top of the current stack, or undefined on the tab's root screen. */
  route: Route | undefined;
  depth: number;
  push: (r: Route) => void;
  back: () => void;
  /** Tap a tab: switch to it, or pop it to its root when it is already active. */
  selectTab: (t: Tab) => void;
  /** Jump to a tab with a given stack (after checkout: the order inside Account). */
  goTo: (t: Tab, stack?: Route[]) => void;
  /** Replace the top of the current stack (checkout → confirmation). */
  replace: (r: Route) => void;
  search: SearchState;
  setSearch: (patch: Partial<SearchState>) => void;
  /** Open Search with one category picked (Home's chips). */
  browse: (category?: CategoryId) => void;
};

const NavContext = createContext<NavValue | null>(null);

export const NavProvider = ({ children, initialTab = 'home' }: { children: ReactNode; initialTab?: Tab }) => {
  const [state, setState] = useState<NavState>({ tab: initialTab, stacks: EMPTY });
  const [search, setSearchState] = useState<SearchState>(DEFAULT_SEARCH);

  const push = useCallback((r: Route) => setState((s) => ({ ...s, stacks: { ...s.stacks, [s.tab]: [...s.stacks[s.tab], r] } })), []);
  const back = useCallback(() => setState((s) => ({ ...s, stacks: { ...s.stacks, [s.tab]: s.stacks[s.tab].slice(0, -1) } })), []);
  const replace = useCallback((r: Route) => setState((s) => ({ ...s, stacks: { ...s.stacks, [s.tab]: [...s.stacks[s.tab].slice(0, -1), r] } })), []);
  const selectTab = useCallback(
    (t: Tab) => setState((s) => (s.tab === t ? { ...s, stacks: { ...s.stacks, [t]: [] } } : { ...s, tab: t })),
    [],
  );
  const goTo = useCallback(
    (t: Tab, stack?: Route[]) =>
      setState((s) => {
        // Leaving a finished flow (the order confirmation) clears it, so the tab does not reopen on it.
        const from = s.stacks[s.tab];
        const stacks = isFlow(from[from.length - 1]) ? { ...s.stacks, [s.tab]: [] } : s.stacks;
        return { tab: t, stacks: stack ? { ...stacks, [t]: stack } : stacks };
      }),
    [],
  );
  const setSearch = useCallback((patch: Partial<SearchState>) => setSearchState((s) => ({ ...s, ...patch })), []);
  const browse = useCallback((category?: CategoryId) => {
    setSearchState({ ...DEFAULT_SEARCH, categories: category ? [category] : [] });
    setState((s) => ({ tab: 'search', stacks: { ...s.stacks, search: [] } }));
  }, []);

  const stack = state.stacks[state.tab];
  const value = useMemo<NavValue>(
    () => ({ tab: state.tab, route: stack[stack.length - 1], depth: stack.length, push, back, selectTab, goTo, replace, search, setSearch, browse }),
    [state.tab, stack, push, back, selectTab, goTo, replace, search, setSearch, browse],
  );
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
};

export const useShopNav = (): NavValue => {
  const v = useContext(NavContext);
  if (!v) throw new Error('useShopNav must be used inside <NavProvider>');
  return v;
};
