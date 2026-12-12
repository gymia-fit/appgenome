import { View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Icon, namedIcon, Pressy } from '../ui/kit';
import { Brandmark, RoutedBackButton, labelOf, ProfileButton, TabBar, TopBar, useIsFlow } from './shared';
import { CurrentScreen } from './current';

/**
 * Bottom tab bar with a raised centre action. Destinations are tabs; flows
 * (the workout session) take the whole screen; details push with a back bar.
 */
export const TabsBottom = () => {
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const { destinations, primaryAction } = spec.navigation;
  const isTab = destinations.includes(nav.route.intent) && !nav.canGoBack;
  const isFlow = useIsFlow();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {!isFlow ? (
        <TopBar
          leading={isTab ? <Brandmark /> : <RoutedBackButton />}
          trailing={!destinations.includes('profile') && nav.route.intent !== 'profile' ? <ProfileButton /> : null}
        />
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {isTab ? (
        <TabBar
          items={destinations.map((id) => ({ id, label: labelOf(id), icon: namedIcon(id), active: nav.route.intent === id && !nav.canGoBack, onPress: () => nav.switchTo(id) }))}
          center={
            primaryAction ? (
              <Pressy
                accessibilityLabel="Start workout"
                onPress={() => nav.go(primaryAction)}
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
  );
};
