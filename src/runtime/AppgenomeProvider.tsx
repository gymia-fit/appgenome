import { useContext, useMemo, type ReactNode } from 'react';
import { upgradeSpec } from '../engine/migrate';
import { ScrollbarScopeContext, ScrollbarStyle, scrollbarScope, useScrollbarScopeId } from '../archetypes/ui/scrollbar';
import { Platform, type ImageSourcePropType } from 'react-native';
import { PaletteMark } from './palette-mark';
import { findFont, type Catalog } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { personalise } from '../engine/personalise';
import { ambientise, type Ambient } from '../engine/ambient';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import { skeletonDesign } from '../library/brand-json';
import { platformOf, type DesignPlatform } from '../engine/platform';
import { specFor } from '../engine/platform-spec';
import { AppContext } from './app-context';
import { useFaces } from './fonts';
import { useReduceMotion } from './a11y';
import { ThemeProvider, themeFrom } from './theme';
import { StringsContext, type LibraryStrings } from './strings';
import { AppFrame, type Frame } from '../archetypes/ui/overlay';
import { DesignCheckHost, type DesignCheckOption } from './design-check-host';
import { RulesContext } from './rules-context';
import { DirectionRoot } from './direction';
import { legacyDesignCheck, mergeRuleConfigs, resolveRules, type RuleConfig } from '../rules/config';
import { mergeTuning, type Trends, type Tuning } from '../engine/tuning';
import { LIBRARY_TUNING, useLiveTuning } from './tune-store';
import { TuneHost } from './tune-host';

/** Dev mode's live tuning runs only in a development build on the web (Metro folds it away in production). */
const DEV_TUNE = __DEV__ && Platform.OS === 'web';

/** The hero's stand-in when no photo was given: an empty source draws the hero's own surface colour. */
const NO_IMAGE: ImageSourcePropType = { uri: '' };

/**
 * Puts a brand's design under every appgenome component below it: theme,
 * fonts (loaded before first paint, with a timeout) and the logo and photo
 * the brandmark and hero use. Follows the system's reduce-motion setting. Without a brand it shows the skeleton: neutral
 * grey, so it is clear no design has been chosen yet.
 */
