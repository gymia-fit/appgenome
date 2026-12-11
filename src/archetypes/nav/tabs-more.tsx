import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { IconTile, Pressy } from '../ui/kit';
import { BackButton, Brandmark, CurrentScreen, labelOf, ProfileButton, TabBar, TopBar } from './shared';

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

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {!isFlow ? (
        <TopBar leading={isTab ? <Brandmark size={28} /> : <BackButton />} trailing={!destinations.includes('profile') && atRoot ? <ProfileButton /> : null} />
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {moreOpen ? (
        <Pressable accessibilityLabel="Close more" onPress={() => setMoreOpen(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0009', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => undefined} style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: theme.system.radius.xl + 8, borderTopRightRadius: theme.system.radius.xl + 8, padding: theme.gap(4), paddingTop: theme.gap(2), paddingBottom: theme.gap(24), gap: theme.gap(4) }}>
            <View style={{ alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: theme.colors.border }} />
            <Txt style={{ fontSize: 20, lineHeight: 26, fontWeight: '700' }}>More</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.gap(4) }}>
              {rest.map((intent) => (
                <Pressy
                  key={intent}
                  onPress={() => { setMoreOpen(false); nav.switchTo(intent); }}
                  accessibilityLabel={labelOf(intent)}
                  outer={{ width: '33.33%' }}
                  style={{ alignItems: 'center', gap: theme.gap(2) }}
                >
                  <IconTile icon={intent} size={56} tone={nav.route.intent === intent ? 'accent' : 'soft'} />
                  <Txt style={{ fontSize: 13, lineHeight: 18, fontWeight: '600' }}>{labelOf(intent)}</Txt>
                </Pressy>
              ))}
            </View>
          </Pressable>
        </Pressable>
      ) : null}
      {(isTab || moreOpen) && !isFlow ? (
        <TabBar
          items={[
            ...pinned.map((id) => ({ id, label: labelOf(id), icon: id, active: nav.route.intent === id && atRoot && !moreOpen, onPress: () => { setMoreOpen(false); nav.switchTo(id); } })),
            ...(rest.length > 0 ? [{ id: 'more', label: 'More', icon: 'more', active: moreOpen || inMore, onPress: () => setMoreOpen((o) => !o) }] : []),
          ]}
        />
      ) : null}
    </View>
  );
};
