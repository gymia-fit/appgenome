import { useMemo, type ReactNode } from 'react';
import { View, type ImageSourcePropType } from 'react-native';
import { APPS, APP_IDS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import type { AppSpec } from '../engine/spec';
import { AppContext } from '../runtime/app-context';
import { copyFor } from '../runtime/copy';
import { useFaces } from '../runtime/fonts';
import { findFont } from '../engine/catalog';
import { ThemeProvider, themeFrom } from '../runtime/theme';
import { specFor } from '../engine/platform-spec';
import { usePreviewPlatform } from './chrome';

const example = APPS[APP_IDS[0] ?? ''];
export const PREVIEW_WIDTH = 390;
/** react-native-web renders this as data-design-scope. */
const PREVIEW_SCOPE = { dataSet: { designScope: 'preview' } };

/**
 * Real components in a generated theme, outside an app: theme + app context
 * (logo and photo default to an example gym), drawn for the platform the
 * site's switch shows.
 */
export const Themed = ({ spec: given, children, width = PREVIEW_WIDTH, logo, photo }: { spec: AppSpec; children: ReactNode; width?: number; logo?: ImageSourcePropType; photo?: ImageSourcePropType }) => {
  const platform = usePreviewPlatform();
  const spec = useMemo(() => specFor(given, platform), [given, platform]);
  const theme = useMemo(() => themeFrom(spec, fitnessCatalog), [spec]);
  const pairing = findFont(fitnessCatalog, spec.tokens.font);
  // Load this brand's faces; render meanwhile with fallbacks (they swap in).
  useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);
  const app = useMemo(() => ({ spec, copy: copyFor(spec.copy.tone, null), logo: logo ?? example!.logo, photo: photo ?? example!.photo }), [spec, logo, photo]);
  return (
    <AppContext.Provider value={app}>
      <ThemeProvider theme={theme}>
        {/* A preview is its own small screen: the design check counts its main button apart from the page's. */}
        <View {...PREVIEW_SCOPE} style={{ width, maxWidth: '100%', backgroundColor: theme.colors.bg, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, borderRadius: theme.shape.surface, overflow: 'hidden' }}>{children}</View>
      </ThemeProvider>
    </AppContext.Provider>
  );
};
