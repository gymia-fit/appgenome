import { useContext, useMemo, type ReactNode } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { RuleScopeContext } from './design-registry';

/** Takes no room of its own on the web: its children lay out as if it were not there. */
const CONTENTS = { display: 'contents' } as unknown as ViewStyle;

/**
 * Loosens design rules for one part of the screen, with a reason: a comparison
 * that shows two main buttons on purpose, a dense admin table. It can only
 * loosen what the app's rules leave unlocked, and an accessibility rule only
 * with a reason; anything refused is reported in the design check.
 *
 * `screen` marks the part as a screen of its own (a preview phone): it counts
 * its own main button. On the web it renders the data attributes the DOM audit
 * reads (data-design-ignore, data-design-reason, data-design-scope); on native
 * the tree rules read it from context.
 */
export const RuleScope = ({ rules, reason, screen, children }: { rules?: Readonly<Record<string, 'off'>>; reason?: string; screen?: boolean; children: ReactNode }) => {
  const outer = useContext(RuleScopeContext);
  const ids = Object.keys(rules ?? {});
  const idsKey = ids.join(' ');
  const value = useMemo(() => (idsKey ? { ...outer, ...Object.fromEntries(idsKey.split(' ').map((id) => [id, reason ?? ''])) } : outer), [outer, idsKey, reason]);
  const inner = <RuleScopeContext.Provider value={value}>{children}</RuleScopeContext.Provider>;
  if (Platform.OS !== 'web' || (!idsKey && !screen)) return inner;
  const data: Record<string, string> = {};
  if (idsKey) data.designIgnore = idsKey;
  if (idsKey && reason) data.designReason = reason;
  if (screen) data.designScope = '';
  return (
    <View {...{ dataSet: data }} style={CONTENTS}>
      {inner}
    </View>
  );
};
