import { Platform } from 'react-native';
import { platformOf, type DesignPlatform } from 'appgenome';

export type Page = 'app' | 'landing' | 'promo';

export type Route = { page: Page; platform: DesignPlatform };

/**
 * What the URL asks for on the web: `?page=landing`, `?promo` (the promo images),
 * and `?os=ios|android|web` to review each platform's version (web by default).
 * Native builds ignore the URL and draw the platform they run on.
 */
export const routeFromUrl = (): Route => {
  const query = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const os = query.get('os');
  const platform: DesignPlatform = Platform.OS === 'web' ? (os === 'ios' || os === 'android' ? os : 'web') : platformOf(Platform.OS);
  const page: Page = query.has('promo') ? 'promo' : query.get('page') === 'landing' ? 'landing' : 'app';
  return { page, platform };
};
