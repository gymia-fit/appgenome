import { createContext, useContext } from 'react';
import type { ImageSourcePropType } from 'react-native';
import type { Catalog } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';

export type AppContextValue = {
  spec: AppSpec;
  /** The domain's words, if the app has any (the fitness domain keeps its own in domain/fitness/copy). */
  copy?: unknown;
  /** The domain catalog the spec was made from: navigation reads intent labels and kinds from it. Absent = the design catalog. */
  catalog?: Catalog;
  /** Without one, the brandmark draws a monogram. */
  logo?: ImageSourcePropType;
  photo: ImageSourcePropType;
};

export const AppContext = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside <AppgenomeProvider>');
  return value;
};

/** Blocks the spec chose for a screen, in order. */
export const useBlocks = (intent: string): string[] => useApp().spec.screens[intent]?.blocks ?? [];
