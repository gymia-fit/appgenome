import { createContext, useContext, type ReactNode } from 'react';
import { Dimensions, Platform, StatusBar } from 'react-native';
import type { Variant } from '../theme/theme';

/** Reads a query parameter on the web; returns null elsewhere or when absent. */
export function queryParam(name: string): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

export function hasQueryParam(name: string): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has(name);
}

export function isVariant(value: string | null): value is Variant {
  return value === 'ios' || value === 'android' || value === 'web';
}

/** Native builds follow the OS. The web build shows `?os=ios|android|web`, defaulting to web. */
export function detectVariant(): Variant {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  const requested = queryParam('os');
  return isVariant(requested) ? requested : 'web';
}

export type Insets = { top: number; bottom: number };

/**
 * Safe-area insets for native builds, estimated without extra dependencies.
 * iPhones with a notch or Dynamic Island are at least 812pt tall.
 */
export function nativeInsets(): Insets {
  if (Platform.OS === 'ios') {
    const { height, width } = Dimensions.get('window');
    const tall = Math.max(height, width) >= 812;
    return { top: tall ? 59 : 20, bottom: tall ? 34 : 0 };
  }
  if (Platform.OS === 'android') {
    return { top: StatusBar.currentHeight ?? 24, bottom: 16 };
  }
  return { top: 0, bottom: 0 };
}

export type ShellEnv = {
  variant: Variant;
  insets: Insets;
  /** Width of the app's own viewport (the device frame in reviews and promos). */
  width: number;
  height: number;
};

const EnvContext = createContext<ShellEnv>({
  variant: 'web',
  insets: { top: 0, bottom: 0 },
  width: 390,
  height: 844,
});

export function EnvProvider({ value, children }: { value: ShellEnv; children: ReactNode }) {
  return <EnvContext.Provider value={value}>{children}</EnvContext.Provider>;
}

export function useEnv(): ShellEnv {
  return useContext(EnvContext);
}

export function useVariant(): Variant {
  return useContext(EnvContext).variant;
}
