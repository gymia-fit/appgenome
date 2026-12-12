import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AccessibilityInfo, View, type ImageSourcePropType } from 'react-native';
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
import { personalise } from '../engine/personalise';
import { adapt } from '../engine/plastic';
import { memberContext } from '../domain/fitness/insights';

/** The system's reduce-motion setting, live. */
const useReduceMotion = (): boolean => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setOn(v));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return on;
};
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
  initialParams,
  view = 'app',
}: {
  spec: AppSpec;
  logo: ImageSourcePropType;
  photo: ImageSourcePropType;
  backend?: FitnessBackend;
  /** Open on this screen (deep link). A destination opens as its tab; anything else is pushed over home. */
  initialScreen?: string;
  /** Route params for the deep link, e.g. { id } for a detail page. */
  initialParams?: Record<string, string>;
  /** 'gallery' shows every component of the genome instead of the app. */
  view?: 'app' | 'gallery';
}) => {
  const profile = spec.brand.profile;
  // Example apps show their own kind of gym's content; a real app passes its backend.
  const core = useMemo(() => createFitnessCore(backend ?? createMemoryBackend({ demo: demoFor(profile) })), [backend, profile]);
  useEffect(() => {
    void core.actions.load();
  }, [core]);

  // The member's choices: appearance from their settings, less motion from the system.
  const appearance = useSyncExternalStore(core.subscribe, () => core.getState().data?.settings.appearance ?? 'brand', () => 'brand' as const);
  const onboarded = useSyncExternalStore(core.subscribe, () => core.getState().data?.member.onboarded ?? true, () => true);
  const reduceMotion = useReduceMotion();
  // The member's moment (time of day, time away, a class today, how new they are), as a stable key.
  const moment = useSyncExternalStore(
    core.subscribe,
    () => {
      const d = core.getState().data;
      return d ? JSON.stringify(memberContext(d.history, d.classes, Date.now())) : '';
    },
    () => '',
  );
  const lived = useMemo(() => (moment ? adapt(spec, fitnessCatalog, JSON.parse(moment)) : spec), [spec, moment]);
  const shown = useMemo(() => personalise(spec, { appearance, reduceMotion }), [spec, appearance, reduceMotion]);
  const theme = useMemo(() => themeFrom(shown, fitnessCatalog), [shown]);
  const app = useMemo(() => ({ spec: lived, copy: copyFor(spec.copy.tone, spec.brand.profile), logo, photo }), [lived, spec, logo, photo]);
  const Nav = NAV_RENDERERS[spec.navigation.archetype];
  const pairing = findFont(fitnessCatalog, spec.tokens.font);
  // Hold the first paint until the brand's faces are in, so it never flashes the fallback.
  const fontsReady = useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);

  return (
    <CoreContext.Provider value={core}>
      <AppContext.Provider value={app}>
        <ThemeProvider theme={theme}>
          <StatusBar style={shown.brand.scheme === 'dark' ? 'light' : 'dark'} />
          <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            {!fontsReady ? null : view === 'gallery' ? (
              <ComponentGallery />
            ) : Nav ? (
              <NavProvider
                // First run opens the welcome flow; a deep link wins.
                key={onboarded ? 'app' : 'welcome'}
                initial={spec.navigation.destinations[0] ?? fitnessCatalog.homeIntent}
                open={initialScreen && spec.screens[initialScreen] ? initialScreen : !onboarded && spec.screens.welcome ? 'welcome' : undefined}
                openParams={initialParams}
                roots={spec.navigation.destinations}
              >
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
