import { View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Icon, Pressy } from '../ui/kit';
import { BackButton, Brandmark, CurrentScreen, labelOf, ProfileButton, TabBar, TopBar } from './shared';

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
  const isFlow = nav.route.intent === primaryAction;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {!isFlow ? (
        <TopBar
          leading={isTab ? <Brandmark /> : <BackButton />}
          trailing={!destinations.includes('profile') && nav.route.intent !== 'profile' ? <ProfileButton /> : null}
        />
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {isTab ? (
        <TabBar
          items={destinations.map((id) => ({ id, label: labelOf(id), icon: id, active: nav.route.intent === id && !nav.canGoBack, onPress: () => nav.switchTo(id) }))}
          center={
            primaryAction ? (
              <Pressy
                accessibilityLabel="Start workout"
                onPress={() => nav.go(primaryAction)}
                style={{ width: 52, height: 52, marginTop: -14, marginHorizontal: theme.gap(1), borderRadius: Math.min(28, theme.radius + 12), backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center', shadowColor: theme.colors.accent, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}
              >
                <Icon name="session" size={24} color={theme.colors.onAccent} strokeWidth={2.5} />
              </Pressy>
            ) : null
          }
        />
      ) : null}
    </View>
  );
};
