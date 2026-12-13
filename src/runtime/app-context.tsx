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

/**
 * The Button props for one of a screen's actions, from the spec: the engine
 * ranked it (generate.ts rankActions), so the screen never picks emphasis
 * itself. Spread it on the button that runs the action:
 *
 *   <Button label="Place order" {...useAction('order', 'place-order')} onPress={place} />
 *
 * A screen that declares actions but not this one shows it as low emphasis;
 * a screen that declares none (an older spec) leaves the button's own choice.
 */
export const useAction = (intent: string, id: string): { action: string; emphasis?: 'high' | 'medium' | 'low'; tone?: 'brand' | 'neutral' | 'danger' } => {
  const actions = useApp().spec.screens[intent]?.actions;
  if (!actions) return { action: id };
  const found = actions.find((a) => a.id === id);
  return found ? { action: id, emphasis: found.rank, tone: found.tone } : { action: id, emphasis: 'low' };
};
