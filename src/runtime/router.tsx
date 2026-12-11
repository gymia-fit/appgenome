import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/**
 * Intent router. Views never know where a screen lives: they ask for an
 * intent ("session", "legal") and the active navigation archetype decides
 * how to present it (tab, pushed page, full-screen flow). Deep links and
 * notifications would carry intent ids, not routes, for the same reason.
 */

export type Route = { intent: string; params?: Record<string, string> };

export type Nav = {
  route: Route;
  canGoBack: boolean;
  go: (intent: string, params?: Record<string, string>) => void;
  /** Switch to a top-level destination, clearing the stack. */
  switchTo: (intent: string) => void;
  back: () => void;
};

const NavContext = createContext<Nav | null>(null);

export const NavProvider = ({ initial, children }: { initial: string; children: ReactNode }) => {
  const [stack, setStack] = useState<Route[]>([{ intent: initial }]);
  const go = useCallback((intent: string, params?: Record<string, string>) => setStack((s) => [...s, { intent, params }]), []);
  const switchTo = useCallback((intent: string) => setStack([{ intent }]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const value = useMemo<Nav>(
    () => ({ route: stack[stack.length - 1]!, canGoBack: stack.length > 1, go, switchTo, back }),
    [stack, go, switchTo, back],
  );
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
};

export const useNav = (): Nav => {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav must be used inside <NavProvider>');
  return nav;
};