export const AppgenomeProvider = ({ brand: given, platform = platformOf(Platform.OS), ambient, logo, photo, fallback = null, frame = 'full', catalog = DESIGN_CATALOG, strings, designCheck = true, rules, tuning, tuningKey, trends, children }: {
  /** From createBrand() or brandFromJson(). Leave out for the grey skeleton. */
  brand?: AppSpec;
  /**
   * Which platform's design to draw: `ios`, `android` or `web`. Defaults to the
   * one the app runs on (Platform.OS), so one brand looks native on each.
   */
  platform?: DesignPlatform;
  /** Dress the brand for the hour and the weather (see ambientise). Leave out to keep the brand as it is. */
  ambient?: Ambient;
  /** Leave out to show a monogram (the name's initial on the accent) in the brandmark. */
  logo?: ImageSourcePropType;
  photo?: ImageSourcePropType;
  /** Rendered while the brand's fonts load. */
  fallback?: ReactNode;
  /**
   * `full` (default): the app fills whatever holds it. `phone`: on a window wider
   * than `ui.layout.phone` it sits in a phone-width column, full height, and
   * sheets and dialogs open inside that column (on the web) instead of over the
   * whole window. Use it on the outermost provider.
   */
  frame?: Frame;
  /**
   * The app's domain catalog (`domain.catalog`, see defineDomain): fonts are looked up in it and
   * navigation reads intent labels from it. Defaults to the design catalog, which has no domain.
   */
  catalog?: Catalog;
  /** The library's own words (Undo, Cancel, Close…), in your language or voice. Anything left out keeps its default; nested providers inherit. */
  strings?: Partial<LibraryStrings>;
  /**
   * Development only (never in a production build): checks the rendered screen against the
   * layout rules and shows a pill with what breaks them (web; console warnings on native).
   * `false` switches it off; `{ ignore: ['font-sizes'] }` skips rules. Silence one part of
   * the screen with `data-design-ignore="rule"` on it.
   */
  designCheck?: DesignCheckOption;
  /**
   * The app's design rules (usually `appgenome.rules.ts`): the highest level, final.
   * Raise or lower any rule, tune its params within bounds, lock it against scopes.
   * Loosening an accessibility rule needs a `reason`. Read by the design check, the
   * tree rules and the screen scripts. A nested provider uses its parent's rules.
   */
  rules?: RuleConfig;
  /**
   * Changes made by eye in dev mode (usually `tuning.json` next to the brand,
   * written by `npm run tune -- serve`): gene pins and token steps, on top of
   * the library's own defaults. Defaults to the brand's `tuning`, if any.
   */
  tuning?: Tuning;
  /** Which app the tuning belongs to, so nested providers of one app share it. Defaults to the brand's name. */
  tuningKey?: string;
  /** The domain's trends (engine/tuning.ts): the genome leans toward what its apps commonly do. */
  trends?: Trends;
  children: ReactNode;
}) => {
  // A brand stored before the current spec version is upgraded as it is read.
  const drawn = useMemo(() => specFor(given ? upgradeSpec(given) : skeletonDesign(), platform), [given, platform]);
  const appTuning = tuning ?? given?.tuning;
  const key = tuningKey ?? drawn.brand.name;
  // Dev mode (development, web): the inspector edits the tuning live; elsewhere it is the files as shipped.
  const live = useLiveTuning(DEV_TUNE && !!given, key, drawn, catalog, appTuning);
  const brand = useMemo(() => {
    const merged = mergeTuning(live?.library ?? LIBRARY_TUNING, live?.app ?? appTuning, trends ? { version: 1, changes: [], trends } : undefined);
    if (merged.changes.length === 0 && !merged.trends) return drawn.tuning ? { ...drawn, tuning: undefined } : drawn;
    return { ...drawn, tuning: merged, ...(live?.preview ? { tuningPreview: true } : {}) };
  }, [drawn, live, appTuning, trends]);
  // The system's reduce-motion setting wins over the brand's motion.
  const reduceMotion = useReduceMotion();
  const theme = useMemo(() => themeFrom(personalise(ambient ? ambientise(brand, ambient) : brand, { reduceMotion }), catalog), [brand, ambient, reduceMotion, catalog]);
  const parentRules = useContext(RulesContext);
  // Scrollbars (web): the outermost provider styles the page's; a nested phone frame its own.
  const nestedScroll = useContext(ScrollbarScopeContext);
  const scrollId = useScrollbarScopeId();
  const scrollScope = !nestedScroll ? null : frame === 'phone' ? scrollId : undefined;
  const legacy = typeof designCheck === 'object' ? designCheck : undefined;
  const legacyKey = JSON.stringify(legacy ?? null);
  const resolved = useMemo(
    () => parentRules ?? resolveRules({ brand: brand.rules, app: mergeRuleConfigs(legacyDesignCheck(JSON.parse(legacyKey) as typeof legacy), rules) }, theme),
    [parentRules, brand.rules, legacyKey, rules, theme],
  );
  const parentStrings = useContext(StringsContext);
  const words = useMemo(() => (strings ? { ...parentStrings, ...strings } : parentStrings), [parentStrings, strings]);
  const app = useMemo(() => ({ spec: brand, catalog, logo, photo: photo ?? NO_IMAGE }), [brand, catalog, logo, photo]);
  const pairing = findFont(catalog, brand.tokens.font);
  const ready = useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);
  if (!ready) return <>{fallback}</>;
  return (
    <AppContext.Provider value={app}>
      <StringsContext.Provider value={words}>
        <ThemeProvider theme={theme}>
          <RulesContext.Provider value={resolved}>
            <ScrollbarScopeContext.Provider value>
              {scrollScope !== undefined ? <ScrollbarStyle scope={scrollScope} /> : null}
              <DesignCheckHost option={designCheck} resolved={resolved}>
                <TuneHost enabled={DEV_TUNE && !!given} tuneKey={key}>
                  <PaletteMark colors={theme.colors}>
                    <DirectionRoot direction={theme.direction}>
                      {frame === 'phone' ? <AppFrame scope={scrollScope ? scrollbarScope(scrollScope, theme.platform) : undefined}>{children}</AppFrame> : children}
                    </DirectionRoot>
                  </PaletteMark>
                </TuneHost>
              </DesignCheckHost>
            </ScrollbarScopeContext.Provider>
          </RulesContext.Provider>
        </ThemeProvider>
      </StringsContext.Provider>
    </AppContext.Provider>
  );
};
