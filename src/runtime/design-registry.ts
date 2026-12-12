import { createContext, useContext, useEffect } from 'react';
import { DESIGN_RULES } from './design-audit';

/**
 * The design check without a DOM (iOS, Android): Buttons report their kind from
 * the React tree, and more than one main (primary) button in one screen is
 * warned about in the console, once per set of labels. A screen is a Page or an
 * open Sheet / Dialog (DesignScope); anything outside one counts as one screen.
 * The web uses the rendered layout instead (auditDom), which sees what is on screen.
 */

export type DesignRegistry = {
  /** Registers a main button in a screen; returns the unregister. */
  add: (scope: object | null, label: string) => () => void;
};

/** Set by the provider in development on native; null everywhere else (no work in production). */
export const DesignRegistryContext = createContext<DesignRegistry | null>(null);

/** The screen a component renders in: provided by Page and by overlays. */
export const DesignScope = createContext<object | null>(null);

/** Used by Button: reports a primary button to the registry, if there is one. */
export const useDesignKind = (kind: string, label: string): void => {
  const registry = useContext(DesignRegistryContext);
  const scope = useContext(DesignScope);
  useEffect(() => (registry && kind === 'primary' ? registry.add(scope, label) : undefined), [registry, scope, kind, label]);
};

export const createDesignRegistry = ({
  warn = (message: string) => console.warn(message),
  ignore = [],
  delay = 400,
}: { warn?: (message: string) => void; ignore?: readonly string[]; delay?: number } = {}): DesignRegistry => {
  const screens = new Map<object | null, Map<symbol, string>>();
  const warned = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const check = () => {
    timer = null;
    if (ignore.includes('one-primary')) return;
    for (const buttons of screens.values()) {
      const labels = [...buttons.values()];
      if (labels.length < 2) continue;
      const key = `one-primary:${[...labels].sort().join('|')}`;
      if (warned.has(key)) continue;
      warned.add(key);
      warn(`appgenome design check [one-primary]: ${labels.length} main buttons on one screen: ${labels.map((l) => `'${l}'`).join(', ')}. ${DESIGN_RULES['one-primary'].fix}`);
    }
  };
  return {
    add: (scope, label) => {
      const token = Symbol(label);
      const buttons = screens.get(scope) ?? new Map<symbol, string>();
      screens.set(scope, buttons);
      buttons.set(token, label);
      // Let the screen finish mounting before counting.
      if (!timer) timer = setTimeout(check, delay);
      return () => {
        buttons.delete(token);
        if (buttons.size === 0) screens.delete(scope);
      };
    },
  };
};
