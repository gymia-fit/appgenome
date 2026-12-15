import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { IconTile, namedIcon, Pressy } from '../ui/kit';
import { Brandmark, DestinationsMenu, RoutedBackButton, useLabelOf, ProfileButton, TabBar, TopBar, useIsFlow, useLargeTitle, useWideWeb } from './shared';
import { CurrentScreen } from './current';

/**
 * For feature-rich apps: four fixed tabs, and a "More" sheet holding every
 * other destination as a grid of tiles. Holds up to ten destinations.
 */
export const TabsMore = () => {
  const labelOf = useLabelOf();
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
  const isFlow = useIsFlow();
  const [wide, onLayout] = useWideWeb();
  const title = useLargeTitle(isTab || inMore);

  // A wide web window lists every destination in a side menu: no tab bar and no More sheet.
  if (wide && !isFlow)
    return (
      <View onLayout={onLayout} style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.colors.bg }}>
        <DestinationsMenu destinations={destinations} current={atRoot ? nav.route.intent : ''} onPick={(id) => nav.switchTo(id)} />
        <View style={{ flex: 1 }}>
          <TopBar leading={atRoot ? <Brandmark /> : <RoutedBackButton />} title={title} trailing={!destinations.includes('profile') && atRoot ? <ProfileButton /> : null} />
          <View style={{ flex: 1 }}>
            <CurrentScreen />
          </View>
        </View>
      </View>
    );

  return (
    <View onLayout={onLayout} style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {!isFlow ? (
        <TopBar leading={isTab ? <Brandmark /> : <RoutedBackButton />} title={title} trailing={!destinations.includes('profile') && atRoot ? <ProfileButton /> : null} />
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {moreOpen ? (
        <Pressable accessibilityLabel="Close more" onPress={() => setMoreOpen(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.ui.overlay, justifyContent: 'flex-end', zIndex: theme.ui.z.overlay }}>
          <Pressable onPress={() => undefined} style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: theme.system.radius.xl, borderTopRightRadius: theme.system.radius.xl, padding: theme.ui.space.gutter, paddingTop: theme.ui.space.inline, paddingBottom: theme.ui.space.pageEnd, gap: theme.ui.space.inset }}>
            <View style={{ alignSelf: 'center', width: theme.ui.sheetHandle.width, height: theme.ui.sheetHandle.height, borderRadius: theme.ui.sheetHandle.height / 2, backgroundColor: theme.colors.outline }} />
            <Txt variant="title">More</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.ui.space.inset }}>
              {rest.map((intent) => (
                <Pressy
                  key={intent}
                  onPress={() => { setMoreOpen(false); nav.switchTo(intent); }}
                  accessibilityLabel={labelOf(intent)}
                  outer={{ width: '33.33%' }}
                  style={{ alignItems: 'center', gap: theme.ui.space.inline }}
                >
                  <IconTile icon={namedIcon(intent)} large tone={nav.route.intent === intent ? 'accent' : 'soft'} />
                  <Txt variant="caption" color={theme.colors.onSurface} style={{ fontWeight: theme.ui.weight.strong }}>{labelOf(intent)}</Txt>
                </Pressy>
              ))}
            </View>
          </Pressable>
        </Pressable>
      ) : null}
      {(isTab || moreOpen) && !isFlow ? (
        <TabBar
          items={[
            ...pinned.map((id) => ({ id, label: labelOf(id), icon: namedIcon(id), active: nav.route.intent === id && atRoot && !moreOpen, onPress: () => { setMoreOpen(false); nav.switchTo(id); } })),
            ...(rest.length > 0 ? [{ id: 'more', label: 'More', icon: 'more' as const, active: moreOpen || inMore, onPress: () => setMoreOpen((o) => !o) }] : []),
          ]}
        />
      ) : null}
    </View>
  );
};
