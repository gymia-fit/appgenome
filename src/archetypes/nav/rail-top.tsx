import { ScrollView, View } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Chip } from '../ui/primitives';
import { BackButton, Brandmark, CurrentScreen, labelOf, ProfileButton } from './shared';

/** A scrolling chip rail under the header: playful, social, everything one tap away. */
export const RailTop = () => {
  const { spec } = useApp();
  const nav = useNav();
  const theme = useTheme();
  const atRoot = !nav.canGoBack;
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.gap(4), paddingTop: theme.gap(3) }}>
        {atRoot ? <Brandmark /> : <BackButton />}
        {!spec.navigation.destinations.includes('profile') ? <ProfileButton /> : null}
      </View>
      {atRoot ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: theme.gap(2), padding: theme.gap(3) }}>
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
