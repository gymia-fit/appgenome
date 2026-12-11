import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { IconButton, IconTile, Pressy } from '../ui/kit';
import { BackButton, Brandmark, CurrentScreen, labelOf, ProfileButton, TopBar } from './shared';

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
      <TopBar
        leading={atHome ? <Brandmark size={32} /> : <BackButton label={labelOf(spec.navigation.destinations[0]!)} />}
        trailing={
          <>
            {atHome ? <ProfileButton /> : null}
            <IconButton icon="menu" label="Open menu" tone="filled" onPress={() => setMenuOpen(true)} />
          </>
        }
      />
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {menuOpen ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.colors.bg }}>
          <TopBar leading={<Brandmark size={32} />} trailing={<IconButton icon="close" label="Close menu" tone="filled" onPress={() => setMenuOpen(false)} />} />
          <ScrollView contentContainerStyle={{ padding: theme.gap(4), gap: theme.gap(2) }}>
            {[spec.navigation.destinations[0]!, ...pages].map((intent, i) => (
              <Pressy
                key={intent}
                accessibilityRole="link"
                accessibilityLabel={labelOf(intent)}
                onPress={() => (i === 0 ? (setMenuOpen(false), nav.switchTo(intent)) : open(intent))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: theme.gap(4), padding: theme.gap(3), borderRadius: theme.system.radius.lg, backgroundColor: nav.route.intent === intent ? theme.colors.accentSoft : 'transparent' }}
              >
                <IconTile icon={intent} size={48} tone={nav.route.intent === intent ? 'accent' : 'soft'} />
                <Txt variant="title" style={{ fontSize: 22, lineHeight: 28 }}>{labelOf(intent)}</Txt>
              </Pressy>
            ))}
            <Txt muted style={{ marginTop: theme.gap(6), paddingHorizontal: theme.gap(3) }}>{spec.brand.tagline}</Txt>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};
