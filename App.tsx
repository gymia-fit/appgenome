import { Platform, View } from 'react-native';
import { APPS, APP_IDS } from './src/apps';
import { AppRuntime } from './src/runtime/AppRuntime';
import { Studio } from './src/studio/Studio';

/**
 * Web:    /            -> studio (all apps side by side + chat editing)
 *         /?app=<id>   -> that app full screen
 * Native: EXPO_PUBLIC_APP=<id> picks the app a binary ships (one per gym).
 */
const selectedApp = (): string | null => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('app');
  }
  return process.env.EXPO_PUBLIC_APP ?? APP_IDS[0] ?? null;
};

export const App = () => {
  const id = selectedApp();
  const entry = id ? APPS[id] : undefined;
  if (!entry) return <Studio />;
  return (
    <View style={{ flex: 1 }}>
      <AppRuntime spec={entry.spec} logo={entry.logo} photo={entry.photo} />
    </View>
  );
};
