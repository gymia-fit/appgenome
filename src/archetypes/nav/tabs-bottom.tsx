import { Pressable, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { BackButton, Brandmark, CurrentScreen, GLYPHS, labelOf, ProfileButton } from './shared';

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
  const half = Math.ceil(destinations.length / 2);

  const tab = (intent: string) => {
    const active = nav.route.intent === intent && !nav.canGoBack;
    return (
      <Pressable
        key={intent}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={labelOf(intent)}
        onPress={() => nav.switchTo(intent)}
        style={{ flex: 1, alignItems: 'center', paddingVertical: theme.gap(2), gap: 2, minHeight: 52 }}
      >
        <Txt color={active ? theme.colors.accent : theme.colors.textMuted} style={{ fontSize: 18 }}>{GLYPHS[intent] ?? '•'}</Txt>
        <Txt variant="label" color={active ? theme.colors.accent : theme.colors.textMuted} style={{ fontSize: 10 }}>{labelOf(intent)}</Txt>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {!isFlow ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.gap(4), paddingVertical: theme.gap(3), borderBottomWidth: theme.borderWidth, borderColor: theme.colors.border }}>
          {isTab ? <Brandmark /> : <BackButton />}
          {!destinations.includes('profile') && nav.route.intent !== 'profile' ? <ProfileButton /> : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
      {isTab ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, borderTopWidth: Math.max(1, theme.borderWidth), borderColor: theme.colors.border, paddingHorizontal: theme.gap(1) }}>
          {destinations.slice(0, half).map(tab)}
          {primaryAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start workout"
              onPress={() => nav.go(primaryAction)}
              style={{ width: 60, height: 60, marginTop: -26, borderRadius: Math.min(30, theme.radius + 14), backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: theme.colors.bg }}
            >
              <Txt color={theme.colors.onAccent} style={{ fontSize: 22, fontWeight: '900' }}>▶</Txt>
            </Pressable>
          ) : null}
          {destinations.slice(half).map(tab)}
        </View>
      ) : null}
    </View>
  );
};
