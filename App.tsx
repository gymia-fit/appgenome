import { Platform, View } from 'react-native';
import { ShopApp } from './examples/shop/App';
import { TodoApp } from './examples/todo/App';
import { APPS, APP_IDS } from './src/apps';
import { AppRuntime } from './src/runtime/AppRuntime';
import { Skeleton } from './src/skeleton/Skeleton';
import { Site } from './src/site/Site';

/**
 * Web:    /            -> UI library site: landing, showcase, docs (?p=docs/<page>)
 *         /?app=<id>   -> that app full screen
 *         /?app=<id>&screen=<intent> -> that app opened on one screen (deep link, screen QA)
 *         /?app=<id>&screen=gallery -> every component of that app's genome
 *         /?app=skeleton -> the unstyled business-logic-only app
 *         /?app=todo     -> example: a todo app built on the public library API
 *         /?app=shop     -> example: a shop built on the public library API
 * Native: EXPO_PUBLIC_APP=<id> picks the app a binary ships (one per gym).
 */
const selectedApp = (): string | null => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('app');
  }
  return process.env.EXPO_PUBLIC_APP ?? APP_IDS[0] ?? null;
};

/** ?id=<id> opens a detail page on that item (with ?screen=workout etc.). */
const selectedId = (): Record<string, string> | undefined => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  const id = new URLSearchParams(window.location.search).get('id');
  return id ? { id } : undefined;
};

const selectedScreen = (): string | undefined =>
  Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('screen') ?? undefined : undefined;

export const App = () => {
  const id = selectedApp();
  if (id === 'skeleton') return <Skeleton />;
  if (id === 'todo') return <TodoApp />;
  if (id === 'shop') return <ShopApp />;
  const entry = id ? APPS[id] : undefined;
  if (!entry) return <Site />;
  return (
    <View style={{ flex: 1 }}>
      <AppRuntime spec={entry.spec} logo={entry.logo} photo={entry.photo} initialScreen={selectedScreen()} initialParams={selectedId()} view={selectedScreen() === 'gallery' ? 'gallery' : 'app'} />
    </View>
  );
};
