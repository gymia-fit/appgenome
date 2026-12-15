import { Platform } from 'react-native';
import { MarketingApp } from './examples/marketing/App';
import { PromoApp } from './examples/promo/App';
import { ShopApp } from './examples/shop/App';
import { TodoApp } from './examples/todo/App';
import { Skeleton } from './src/skeleton/Skeleton';
import { Site } from './src/site/Site';

/**
 * Web:    /               -> UI library site: landing, showcase, docs (?p=docs/<page>)
 *         /?app=todo      -> example: a todo app built on the public library API
 *         /?app=shop      -> example: a shop built on the public library API
 *         /?app=skeleton  -> the unstyled business-logic-only app
 *         /?app=marketing -> example: the marketing surface of a brand (same spec, its own story)
 *         /?app=promo     -> example: store screenshots and social posts for the shop (PromoFrame)
 * Native: EXPO_PUBLIC_APP=<todo|shop|skeleton> picks the app a binary ships (todo by default).
 */
const selectedApp = (): string | null => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('app');
  }
  return process.env.EXPO_PUBLIC_APP ?? 'todo';
};

export const App = () => {
  const id = selectedApp();
  if (id === 'skeleton') return <Skeleton />;
  if (id === 'todo') return <TodoApp />;
  if (id === 'shop') return <ShopApp />;
  if (id === 'marketing') return <MarketingApp />;
  if (id === 'promo') return <PromoApp />;
  return <Site />;
};
