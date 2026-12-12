import { useEffect, useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, type ImageSourcePropType } from 'react-native';
import { NAV_RENDERERS } from '../archetypes/registry';
import { Txt } from '../archetypes/ui/primitives';
import { createMemoryBackend, type FitnessBackend } from '../domain/fitness/backend';
import { demoFor } from '../domain/fitness/demo';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { createFitnessCore } from '../domain/fitness/core';
import { CoreContext } from '../domain/fitness/models';
import type { AppSpec } from '../engine/spec';
import { AppContext } from './app-context';
import { copyFor } from './copy';
import { NavProvider } from './router';
import { ComponentGallery } from '../archetypes/gallery';
import { ThemeProvider, themeFrom } from './theme';
import { findFont } from '../engine/catalog';
import { useFaces } from './fonts';

/**
 * One runtime renders every generated app. The spec picks the navigation
 * archetype, which picks screen archetypes per intent; the core underneath
 * is identical for all apps.
 */
export const AppRuntime = ({
  spec,
  logo,
  photo,
  backend,
  initialScreen,
  view = 'app',
}: {
  spec: AppSpec;
  logo: ImageSourcePropType;
  photo: ImageSourcePropType;
  backend?: FitnessBackend;
  /** Open on this screen (deep link). A destination opens as its tab; anything else is pushed over home. */
  initialScreen?: string;
  /** 'gallery' shows every component of the genome instead of the app. */
  view?: 'app' | 'gallery';
}) => {
  const profile = spec.brand.profile;
  // Example apps show their own kind of gym's content; a real app passes its backend.
  const core = useMemo(() => createFitnessCore(backend ?? createMemoryBackend({ demo: demoFor(profile) })), [backend, profile]);
  useEffect(() => {
    void core.actions.load();
  }, [core]);

  const theme = useMemo(() => themeFrom(spec, fitnessCatalog), [spec]);
  const app = useMemo(() => ({ spec, copy: copyFor(spec.copy.tone, spec.brand.profile), logo, photo }), [spec, logo, photo]);
  const Nav = NAV_RENDERERS[spec.navigation.archetype];
  const pairing = findFont(fitnessCatalog, spec.tokens.font);
  // Hold the first paint until the brand's faces are in, so it never flashes the fallback.
  const fontsReady = useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);

  return (
    <CoreContext.Provider value={core}>
      <AppContext.Provider value={app}>
        <ThemeProvider theme={theme}>
          <StatusBar style={spec.brand.scheme === 'dark' ? 'light' : 'dark'} />
          <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            {!fontsReady ? null : view === 'gallery' ? (
              <ComponentGallery />
            ) : Nav ? (
              <NavProvider initial={spec.navigation.destinations[0] ?? fitnessCatalog.homeIntent} open={initialScreen && spec.screens[initialScreen] ? initialScreen : undefined} roots={spec.navigation.destinations}>
                <Nav />
              </NavProvider>
            ) : (
              <Txt>Unknown navigation “{spec.navigation.archetype}”</Txt>
            )}
          </View>
        </ThemeProvider>
      </AppContext.Provider>
    </CoreContext.Provider>
  );
};
