import { ScrollView, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Chip } from '../ui/primitives';
import { Brandmark, RoutedBackButton, useLabelOf, ProfileButton, TopBar, useIsFlow, useLargeTitle } from './shared';
import { CurrentScreen } from './current';

/** A scrolling chip rail under the header: playful, social, everything one tap away. */
export const RailTop = () => {
  const labelOf = useLabelOf();
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const atRoot = !nav.canGoBack;
  const isFlow = useIsFlow();
  const title = useLargeTitle(atRoot);
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {isFlow ? null : <TopBar leading={atRoot ? <Brandmark /> : <RoutedBackButton />} title={title} trailing={!spec.navigation.destinations.includes('profile') ? <ProfileButton /> : null} />}
      {atRoot && !isFlow ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: theme.ui.space.inline, padding: theme.ui.space.stack }}>
          {spec.navigation.destinations.map((intent) => (
            <Chip key={intent} label={labelOf(intent)} active={nav.route.intent === intent} onPress={() => nav.switchTo(intent)} />
          ))}
        </ScrollView>
      ) : null}
      <View style={{ flex: 1 }}>
        <CurrentScreen />
      </View>
    </View>
  );
};
