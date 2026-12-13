import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { AppgenomeProvider, designFromJson, paletteFromImageUrl, skeletonDesign, type DesignBrand, type LogoPalette } from '../../src/ui';
import { reducer } from './model';
import { Shell } from './Shell';
import { loadBrand, loadOnboarded, loadState, saveBrand, saveOnboarded, saveState, TodoContext, type TodoStore } from './store';
import rules from '../../appgenome.rules';
import { PlatformChoiceProvider, usePlatformChoice } from '../platform';

/**
 * A todo app whose whole design comes from one design brand JSON (a logo's
 * look, nothing about the business: a todo list is not a gym).
 *
 * Until a brand is applied it runs on the library's grey skeleton, so it is
 * plain that no design has been chosen; "Make it yours" (first run, and again
 * from You) takes the colours straight from a dropped logo and restyles
 * everything at once; Claude reading the whole logo is an optional extra.
 * `readPalette` reads a logo's colours (tests pass a fake: no real canvas there).
 * The tasks and the brand sit above AppgenomeProvider: a new look never
 * resets the app.
 */
/** The app, under the platform it is designed for (picked in You). */
export const TodoApp = (props: { readPalette?: (uri: string) => Promise<LogoPalette> } = {}) => (
  <PlatformChoiceProvider>
    <TodoBody {...props} />
  </PlatformChoiceProvider>
);

const TodoBody = ({ readPalette = paletteFromImageUrl }: { readPalette?: (uri: string) => Promise<LogoPalette> } = {}) => {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [brand, setBrand] = useState<DesignBrand | null>(loadBrand);
  const [logo, setLogoState] = useState<string | null>(null);
  const [onboarded, setOnboardedState] = useState<boolean>(loadOnboarded);
  const { platform } = usePlatformChoice();

  useEffect(() => saveState(state), [state]);

  const applyBrand = useCallback((b: DesignBrand | null) => {
    setBrand(b);
    saveBrand(b);
  }, []);
  const setOnboarded = useCallback((v: boolean) => {
    setOnboardedState(v);
    saveOnboarded(v);
  }, []);
  const setLogo = useCallback((uri: string | null) => {
    setLogoState((old) => {
      // The old preview's object URL is no longer needed.
      if (old && old !== uri && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(old);
      return uri;
    });
  }, []);

  const spec = useMemo(() => (brand ? designFromJson(brand) : skeletonDesign()), [brand]);
  const logoSource = useMemo(() => (logo ? { uri: logo } : undefined), [logo]);
  const store: TodoStore = useMemo(
    () => ({ state, dispatch, brand, applyBrand, logo, setLogo, readPalette, onboarded, setOnboarded }),
    [state, brand, applyBrand, logo, setLogo, readPalette, onboarded, setOnboarded],
  );

  return (
    <TodoContext.Provider value={store}>
      <AppgenomeProvider brand={spec} platform={platform} logo={logoSource} frame="phone" rules={rules}>
        <Shell />
      </AppgenomeProvider>
    </TodoContext.Provider>
  );
};
