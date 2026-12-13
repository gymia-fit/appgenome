import { View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Fab } from '../ui/extended';
import { Icon, namedIcon, Pressy } from '../ui/kit';
import { Brandmark, DestinationsMenu, InlineAction, RoutedBackButton, useLabelOf, ProfileButton, TabBar, TopBar, useIsFlow, useLargeTitle, useWideWeb } from './shared';
import { CurrentScreen } from './current';

/**
 * Bottom tab bar. Destinations are tabs; flows (the workout session) take the
 * whole screen; details push with a back bar. The main action: a plain glyph
 * in the top bar where the FAB stays in place (iOS), a FAB floating above the
 * tabs on Android (a tab bar holds destinations only), a raised centre button
 * in the bar on the web. On a wide web window the tabs become a side menu.
 */
export const TabsBottom = () => {
  const labelOf = useLabelOf();
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const { destinations, primaryAction } = spec.navigation;
  const isTab = destinations.includes(nav.route.intent) && !nav.canGoBack;
  const isFlow = useIsFlow();
  const [wide, onLayout] = useWideWeb();
  const title = useLargeTitle(isTab);
  const inline = wide || theme.genes.fab?.place === 'inline';
  const docked = !inline && theme.platform === 'web';
  const start = () => primaryAction && nav.go(primaryAction);

  return (
    <View onLayout={onLayout} style={{ flex: 1, flexDirection: wide && !isFlow ? 'row' : 'column', backgroundColor: theme.colors.bg }}>
      {wide && !isFlow ? <DestinationsMenu destinations={destinations} current={nav.canGoBack ? '' : nav.route.intent} onPick={(id) => nav.switchTo(id)} /> : null}
      <View style={{ flex: 1 }}>
        {!isFlow ? (
          <TopBar
            leading={isTab ? <Brandmark /> : <RoutedBackButton />}
            title={title}
            trailing={
              <>
                {inline && primaryAction && isTab ? <InlineAction label="Start workout" onPress={start} /> : null}
                {!destinations.includes('profile') && nav.route.intent !== 'profile' ? <ProfileButton /> : null}
              </>
            }
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <CurrentScreen />
          {!inline && !docked && primaryAction && isTab ? (
            <View pointerEvents="box-none" style={{ position: 'absolute', end: theme.ui.space.gutter, bottom: theme.ui.space.gutter, zIndex: theme.ui.z.overlay }}>
              <Fab icon="session" label="Start workout" onPress={start} />
            </View>
          ) : null}
        </View>
        {isTab && !wide ? (
          <TabBar
            items={destinations.map((id) => ({ id, label: labelOf(id), icon: namedIcon(id), active: nav.route.intent === id && !nav.canGoBack, onPress: () => nav.switchTo(id) }))}
            center={
              primaryAction && docked ? (
                <Pressy
                  accessibilityLabel="Start workout"
                  onPress={start}
                  // The one primary action: the button gene's shape, lifted by the fab-clearance rule, the accent glow.
                  style={{
                    width: theme.ui.fab,
                    height: theme.ui.fab,
                    marginTop: theme.ui.fabLift,
                    marginHorizontal: theme.ui.space.tight,
                    borderRadius: theme.genes.button?.shape === 'square' ? theme.system.radius.md : theme.ui.fab / 2,
                    backgroundColor: theme.colors.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...theme.lift('glow'),
                  }}
                >
                  <Icon name="session" size="lg" color={theme.colors.onAccent} />
                </Pressy>
              ) : null
            }
          />
        ) : null}
      </View>
    </View>
  );
};
