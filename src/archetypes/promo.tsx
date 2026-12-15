import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { PROMO_BASE_WIDTH, PROMO_DEVICE, PROMO_FORMATS, PROMO_STATUS_BAR, promoLogicalHeight, promoSafe, type PromoFormat } from '../engine/promo';
import { useTheme } from '../runtime/theme';
import { InkContext } from './ui/ink';
import { Txt } from './ui/primitives';

/**
 * Promo images: store screenshots and social posts in the brand. A frame has
 * the platform's exact size and keeps its content inside the platform's safe
 * zone; it is laid out at a phone's width with the theme's own type and
 * spacing and scaled to the exported size, so a story reads like a screen.
 * Export them with `skills/appgenome/scripts/export-promo.ts`.
 */

export type PromoTone = 'soft' | 'brand' | 'plain';

/** A dataSet the web build turns into data-* attributes (the design check and the exporter read them). */
const data = (d: Record<string, string>) => ({ dataSet: d }) as object;

export const PromoFrame = ({
  format,
  label,
  tone = 'soft',
  width,
  children,
}: {
  format: PromoFormat;
  /** What the image says, for people who cannot see it (also its alt text where it is published). */
  label: string;
  /** soft: a pale brand fill (default); brand: the full brand colour, for one image in a set; plain: the page colour. */
  tone?: PromoTone;
  /** Shown width in px; leave out to draw it at its exported size. */
  width?: number;
  children: ReactNode;
}) => {
  const theme = useTheme();
  const f = PROMO_FORMATS[format];
  const shown = width ?? f.width;
  const scale = shown / PROMO_BASE_WIDTH;
  const safe = promoSafe(format);
  const pad = theme.ui.space.gutter;
  const fill = tone === 'brand' ? theme.colors.brand : tone === 'soft' ? theme.colors.brandContainer : theme.colors.bg;
  const ink = tone === 'brand' ? { text: theme.colors.onBrand, muted: theme.colors.onBrand } : tone === 'soft' ? { text: theme.colors.onBrandContainer, muted: theme.colors.onBrandContainer } : null;
  return (
    <View
      {...data({ agPromo: format, agPromoWidth: String(f.width), agPromoSafe: `${f.safe.top} ${f.safe.right} ${f.safe.bottom} ${f.safe.left}`, agPromoWords: String(f.words) })}
      accessible
      accessibilityLabel={label}
      style={{ width: shown, height: (shown * f.height) / f.width, overflow: 'hidden', backgroundColor: fill }}
    >
      <View style={{ width: PROMO_BASE_WIDTH, height: promoLogicalHeight(format), transformOrigin: 'top left', transform: [{ scale }] }}>
        <InkContext.Provider value={ink}>
          <View
            style={{
              flex: 1,
              paddingTop: safe.top + pad,
              paddingRight: safe.right + pad,
              paddingBottom: safe.bottom + pad,
              paddingLeft: safe.left + pad,
              gap: theme.ui.space.section,
              alignItems: 'center',
            }}
          >
            {children}
          </View>
        </InkContext.Provider>
      </View>
    </View>
  );
};

/** The one line a promo says, and an optional line under it. Short: it is read while scrolling. */
export const PromoTitle = ({ title, sub }: { title: string; sub?: string }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.ui.space.inline, alignItems: 'center' }}>
      <Txt variant="display" style={{ textAlign: 'center' }}>{title}</Txt>
      {sub ? <Txt variant="body" muted style={{ textAlign: 'center' }}>{sub}</Txt> : null}
    </View>
  );
};

/**
 * A phone around a real screen of the app: the screen is laid out at phone
 * size and shrunk to fit, like a screenshot. `share` is how much of the
 * frame's width the phone takes. The screen inside is a picture: the promo
 * rules (safe zone, text size) do not apply to it, the app's own rules do.
 */
export const PromoDevice = ({ children, share = PROMO_DEVICE.share }: { children: ReactNode; share?: number }) => {
  const theme = useTheme();
  const outer = PROMO_BASE_WIDTH * share;
  const bezel = outer * PROMO_DEVICE.bezel;
  const screen = outer - bezel * 2;
  const k = screen / PROMO_DEVICE.screenWidth;
  const corner = outer * PROMO_DEVICE.corner;
  const island = screen * PROMO_DEVICE.island;
  // A picture, not a live screen: nothing in it can be pressed or reached with Tab (web: inert), and screen
  // readers skip it (the frame's label says what it shows).
  const ref = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS === 'web') (ref.current as unknown as HTMLElement | null)?.setAttribute('inert', '');
  }, []);
  return (
    <View ref={ref} {...data({ agDevice: theme.platform })} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: outer, padding: bezel, borderRadius: corner, backgroundColor: theme.colors.onSurface, ...theme.lift(3) }}>
      <View style={{ width: screen, height: PROMO_DEVICE.screenHeight * k, borderRadius: corner - bezel, overflow: 'hidden', backgroundColor: theme.colors.bg }}>
        <InkContext.Provider value={null}>
          {/* The app starts under the status bar, as on the phone, so the camera never covers it. */}
          <View style={{ width: PROMO_DEVICE.screenWidth, height: PROMO_DEVICE.screenHeight, paddingTop: PROMO_STATUS_BAR[theme.platform], transformOrigin: 'top left', transform: [{ scale: k }] }}>{children}</View>
        </InkContext.Provider>
        {/* The camera: a pill on iOS, a punch hole on Android, nothing on the web. */}
        {theme.platform === 'web' ? null : (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: bezel,
              alignSelf: 'center',
              width: theme.platform === 'ios' ? island : bezel * 2,
              height: bezel * 2,
              borderRadius: bezel,
              backgroundColor: theme.colors.onSurface,
            }}
          />
        )}
      </View>
    </View>
  );
};
