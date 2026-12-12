import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { createDesignRegistry, DesignRegistryContext } from './design-registry';

/** AppgenomeProvider's `designCheck`: on by default in development, `false` to switch it off, or the rules to skip. */
export type DesignCheckOption = boolean | { ignore?: readonly string[]; minText?: number };

type CheckProps = { ignore?: readonly string[]; minText?: number };

/**
 * The overlay is loaded only in development: in a production bundle __DEV__ is
 * false, Metro folds the branch away and the module (and auditDom) never ships.
 */
const Check: ComponentType<CheckProps> | null = __DEV__ && Platform.OS === 'web' ? (require('./DesignCheck') as typeof import('./DesignCheck')).DesignCheck : null;

/** True under an outer check: nested providers (a preview inside an app) do not start a second one. */
const Active = createContext(false);

/**
 * Runs the design check around an app in development: the DOM overlay on the
 * web, console warnings from the React tree on native. Renders only its
 * children in production, when switched off, or under another check.
 */
export const DesignCheckHost = ({ option = true, children }: { option?: DesignCheckOption; children: ReactNode }) => {
  const nested = useContext(Active);
  const on = __DEV__ && option !== false && !nested;
  const settings: CheckProps = typeof option === 'object' ? option : {};
  const ignoreKey = (settings.ignore ?? []).join(' ');
  const registry = useMemo(() => (on && Platform.OS !== 'web' ? createDesignRegistry({ ignore: ignoreKey ? ignoreKey.split(' ') : [] }) : null), [on, ignoreKey]);
  if (!on) return <>{children}</>;
  if (Check) {
    return (
      <Active.Provider value>
        {children}
        <Check ignore={settings.ignore} minText={settings.minText} />
      </Active.Provider>
    );
  }
  return (
    <Active.Provider value>
      <DesignRegistryContext.Provider value={registry}>{children}</DesignRegistryContext.Provider>
    </Active.Provider>
  );
};
