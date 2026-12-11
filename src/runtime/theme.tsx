import { createContext, useContext, type ReactNode } from 'react';
import type { TextStyle } from 'react-native';
import { ensureContrast, hexToOklch, shift, type ColorTokens } from '../engine/color';
import { CAPS_TRACKING, systemFor, type DesignSystem } from '../engine/design-rules';
import { findFont, typeFitFor, type Catalog, type FontPairingDef } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { familyFor } from './fonts';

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
  };
};

const FALLBACK_FONT: FontPairingDef = {
  id: 'fallback',
  label: 'System',
  vector: {} as FontPairingDef['vector'],
  display: { family: 'inter', weight: '700', uppercase: false, letterSpacing: 0 },
  body: { family: 'inter' },
};

export const themeFrom = (spec: AppSpec, catalog: Catalog): Theme => {
  const system = systemFor(spec.tokens, typeFitFor(catalog, spec.tokens.font));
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
  const base = hexToOklch(colors.accent);
  return {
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
      colors.accent,
      ensureContrast(shift(colors.accent, { h: base.h + 25, l: Math.min(0.92, base.l + (spec.brand.scheme === 'dark' ? 0.12 : -0.14)), c: base.c * 0.85 }), colors.surface, 3),
      ensureContrast(shift(colors.accent, { h: base.h - 25, l: Math.max(0.3, base.l + (spec.brand.scheme === 'dark' ? -0.14 : 0.1)), c: base.c * 0.7 }), colors.surface, 3),
    ] as [string, string, string],
    type: {
      display: { fontFamily: display, fontWeight: font.display.weight, fontSize: t.display.size, lineHeight: t.display.lineHeight, letterSpacing: displayTracking(t.display.letterSpacing, t.display.size), textTransform: transform, color: colors.text },
      title: { fontFamily: display, fontWeight: font.display.weight, fontSize: t.title.size, lineHeight: t.title.lineHeight, letterSpacing: displayTracking(t.title.letterSpacing, t.title.size), textTransform: transform, color: colors.text },
      body: { fontFamily: body, fontSize: t.body.size, lineHeight: t.body.lineHeight, color: colors.text },
      label: { fontFamily: body, fontSize: t.label.size, lineHeight: t.label.lineHeight, fontWeight: '600', letterSpacing: t.label.letterSpacing, textTransform: 'uppercase', color: colors.textMuted },
      number: { fontFamily: display, fontWeight: font.display.weight, fontSize: t.number.size, lineHeight: t.number.lineHeight, letterSpacing: t.number.letterSpacing, color: colors.text, fontVariant: ['tabular-nums'] },
      headline: { fontFamily: body, fontWeight: '600', fontSize: t.body.size + 1, lineHeight: t.body.lineHeight + 2, color: colors.text },
      caption: { fontFamily: body, fontSize: Math.max(13, t.caption.size), lineHeight: Math.max(13, t.caption.size) + 5, color: colors.textMuted },
    },
  };
};

const ThemeContext = createContext<Theme | null>(null);

export const ThemeProvider = ({ theme, children }: { theme: Theme; children: ReactNode }) => (
  <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
);

export const useTheme = (): Theme => {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
};
