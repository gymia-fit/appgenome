import { useMemo, type ReactNode } from 'react';
import { View, type ImageSourcePropType } from 'react-native';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import type { AppSpec } from '../engine/spec';
import { AppContext } from '../runtime/app-context';
import { copyFor } from '../domain/fitness/copy';
import { useFaces } from '../runtime/fonts';
import { findFont } from '../engine/catalog';
import { ThemeProvider, themeFrom, type Theme } from '../runtime/theme';
import { PaletteMark } from '../runtime/palette-mark';
import { personalise } from '../engine/personalise';
import { useReduceMotion } from '../runtime/a11y';
import { specFor } from '../engine/platform-spec';
import { usePreviewPlatform } from './chrome';

/** No photo given: an empty source, so a photo slot shows its own background, not another brand's picture. */
const NO_PHOTO: ImageSourcePropType = { uri: '' };
export const PREVIEW_WIDTH = 390;
/** react-native-web renders this as data-design-scope. */
const PREVIEW_SCOPE = { dataSet: { designScope: 'preview' } };

/**
 * Real components in a generated theme, outside an app: theme + app context
 * (no logo: the brand's monogram; no photo: an empty slot), drawn for the platform the
 * site's switch shows.
 */
export const Themed = ({ spec: given, children, width = PREVIEW_WIDTH, logo, photo, adjust }: {
  spec: AppSpec;
  children: ReactNode;
  width?: number;
  logo?: ImageSourcePropType;
  photo?: ImageSourcePropType;
  /** Changes the generated theme before it is used (the landing's before-and-after breaks it on purpose). */
  adjust?: (theme: Theme) => Theme;
}) => {
  const platform = usePreviewPlatform();
  const spec = useMemo(() => specFor(given, platform), [given, platform]);
  // The same pipeline as the page and AppgenomeProvider: the system's reduce-motion setting wins.
  const reduceMotion = useReduceMotion();
  const generated = useMemo(() => themeFrom(personalise(spec, { reduceMotion }), DESIGN_CATALOG), [spec, reduceMotion]);
  const theme = useMemo(() => (adjust ? adjust(generated) : generated), [generated, adjust]);
  const pairing = findFont(DESIGN_CATALOG, spec.tokens.font);
  // Load this brand's faces; render meanwhile with fallbacks (they swap in).
  useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);
  const app = useMemo(() => ({ spec, copy: copyFor(spec.copy.tone, null), logo, photo: photo ?? NO_PHOTO }), [spec, logo, photo]);
  return (
    <AppContext.Provider value={app}>
      <ThemeProvider theme={theme}>
        {/* A preview is its own small screen: the design check counts its main button apart from the page's. */}
        <View {...PREVIEW_SCOPE} style={{ width, maxWidth: '100%', direction: theme.direction, backgroundColor: theme.colors.bg, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, borderRadius: theme.shape.surface, overflow: 'hidden' }}><PaletteMark colors={theme.colors}>{children}</PaletteMark></View>
      </ThemeProvider>
    </AppContext.Provider>
  );
};
