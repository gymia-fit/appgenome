import { createContext, useContext, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { createDesignRegistry, DesignRegistryContext, type TreeFinding } from './design-registry';
import type { ResolvedRules } from '../rules/types';

/**
 * AppgenomeProvider's `designCheck`: on by default in development, `false` to switch it off.
 * The object form (`{ ignore, minText }`) still works and is read as app rules; prefer the `rules` prop.
 */
export type DesignCheckOption = boolean | { ignore?: readonly string[]; minText?: number };

type CheckProps = { resolved: ResolvedRules; tree: readonly TreeFinding[] };

/**
 * The overlay is loaded only in development: in a production bundle __DEV__ is
 * false, Metro folds the branch away and the module (and auditDom) never ships.
 */
const Check: ComponentType<CheckProps> | null = __DEV__ && Platform.OS === 'web' ? (require('./DesignCheck') as typeof import('./DesignCheck')).DesignCheck : null;

/** True under an outer check: nested providers (a preview inside an app) do not start a second one. */
const Active = createContext(false);

/**
 * Runs the design check around an app in development: the DOM overlay on the
 * web (with the tree rules' findings in it), console errors and warnings from
 * the React tree on native. Renders only its children in production, when
 * switched off, or under another check.
 */
export const DesignCheckHost = ({ option = true, resolved, children }: { option?: DesignCheckOption; resolved: ResolvedRules; children: ReactNode }) => {
  const nested = useContext(Active);
  // Development builds only: a production bundle carries no check at all (__DEV__ folds it away).
  const on = __DEV__ && option !== false && !nested;
  const [tree, setTree] = useState<readonly TreeFinding[]>([]);
  const registry = useMemo(
    () =>
      on
        ? createDesignRegistry({
            resolved,
            web: Platform.OS === 'web',
            onFindings:
              Platform.OS === 'web'
                ? (f) => {
                    (window as { __APPGENOME_TREE__?: readonly TreeFinding[] }).__APPGENOME_TREE__ = f;
                    setTree((was) => (JSON.stringify(was) === JSON.stringify(f) ? was : f));
                  }
                : undefined,
          })
        : null,
    [on, resolved],
  );
  // The screen scripts (npm run design-check) read the app's own rules from the page.
  useEffect(() => {
    if (!on || Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const w = window as { __APPGENOME_RULES__?: ResolvedRules };
    w.__APPGENOME_RULES__ = resolved;
    return () => {
      if (w.__APPGENOME_RULES__ === resolved) delete w.__APPGENOME_RULES__;
    };
  }, [on, resolved]);
  if (!on) return <>{children}</>;
  return (
    <Active.Provider value>
      <DesignRegistryContext.Provider value={registry}>{children}</DesignRegistryContext.Provider>
      {Check ? <Check resolved={resolved} tree={tree} /> : null}
    </Active.Provider>
  );
};
