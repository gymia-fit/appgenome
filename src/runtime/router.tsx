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
  /** Stack depth (1 = a top-level destination); transitions push deeper and fade across. */
  depth: number;
  canGoBack: boolean;
  go: (intent: string, params?: Record<string, string>) => void;
  /** Switch to a top-level destination, clearing the stack. */
  switchTo: (intent: string) => void;
  back: () => void;
};

export type NavActions = Pick<Nav, 'go' | 'switchTo' | 'back'>;

const NavContext = createContext<Nav | null>(null);
/** The actions alone never change, so buttons that only navigate do not re-render on every move. */
const NavActionsContext = createContext<NavActions | null>(null);

export const NavProvider = ({
  initial,
  open,
  openParams,
  roots = [],
  children,
}: {
  initial: string;
  /** Deep link: a root opens as its own tab, any other screen is pushed over `initial`. */
  open?: string;
  openParams?: Record<string, string>;
  roots?: readonly string[];
  children: ReactNode;
}) => {
  const [stack, setStack] = useState<Route[]>(() =>
    !open || open === initial ? [{ intent: initial }] : roots.includes(open) ? [{ intent: open }] : [{ intent: initial }, { intent: open, params: openParams }],
  );
  const go = useCallback((intent: string, params?: Record<string, string>) => setStack((s) => [...s, { intent, params }]), []);
  const switchTo = useCallback((intent: string) => setStack([{ intent }]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const value = useMemo<Nav>(
    () => ({ route: stack[stack.length - 1]!, depth: stack.length, canGoBack: stack.length > 1, go, switchTo, back }),
    [stack, go, switchTo, back],
  );
  const actions = useMemo<NavActions>(() => ({ go, switchTo, back }), [go, switchTo, back]);
  return (
    <NavActionsContext.Provider value={actions}>
      <NavContext.Provider value={value}>{children}</NavContext.Provider>
    </NavActionsContext.Provider>
  );
};

export const useNav = (): Nav => {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav must be used inside <NavProvider>');
  return nav;
};

/** Navigate without subscribing to the current route: use this where a component only calls go/back. */
export const useNavActions = (): NavActions => {
  const nav = useContext(NavActionsContext);
  if (!nav) throw new Error('useNavActions must be used inside <NavProvider>');
  return nav;
};
