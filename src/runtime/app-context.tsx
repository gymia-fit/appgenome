import { createContext, useContext } from 'react';
import type { ImageSourcePropType } from 'react-native';
import type { AppSpec } from '../engine/spec';
import type { Copy } from './copy';

export type AppContextValue = {
  spec: AppSpec;
  copy: Copy;
  /** Without one, the brandmark draws a monogram. */
  logo?: ImageSourcePropType;
  photo: ImageSourcePropType;
};

export const AppContext = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside <AppRuntime>');
  return value;
};

/** Blocks the spec chose for a screen, in order. */
export const useBlocks = (intent: string): string[] => useApp().spec.screens[intent]?.blocks ?? [];
