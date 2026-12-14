import { DEFAULT_LOCALE } from '../engine/locale';
import { createContext, useContext, type ReactNode } from 'react';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { ensureContrast, hexToOklch, shift, type ColorTokens } from '../engine/color';
import type { Genome } from '../engine/components';
import { platformOf, type DesignPlatform } from '../engine/platform';
import { genomeFor } from '../engine/platform-spec';
import { CAPS_TRACKING, systemFor, type DesignSystem, type Shadow, type UiTokens } from '../engine/design-rules';
import { findFont, typeFitFor, type Catalog, type FontPairingDef } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { familyFor, resolveText } from './fonts';

/** Spec tokens -> concrete values the archetypes use. Nothing else picks colours or sizes. */


const SPACE = { compact: 0.8, regular: 1, airy: 1.35 } as const;

export type Theme = {
  scheme: AppSpec['brand']['scheme'];
  colors: ColorTokens;
  radius: number;
  borderWidth: number;
  gap: (n: number) => number;
  motion: AppSpec['tokens']['motion'];
  /** Every derived size and colour, rules applied (see engine/design-rules.ts). */
  system: DesignSystem;
  /** Component tokens: spacing roles, sizes, media colours, elevation (engine/design-rules.ts). */
  ui: UiTokens;
  /** The app's component genome: which variant of each component it uses (engine/components.ts), for its platform. */
  genes: Genome;
  /**
   * The platform the design is drawn for (engine/platform.ts): the spec's, else
   * the one it runs on. Components read it for what the genome cannot hold:
   * hover and focus rings on the web, the ripple on Android, a side menu on wide windows.
   */
  platform: DesignPlatform;
  /** The brand's language (BCP 47): prices, numbers and dates are written for it. */
  locale: string;
  /** Reading direction from the locale: the roots lay rows out right to left when 'rtl'. */
  direction: 'ltr' | 'rtl';
  /** Resolved from the genome, so components never decide a shape or fill themselves. */
  shape: {
    button: number;
    chip: number;
    tile: number;
    surface: number;
    /** Selection controls and small elements, from their genes. */
    checkbox: number;
    badge: number;
    field: number;
    search: number;
    switchTrack: number;
    /** Floating action button corner, from its gene. */
    fab: number;
    /** Avatar corner for a given avatar size. */
    avatar: (size: number) => number;
  };
  /** Surface style for the genome's fill (outlined / tonal / raised / flat) at an elevation level. */
  surface: (level?: 0 | 1 | 2 | 3) => ViewStyle;
  /** Shadow style for an elevation level, or the accent glow for the one primary action. */
  lift: (level: 0 | 1 | 2 | 3 | 'glow') => ViewStyle;
  /** Three chart colours: the accent and two tints of it, contrast-checked on surface. */
  series: [string, string, string];
  type: {
    display: TextStyle;
    title: TextStyle;
    body: TextStyle;
    label: TextStyle;
    number: TextStyle;
    /** Emphasised body line: list titles, card titles inside rows (iOS "headline"). */
    headline: TextStyle;
    /** Secondary line under a title, metadata, timestamps. Muted by default. */
    caption: TextStyle;
    /** Tab labels and badges. */
    micro: TextStyle;
    /** A mid-size number inside a card. */
    stat: TextStyle;
  };
};

const shadowStyle = (x: Shadow): ViewStyle =>
  x.opacity === 0
    ? {}
    : { shadowColor: x.color, shadowOpacity: x.opacity, shadowRadius: x.radius, shadowOffset: { width: 0, height: x.offsetY }, elevation: x.android };

const FALLBACK_FONT: FontPairingDef = {
  id: 'fallback',
  label: 'System',
  vector: {} as FontPairingDef['vector'],
  display: { family: 'inter', weight: '700', uppercase: false, letterSpacing: 0 },
  body: { family: 'inter' },
};

