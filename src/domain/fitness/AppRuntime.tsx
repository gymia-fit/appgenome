import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { upgradeSpec } from '../../engine/migrate';
import { StatusBar } from 'expo-status-bar';
import { Platform, View, type ImageSourcePropType } from 'react-native';
import { platformOf, type DesignPlatform } from '../../engine/platform';
import { specFor } from '../../engine/platform-spec';
import { NAV_RENDERERS } from '../../archetypes/registry';
import { Txt } from '../../archetypes/ui/primitives';
import { createMemoryBackend, type FitnessBackend } from './backend';
import { demoFor } from './demo';
import { fitnessCatalog } from './catalog';
import { createFitnessCore } from './core';
import { CoreContext } from './models';
import type { AppSpec } from '../../engine/spec';
import { AppContext } from '../../runtime/app-context';
import { copyFor } from './copy';
import { NavProvider } from '../../runtime/router';
import { ComponentGallery } from '../../archetypes/gallery';
import { ThemeProvider, themeFrom } from '../../runtime/theme';
import { personalise } from '../../engine/personalise';
import { adapt } from '../../engine/plastic';
import { memberContext } from './insights';

import { findFont } from '../../engine/catalog';
import { useFaces } from '../../runtime/fonts';
import { useReduceMotion } from '../../runtime/a11y';
import { DesignCheckHost } from '../../runtime/design-check-host';
import { RulesContext } from '../../runtime/rules-context';
import { resolveRules, type RuleConfig } from '../../rules/config';
import { mergeTuning } from '../../engine/tuning';
import { LIBRARY_TUNING } from '../../runtime/tune-store';
import { fitnessDomain } from './brand';

/**
 * One runtime renders every generated app. The spec picks the navigation
 * archetype, which picks screen archetypes per intent; the core underneath
 * is identical for all apps.
 */
export const AppRuntime = ({
  spec: given,
  platform = platformOf(Platform.OS),
  logo,
  photo,
  backend,
  initialScreen,
  initialParams,
  view = 'app',
  rules,
}: {
  spec: AppSpec;
  /** Which platform's design to draw. Defaults to the one the app runs on. */
  platform?: DesignPlatform;
  logo: ImageSourcePropType;
  photo: ImageSourcePropType;
  backend?: FitnessBackend;
  /** Open on this screen (deep link). A destination opens as its tab; anything else is pushed over home. */
  initialScreen?: string;
  /** Route params for the deep link, e.g. { id } for a detail page. */
  initialParams?: Record<string, string>;
  /** 'gallery' shows every component of the genome instead of the app. */
  view?: 'app' | 'gallery';
  /** The app's design rules (see AppgenomeProvider `rules`). */
  rules?: RuleConfig;
}) => {
  // The fitness domain's trends and the library's tuning defaults, under the brand's own tuning (engine/tuning.ts).
  const spec = useMemo(() => {
    const drawn = specFor(upgradeSpec(given), platform);
    const tuning = mergeTuning(LIBRARY_TUNING, { version: 1, changes: [], ...(fitnessDomain.trends ? { trends: fitnessDomain.trends } : {}) }, drawn.tuning);
    return tuning.changes.length || Object.keys(tuning.trends?.genes.all ?? {}).length ? { ...drawn, tuning } : drawn;
  }, [given, platform]);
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
  const resolved = useMemo(() => resolveRules({ brand: spec.rules, app: rules }, theme), [spec.rules, rules, theme]);
  const app = useMemo(() => ({ spec: lived, copy: copyFor(spec.copy.tone, spec.brand.profile), catalog: fitnessCatalog, logo, photo }), [lived, spec, logo, photo]);
  const Nav = NAV_RENDERERS[spec.navigation.archetype];
  const pairing = findFont(fitnessCatalog, spec.tokens.font);
  // Hold the first paint until the brand's faces are in, so it never flashes the fallback.
  const fontsReady = useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);

  return (
    <CoreContext.Provider value={core}>
      <AppContext.Provider value={app}>
        <ThemeProvider theme={theme}>
          <StatusBar style={shown.brand.scheme === 'dark' ? 'light' : 'dark'} />
          <RulesContext.Provider value={resolved}>
          <DesignCheckHost resolved={resolved}>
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
          </DesignCheckHost>
          </RulesContext.Provider>
        </ThemeProvider>
      </AppContext.Provider>
    </CoreContext.Provider>
  );
};
