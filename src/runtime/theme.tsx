import { createContext, useContext, type ReactNode } from 'react';
import { Platform, type TextStyle } from 'react-native';
import { ensureContrast, hexToOklch, shift, type ColorTokens } from '../engine/color';
import { findFont, type Catalog, type FontPairingDef } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';

/** Spec tokens -> concrete values the archetypes use. Nothing else picks colours or sizes. */

const FAMILIES: Record<string, string | undefined> = {
  sans: Platform.select({ web: 'Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', ios: 'System', default: 'sans-serif' }),
  condensed: Platform.select({ web: '"Arial Narrow", "Roboto Condensed", "Helvetica Neue Condensed", Impact, sans-serif', ios: 'AvenirNextCondensed-Heavy', default: 'sans-serif-condensed' }),
  serif: Platform.select({ web: 'Georgia, "Iowan Old Style", "Times New Roman", serif', ios: 'Georgia', default: 'serif' }),
  rounded: Platform.select({ web: '"Nunito", "Varela Round", "Trebuchet MS", sans-serif', ios: 'Avenir Next', default: 'sans-serif-medium' }),
  mono: Platform.select({ web: '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace', ios: 'Menlo', default: 'monospace' }),
};

const SPACE = { compact: 0.8, regular: 1, airy: 1.35 } as const;

export type Theme = {
  scheme: AppSpec['brand']['scheme'];
  colors: ColorTokens;
  radius: number;
  borderWidth: number;
  gap: (n: number) => number;
  motion: AppSpec['tokens']['motion'];
  /** Three chart colours: the accent plus two hue rotations, contrast-checked on surface. */
  series: [string, string, string];
  type: {
    display: TextStyle;
    title: TextStyle;
    body: TextStyle;
    label: TextStyle;
    number: TextStyle;
  };
};

const FALLBACK_FONT: FontPairingDef = {
  id: 'fallback',
  label: 'System',
  vector: {} as FontPairingDef['vector'],
  display: { family: 'sans', weight: '700', uppercase: false, letterSpacing: 0 },
  body: { family: 'sans' },
};

export const themeFrom = (spec: AppSpec, catalog: Catalog): Theme => {
  const colors = spec.tokens.colors;
  const font = findFont(catalog, spec.tokens.font) ?? FALLBACK_FONT;
  const display = FAMILIES[font.display.family];
  const body = FAMILIES[font.body.family];
  const transform: TextStyle['textTransform'] = font.display.uppercase ? 'uppercase' : 'none';
  const factor = SPACE[spec.tokens.density];
  return {
    scheme: spec.brand.scheme,
    colors,
    radius: spec.tokens.radius,
    borderWidth: spec.tokens.borderWidth,
    gap: (n) => Math.round(4 * n * factor),
    motion: spec.tokens.motion,
    series: [0, 120, 240].map((rot) => {
      const base = hexToOklch(colors.accent);
      return ensureContrast(shift(colors.accent, { h: base.h + rot, c: Math.max(base.c, 0.1) }), colors.surface, 3);
    }) as [string, string, string],
    type: {
      display: { fontFamily: display, fontWeight: font.display.weight, fontSize: 34, lineHeight: 40, letterSpacing: font.display.letterSpacing, textTransform: transform, color: colors.text },
      title: { fontFamily: display, fontWeight: font.display.weight, fontSize: 20, lineHeight: 26, letterSpacing: font.display.letterSpacing * 0.6, textTransform: transform, color: colors.text },
      body: { fontFamily: body, fontSize: 15, lineHeight: 22, color: colors.text },
      label: { fontFamily: body, fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase', color: colors.textMuted },
      number: { fontFamily: display, fontWeight: font.display.weight, fontSize: 44, lineHeight: 50, color: colors.text, fontVariant: ['tabular-nums'] },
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
