import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { BackButton, Brandmark, CurrentScreen, GLYPHS, labelOf, ProfileButton } from './shared';

/**
 * For feature-rich apps: four fixed tabs, and a "More" sheet holding every
 * other destination as a grid of tiles. Holds up to ten destinations.
 */
export const TabsMore = () => {
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const { destinations } = spec.navigation;
  const pinned = destinations.slice(0, 4);
  const rest = destinations.slice(4);
  const atRoot = !nav.canGoBack;
  const isTab = destinations.includes(nav.route.intent) && atRoot;
  const inMore = rest.includes(nav.route.intent) && atRoot;
  const isFlow = nav.route.intent === 'session';

  const tab = (intent: string, active: boolean, onPress: () => void, glyph = GLYPHS[intent] ?? '•', label = labelOf(intent)) => (
    <Pressable
      key={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', paddingVertical: theme.gap(2), gap: 2, minHeight: 52 }}
    >
      <Txt color={active ? theme.colors.accent : theme.colors.textMuted} style={{ fontSize: 18 }}>{glyph}</Txt>
      <Txt variant="label" color={active ? theme.colors.accent : theme.colors.textMuted} style={{ fontSize: 10 }}>{label}</Txt>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {!isFlow ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.gap(4), paddingVertical: theme.gap(2.5), borderBottomWidth: theme.borderWidth, borderColor: theme.colors.border }}>
          {isTab ? <Brandmark size={26} /> : <BackButton />}
          {!destinations.includes('profile') && atRoot ? <ProfileButton /> : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {moreOpen ? (
        <Pressable accessibilityLabel="Close more" onPress={() => setMoreOpen(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0008', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: theme.radius + 10, borderTopRightRadius: theme.radius + 10, padding: theme.gap(4), paddingBottom: theme.gap(20), gap: theme.gap(3) }}>
            <Txt variant="label">More</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.gap(2) }}>
              {rest.map((intent) => (
                <Pressable
                  key={intent}
                  accessibilityRole="button"
                  onPress={() => { setMoreOpen(false); nav.switchTo(intent); }}
                  style={{ width: '31.5%', aspectRatio: 1.1, borderRadius: theme.radius, backgroundColor: nav.route.intent === intent ? theme.colors.accentSoft : theme.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', gap: theme.gap(1) }}
                >
                  <Txt style={{ fontSize: 22 }}>{GLYPHS[intent] ?? '•'}</Txt>
                  <Txt variant="label">{labelOf(intent)}</Txt>
                </Pressable>
              ))}
            </View>
          </View>
        </Pressable>
      ) : null}
      {(isTab || moreOpen) && !isFlow ? (
        <View style={{ flexDirection: 'row', backgroundColor: theme.colors.surface, borderTopWidth: Math.max(1, theme.borderWidth), borderColor: theme.colors.border }}>
          {pinned.map((intent) => tab(intent, nav.route.intent === intent && atRoot && !moreOpen, () => { setMoreOpen(false); nav.switchTo(intent); }))}
          {rest.length > 0 ? tab('more', moreOpen || inMore, () => setMoreOpen((o) => !o), '⋯', 'More') : null}
        </View>
      ) : null}
    </View>
  );
};