export const themeFrom = (spec: AppSpec, catalog: Catalog): Theme => {
  const system = systemFor(spec.tokens, typeFitFor(catalog, spec.tokens.font), spec.platform);
  const colors = system.colors;
  const font = findFont(catalog, spec.tokens.font) ?? FALLBACK_FONT;
  const display = familyFor(font.display.family);
  const body = familyFor(font.body.family);
  const transform: TextStyle['textTransform'] = font.display.uppercase ? 'uppercase' : 'none';
  const factor = SPACE[spec.tokens.density];
  const t = system.type;
  // All caps are always letterspaced, +5–12% of the size (practicaltypography.com/letterspacing.html);
  // lowercase display text keeps the size-based tightening. The font's own value is added on top.
  const displayTracking = (base: number, size: number) =>
    (font.display.uppercase ? CAPS_TRACKING * size : base) + font.display.letterSpacing;
  // Chart series: same lightness and chroma as the accent, hue rotated, so no series dominates.
  const base = hexToOklch(colors.brand);
  // At most four weights on a screen (rule font-weights): regular, strong, bold and the
  // brand's display weight. The heaviest emphasis is the display weight itself.
  const heavy = Number(font.display.weight) > Number(system.ui.weight.bold) ? font.display.weight : system.ui.weight.bold;
  const ui: UiTokens = { ...system.ui, weight: { ...system.ui.weight, medium: system.ui.weight.regular, heavy } };
  const genes = genomeFor(spec);
  const r = system.radius;
  const shapeRadius = (gene: string | undefined, height: number) =>
    gene === 'pill' || gene === 'circle' ? height / 2 : gene === 'square' ? Math.min(r.sm, height / 2) : Math.min(r.md, height / 2);
  const corner = { sm: r.sm, md: r.md, lg: r.lg, xl: r.xl }[genes.surface?.corner as 'sm' | 'md' | 'lg' | 'xl'] ?? r.lg;
  const lift = (level: 0 | 1 | 2 | 3 | 'glow'): ViewStyle => shadowStyle(level === 'glow' ? ui.glow : ui.elevation[level]);
  const surface = (level: 0 | 1 | 2 | 3 = 1): ViewStyle => {
    const fill = genes.surface?.fill;
    if (fill === 'outlined') return { backgroundColor: colors.surface, borderWidth: system.border.width || 1, borderColor: system.border.subtle };
    if (fill === 'raised') return { backgroundColor: colors.surface, ...lift(level) };
    if (fill === 'flat') return { backgroundColor: 'transparent' };
    return { backgroundColor: level > 1 ? colors.surfaceSunken : colors.surface };
  };
  return {
    ui,
    genes,
    platform: spec.platform ?? platformOf(Platform.OS),
    locale: spec.brand.locale ?? DEFAULT_LOCALE,
    direction: ui.layout.direction,
    shape: {
      button: shapeRadius(genes.button?.shape, system.size.button),
      chip: shapeRadius(genes.chip?.shape, system.size.chip),
      tile: shapeRadius(genes['icon-tile']?.shape, ui.leading),
      surface: corner,
      // A rounded checkbox is a soft square (a quarter-ish of its side on the 4 pt grid), never a circle unless the gene says so.
      checkbox: genes.checkbox?.shape === 'circle' ? ui.icon.md / 2 : genes.checkbox?.shape === 'square' ? ui.space.hairline : ui.space.tight,
      badge: shapeRadius(genes.badge?.shape, ui.icon.md),
      field: Math.min(r.md, system.size.input / 2),
      search: genes.search?.shape === 'pill' ? system.size.input / 2 : Math.min(r.md, system.size.input / 2),
      fab: shapeRadius(genes.fab?.shape, ui.fab),
      switchTrack: genes.switch?.track === 'rounded' ? ui.space.inline : ui.icon.xl / 2,
      avatar: (size: number) =>
        genes.avatar?.shape === 'square' ? Math.min(r.sm, size / 2) : genes.avatar?.shape === 'squircle' ? Math.round((shapeRadius(genes['icon-tile']?.shape, ui.leading) / ui.leading) * size) : size / 2,
    },
    surface,
    lift,
    scheme: spec.brand.scheme,
    colors,
    radius: system.radius.lg,
    borderWidth: system.border.width,
    // Spacing stays on the 4 pt grid: any step rounds to a multiple of 4.
    gap: (n) => (n <= 0 ? 0 : n < 1 ? 2 : Math.max(4, Math.round((4 * n * factor) / 4) * 4)),
    motion: spec.tokens.motion,
    system,
    // Brand tints, not a rainbow: the accent, then two neighbours (±25° hue) one lighter, one deeper,
    // each still readable on the surface (3:1 for graphics).
    series: [
      colors.brand,
      ensureContrast(shift(colors.brand, { h: base.h + 25, l: Math.min(0.92, base.l + (spec.brand.scheme === 'dark' ? 0.12 : -0.14)), c: base.c * 0.85 }), colors.surface, 3),
      ensureContrast(shift(colors.brand, { h: base.h - 25, l: Math.max(0.3, base.l + (spec.brand.scheme === 'dark' ? -0.14 : 0.1)), c: base.c * 0.7 }), colors.surface, 3),
    ] as [string, string, string],
    // Family + weight resolved once here (native needs one family per weight), never while rendering.
    type: resolveRoles({
      display: { fontFamily: display, fontWeight: font.display.weight, fontSize: t.display.size, lineHeight: t.display.lineHeight, letterSpacing: displayTracking(t.display.letterSpacing, t.display.size), textTransform: transform, color: colors.onSurface },
      title: { fontFamily: display, fontWeight: font.display.weight, fontSize: t.title.size, lineHeight: t.title.lineHeight, letterSpacing: displayTracking(t.title.letterSpacing, t.title.size), textTransform: transform, color: colors.onSurface },
      body: { fontFamily: body, fontSize: t.body.size, lineHeight: t.body.lineHeight, color: colors.onSurface },
      label: { fontFamily: body, fontSize: t.label.size, lineHeight: t.label.lineHeight, fontWeight: '600', letterSpacing: t.label.letterSpacing, textTransform: 'uppercase', color: colors.onSurfaceMuted },
      number: { fontFamily: display, fontWeight: font.display.weight, fontSize: t.number.size, lineHeight: t.number.lineHeight, letterSpacing: t.number.letterSpacing, color: colors.onSurface, fontVariant: ['tabular-nums'] },
      // Headline is body size, set apart by weight (as in iOS): a 1 px step reads as a mistake.
      headline: { fontFamily: body, fontWeight: '600', fontSize: t.body.size, lineHeight: t.body.lineHeight, color: colors.onSurface },
      caption: { fontFamily: body, fontSize: t.caption.size, lineHeight: t.caption.lineHeight, color: colors.onSurfaceMuted },
      micro: { fontFamily: body, fontWeight: ui.weight.strong, fontSize: ui.type.micro.size, lineHeight: ui.type.micro.lineHeight, color: colors.onSurfaceMuted },
      stat: { fontFamily: display, fontWeight: font.display.weight, fontSize: ui.type.stat.size, lineHeight: ui.type.stat.lineHeight, color: colors.onSurface, fontVariant: ['tabular-nums'] },
    }),
  };
};

const resolveRoles = <R extends Record<string, TextStyle>>(roles: R): R =>
  Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, resolveText(v)])) as R;

const ThemeContext = createContext<Theme | null>(null);

export const ThemeProvider = ({ theme, children }: { theme: Theme; children: ReactNode }) => (
  <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
);

/** The theme when there is one: for hooks that may run above the provider (an app-wide snackbar). */
export const useOptionalTheme = (): Theme | null => useContext(ThemeContext);

export const useTheme = (): Theme => {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
};

