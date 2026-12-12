import { useMemo, useReducer } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { AppgenomeProvider, type DesignBrand } from '../../src/ui';
import type { AppSpec } from '../../src/engine/spec';
import type { DesignPlatform } from '../../src/engine/platform';
import { reducer } from './model';
import { seedState } from './seed';
import { Shell } from './Shell';
import { TodoContext, type TodoStore } from './store';

const noPalette = () => Promise.reject(new Error('The demo does not read logos'));

/**
 * The todo app with a brand already applied, for showing it off: the sample
 * tasks, nothing saved, no onboarding. The same screens and logic as TodoApp;
 * only the design (the spec) and the logo change from brand to brand.
 */
export const TodoDemo = ({ brand, spec, platform, logo }: { brand: DesignBrand | null; spec: AppSpec; platform?: DesignPlatform; logo?: ImageSourcePropType }) => {
  const [state, dispatch] = useReducer(reducer, undefined, () => seedState());
  const store: TodoStore = useMemo(
    () => ({ state, dispatch, brand, applyBrand: () => undefined, logo: null, setLogo: () => undefined, readPalette: noPalette, onboarded: true, setOnboarded: () => undefined }),
    [state, brand],
  );
  return (
    <TodoContext.Provider value={store}>
      <AppgenomeProvider brand={spec} platform={platform} logo={logo} frame="phone">
        <Shell />
      </AppgenomeProvider>
    </TodoContext.Provider>
  );
};
