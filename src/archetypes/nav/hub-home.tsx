import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { IconButton, IconTile, namedIcon, Pressy } from '../ui/kit';
import { Brandmark, RoutedBackButton, useLabelOf, ProfileButton, TopBar, useIsFlow } from './shared';
import { CurrentScreen } from './current';

/**
 * No tab bar at all. Home is the hub; every other page opens from a
 * full-screen menu and returns to home. Quiet, one thing at a time.
 */
export const HubHome = () => {
  const labelOf = useLabelOf();
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const atHome = nav.route.intent === spec.navigation.destinations[0] && !nav.canGoBack;
  const isFlow = useIsFlow();
  const pages = [...spec.navigation.destinations.slice(1), 'profile'].filter((v, i, a) => a.indexOf(v) === i);

  const open = (intent: string) => {
    setMenuOpen(false);
    nav.switchTo(spec.navigation.destinations[0]!);
    nav.go(intent);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {isFlow ? null : (
        <TopBar
          leading={atHome ? <Brandmark /> : <RoutedBackButton label={labelOf(spec.navigation.destinations[0]!)} />}
          trailing={
            <>
              {atHome ? <ProfileButton /> : null}
              <IconButton icon="menu" label="Open menu" tone="filled" onPress={() => setMenuOpen(true)} />
            </>
          }
        />
      )}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {menuOpen ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.colors.bg }}>
          <TopBar leading={<Brandmark />} trailing={<IconButton icon="close" label="Close menu" tone="filled" onPress={() => setMenuOpen(false)} />} />
          <ScrollView contentContainerStyle={{ padding: theme.ui.space.inset, gap: theme.ui.space.inline }}>
            {[spec.navigation.destinations[0]!, ...pages].map((intent, i) => (
              <Pressy
                key={intent}
                accessibilityRole="link"
                accessibilityLabel={labelOf(intent)}
                onPress={() => (i === 0 ? (setMenuOpen(false), nav.switchTo(intent)) : open(intent))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inset, padding: theme.ui.space.stack, borderRadius: theme.system.radius.lg, backgroundColor: nav.route.intent === intent ? theme.colors.brandContainer : 'transparent' }}
              >
                <IconTile icon={namedIcon(intent)} tone={nav.route.intent === intent ? 'accent' : 'soft'} />
                <Txt variant="title">{labelOf(intent)}</Txt>
              </Pressy>
            ))}
            <Txt muted style={{ marginTop: theme.ui.space.section, paddingHorizontal: theme.ui.space.stack }}>{spec.brand.tagline}</Txt>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};
