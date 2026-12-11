import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { BackButton, Brandmark, CurrentScreen, labelOf, ProfileButton } from './shared';

/**
 * No tab bar at all. Home is the hub; every other page opens from a
 * full-screen menu and returns to home. Quiet, one thing at a time.
 */
export const HubHome = () => {
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const atHome = nav.route.intent === spec.navigation.destinations[0] && !nav.canGoBack;
  const pages = [...spec.navigation.destinations.slice(1), 'profile'].filter((v, i, a) => a.indexOf(v) === i);

  const open = (intent: string) => {
    setMenuOpen(false);
    nav.switchTo(spec.navigation.destinations[0]!);
    nav.go(intent);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.gap(5), paddingVertical: theme.gap(4) }}>
        {atHome ? <Brandmark size={34} /> : <BackButton label={labelOf(spec.navigation.destinations[0]!)} />}
        <View style={{ flexDirection: 'row', gap: theme.gap(2), alignItems: 'center' }}>
          {atHome ? <ProfileButton /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            onPress={() => setMenuOpen(true)}
            style={{ minHeight: theme.system.size.touch, paddingHorizontal: theme.gap(4), borderRadius: 999, backgroundColor: theme.colors.surfaceAlt, justifyContent: 'center' }}
          >
            <Txt style={{ fontWeight: '700' }}>Menu</Txt>
          </Pressable>
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {menuOpen ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.colors.bg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: theme.gap(5) }}>
            <Brandmark size={34} />
            <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => setMenuOpen(false)} style={{ minHeight: theme.system.size.touch, justifyContent: 'center' }}>
              <Txt style={{ fontWeight: '700' }}>Close</Txt>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: theme.gap(6), gap: theme.gap(5) }}>
            <Pressable accessibilityRole="link" onPress={() => { setMenuOpen(false); nav.switchTo(spec.navigation.destinations[0]!); }}>
              <Txt variant="display">{labelOf(spec.navigation.destinations[0]!)}</Txt>
            </Pressable>
            {pages.map((intent) => (
              <Pressable key={intent} accessibilityRole="link" onPress={() => open(intent)}>
                <Txt variant="display" color={theme.colors.textMuted}>{labelOf(intent)}</Txt>
              </Pressable>
            ))}
            <Txt muted style={{ marginTop: theme.gap(6) }}>{spec.brand.tagline}</Txt>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};
