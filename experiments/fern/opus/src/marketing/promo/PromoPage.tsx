import { useEffect } from 'react';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { EnvProvider, hasQueryParam } from '../../platform/variant';
import { Scaled } from '../../shell/DeviceFrame';
import { colors } from '../../theme/theme';
import { Logo } from '../../ui/Logo';
import { T } from '../../ui/T';
import { PROMOS, type PromoSpec } from './specs';

export type PromoManifestEntry = { id: string; file: string; width: number; height: number; dpr: number };

declare global {
  interface Window {
    /** Read by scripts/capture-promo.ts to know what to capture and at which size. */
    __FERN_PROMOS?: PromoManifestEntry[];
  }
}

/** Red bands over the areas each platform covers with its own UI (`&guides`). */
function SafeGuides({ spec }: { spec: PromoSpec }) {
  const { top, right, bottom, left } = spec.safe;
  const band = { position: 'absolute' as const, backgroundColor: 'rgba(207,54,64,0.35)' };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: spec.width, height: spec.height }}>
      {top > 0 && <View style={[band, { top: 0, left: 0, right: 0, height: top }]} />}
      {bottom > 0 && <View style={[band, { bottom: 0, left: 0, right: 0, height: bottom }]} />}
      {left > 0 && <View style={[band, { top, bottom, left: 0, width: left }]} />}
      {right > 0 && <View style={[band, { top, bottom, right: 0, width: right }]} />}
    </View>
  );
}

function PromoImage({ spec, guides }: { spec: PromoSpec; guides: boolean }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${spec.group}: ${spec.title}`}
      style={{ width: spec.width, height: spec.height, overflow: 'hidden' }}
    >
      {spec.render()}
      {guides && <SafeGuides spec={spec} />}
    </View>
  );
}

/** `?promo=<id>` renders one image at its logical size (for capture); `?promo` shows them all. */
export function PromoPage({ id }: { id: string | null }) {
  const { width, height } = useWindowDimensions();
  const guides = hasQueryParam('guides');
  const single = PROMOS.find((p) => p.id === id);
  const env = { variant: 'web' as const, width, height, insets: { top: 0, bottom: 0 } };

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    window.__FERN_PROMOS = PROMOS.map(({ id, file, width: w, height: h, dpr }) => ({ id, file, width: w, height: h, dpr }));
  }, []);

  if (single) {
    return (
      <EnvProvider value={env}>
        <View nativeID="promo-root" style={{ width: single.width, height: single.height }}>
          <PromoImage spec={single} guides={guides} />
        </View>
      </EnvProvider>
    );
  }

  const groups = Array.from(new Set(PROMOS.map((p) => p.group)));
  return (
    <EnvProvider value={env}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 32, gap: 40 }}>
        <View style={{ gap: 8 }}>
          <Logo size={26} />
          <T type="largeTitle" accessibilityRole="header">
            Promo images
          </T>
          <T type="body" muted>
            Each image links to its own page at full size (?promo=id). Add &guides to see the areas each platform covers.
          </T>
        </View>
        {groups.map((g) => (
          <View key={g} style={{ gap: 12 }}>
            <T type="title" accessibilityRole="header">
              {g}
            </T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
              {PROMOS.filter((p) => p.group === g).map((p) => {
                const scale = Math.min(1, (p.width > p.height ? 480 : 260) / p.width);
                return (
                  <View key={p.id} style={{ gap: 8 }}>
                    <View style={{ borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.outline }}>
                      <Scaled width={p.width} height={p.height} scale={scale}>
                        <PromoImage spec={p} guides={guides} />
                      </Scaled>
                    </View>
                    <T type="footnote" muted>{`${p.file} · ${Math.round(p.width * p.dpr)} × ${Math.round(p.height * p.dpr)}`}</T>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </EnvProvider>
  );
}
