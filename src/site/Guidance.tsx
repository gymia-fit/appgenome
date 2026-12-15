import { View } from 'react-native';
import { COMPONENT_DOCS } from '../docs/content';
import { COMPONENT_GUIDANCE } from '../docs/guidance';
import { Block, Link, openUrl, T, usePageWidth, useSite } from './chrome';

/** The docs page of the component an export belongs to, if it has one. */
const pageOf = (exportName: string): string | undefined => Object.entries(COMPONENT_DOCS).find(([, d]) => d.exports.includes(exportName))?.[0];

/** Where a rule comes from, by its site's name. */
const sourceName = (url: string): string => {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host.startsWith('m3.material') || host.startsWith('material')) return 'Material 3';
  if (host === 'developer.apple.com') return 'Apple HIG';
  if (host === 'nngroup.com') return 'NN/g';
  if (host === 'w3.org') return 'WCAG';
  return host;
};

/** Text with `code` bits drawn in the code font (the rules name props and values). */
const Inline = ({ text }: { text: string }) => (
  <T role="body">
    {text.split('`').map((part, i) => (i % 2 ? <T key={i} role="body" mono>{part}</T> : part))}
  </T>
);

/**
 * "How to use it": when to reach for the component, when not, and its rules,
 * each with its source and, when a check enforces it, the check's name.
 */
export const GuidanceBlock = ({ id, onOpen }: { id: string; onOpen: (page: string) => void }) => {
  const g = COMPONENT_GUIDANCE[id];
  const { theme, C } = useSite();
  const { measure } = usePageWidth();
  if (!g) return null;
  const sp = theme.ui.space;
  return (
    <Block title="How to use it">
      <View style={{ gap: sp.stack, maxWidth: measure }}>
        <View style={{ gap: sp.hairline }}>
          <T role="body" bold>Use it</T>
          <Inline text={g.use} />
        </View>
        <View style={{ gap: sp.hairline }}>
          <T role="body" bold>Not for</T>
          <Inline text={g.avoid} />
        </View>
        {g.instead.length > 0 ? (
          <View style={{ gap: sp.inline }}>
            <T role="body" bold>Use instead</T>
            {g.instead.map((i) => {
              const page = pageOf(i.component);
              return (
                <View key={i.component} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: sp.inline }}>
                  {page && page !== id ? <Link label={i.component} role="body" onPress={() => onOpen(page)} /> : <T role="body" mono>{i.component}</T>}
                  <T role="body" muted>{`when ${i.when}`}</T>
                </View>
              );
            })}
          </View>
        ) : null}
        <View accessibilityRole="list" style={{ gap: sp.stack }}>
          <T role="body" bold>Rules</T>
          {g.rules.map((r) => (
            <View key={r.text} accessibilityRole="none" style={{ flexDirection: 'row', gap: sp.inline, borderLeftWidth: theme.system.border.width * 3, borderLeftColor: r.kind === 'do' ? C.accent : C.bad, paddingLeft: sp.inline }}>
              <View style={{ flex: 1, gap: sp.hairline }}>
                <T role="caption" bold color={r.kind === 'do' ? C.accent : C.bad}>{r.kind === 'do' ? 'Do' : "Don't"}</T>
                <Inline text={r.text} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.stack }}>
                  <Link label={sourceName(r.source)} onPress={() => openUrl(r.source)} />
                  {r.checkedBy ? <T role="caption" muted>{`Checked automatically: ${r.checkedBy}`}</T> : null}
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    </Block>
  );
};
