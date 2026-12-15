import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';

/** Takes no room of its own on the web: its children lay out as if it were not there. */
const CONTENTS = { display: 'contents' } as unknown as ViewStyle;

/**
 * The inspector is loaded only in development on the web: in a production
 * bundle __DEV__ is false, Metro folds the branch away and it never ships.
 */
const Inspector: ComponentType | null = __DEV__ && Platform.OS === 'web' ? (require('./Tune') as typeof import('./Tune')).TuneInspector : null;

/** True under an outer host: one inspector per page, however many providers. */
const Active = createContext(false);

/**
 * Dev mode around one provider's app: marks its part of the page with the
 * app's tuning key (data-ag-tune), so the inspector knows which brand a
 * hovered component belongs to, and mounts the inspector once, at the
 * outermost provider. Renders only its children when switched off.
 */
export const TuneHost = ({ enabled, tuneKey, children }: { enabled: boolean; tuneKey: string; children: ReactNode }) => {
  const nested = useContext(Active);
  if (!enabled) return <>{children}</>;
  return (
    <Active.Provider value>
      <View {...{ dataSet: { agTune: tuneKey } }} style={CONTENTS}>
        {children}
      </View>
      {!nested && Inspector ? <Inspector /> : null}
    </Active.Provider>
  );
};
