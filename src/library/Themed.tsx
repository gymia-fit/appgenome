import { useMemo, type ReactNode } from 'react';
import { View, type ImageSourcePropType } from 'react-native';
import { APPS, APP_IDS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import type { AppSpec } from '../engine/spec';
import { AppContext } from '../runtime/app-context';
import { copyFor } from '../runtime/copy';
import { ThemeProvider, themeFrom } from '../runtime/theme';

const example = APPS[APP_IDS[0] ?? ''];
export const PREVIEW_WIDTH = 390;

/** Real components in a generated theme, outside an app: theme + app context (logo and photo default to an example gym). */
export const Themed = ({ spec, children, width = PREVIEW_WIDTH, logo, photo }: { spec: AppSpec; children: ReactNode; width?: number; logo?: ImageSourcePropType; photo?: ImageSourcePropType }) => {
  const theme = useMemo(() => themeFrom(spec, fitnessCatalog), [spec]);
  const app = useMemo(() => ({ spec, copy: copyFor(spec.copy.tone, null), logo: logo ?? example!.logo, photo: photo ?? example!.photo }), [spec, logo, photo]);
  return (
    <AppContext.Provider value={app}>
      <ThemeProvider theme={theme}>
        <View style={{ width, maxWidth: '100%', backgroundColor: theme.colors.bg, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, borderRadius: 16, overflow: 'hidden' }}>{children}</View>
      </ThemeProvider>
    </AppContext.Provider>
  );
};
