import { errorHueFor, hexToOklch, oklchToHex, separateHue, type ColorTokens, type Hex } from './color';

/**
 * Step 1 of the visual language: the palette. A designer fixes the colours
 * first and only then decides where each one goes; this module is that first
 * step. From the brand's key colours it builds one tonal palette per family
 * (Material 3's "key colours → tonal palettes → roles"), and every colour role
 * the theme hands out (`derivePalette`) is traced back to one of them.
 *
 * Concepts it applies:
 * - a small, fixed set of families: brand, accent (the logo's second colour),
 *   neutral (greys tinted toward the brand) and the three status colours;
 * - tints and shades of the same hues instead of new colours;
 * - status hues kept apart from the brand so "danger" never reads as the brand.
 *
 * https://m3.material.io/styles/color/system/how-the-system-works
 */

/** The tones of every palette: lightness ×100 (0 black … 100 white), Material 3's 13 standard steps. */
export const PALETTE_TONES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100] as const;
export type Tone = (typeof PALETTE_TONES)[number];

export type TonalPalette = {
  /** The colour it was built from. */
  key: Hex;
  hue: number;
  chroma: number;
  tones: Record<Tone, Hex>;
};

/** The colour families, in the order a designer picks them. */
export const PALETTE_FAMILIES = ['brand', 'accent', 'neutral', 'success', 'warning', 'danger'] as const;
export type PaletteFamily = (typeof PALETTE_FAMILIES)[number];
export type Palettes = Record<PaletteFamily, TonalPalette>;

/** Status chroma: vivid enough to tell apart, never neon (the same as `derivePalette`). */
const STATUS_CHROMA = { success: 0.15, warning: 0.15, danger: 0.19 } as const;

/** How far toward the brand hue the neutrals lean (0 = grey): the same tint `derivePalette` uses. */
export const neutralChroma = (warmth = 0.3): number => 0.004 + warmth * 0.014;

const ramp = (key: Hex, hue: number, chroma: number): TonalPalette => {
  const tones = {} as Record<Tone, Hex>;
  for (const t of PALETTE_TONES) tones[t] = oklchToHex({ l: t / 100, c: t === 0 || t === 100 ? 0 : chroma, h: hue });
  return { key, hue, chroma, tones };
};

/**
 * The brand's palettes. `primary` is the brand colour, `accent` the logo's
 * second colour (absent = the brand's own), `warmth` how much the greys lean
 * toward the brand.
 */
export const definePalettes = (brand: { primary: Hex; accent?: Hex; warmth?: number }): Palettes => {
  const b = hexToOklch(brand.primary);
  const a = brand.accent ? hexToOklch(brand.accent) : b;
  const status = (family: 'success' | 'warning' | 'danger', hue: number): TonalPalette => {
    const c = STATUS_CHROMA[family];
    return ramp(oklchToHex({ l: 0.6, c, h: hue }), hue, c);
  };
  return {
    brand: ramp(brand.primary, b.h, b.c),
    accent: ramp(brand.accent ?? brand.primary, a.h, a.c),
    neutral: ramp(oklchToHex({ l: 0.5, c: neutralChroma(brand.warmth), h: b.h }), b.h, neutralChroma(brand.warmth)),
    success: status('success', separateHue(150, b.h)),
    warning: status('warning', separateHue(75, b.h)),
    danger: status('danger', errorHueFor(b.h)),
  };
};

/** Which palette each colour role is drawn from. Text and icons on a fill are neutral (white or near-black). */
export const ROLE_PALETTE: Record<keyof ColorTokens, PaletteFamily> = {
  bg: 'neutral', surface: 'neutral', surfaceRaised: 'neutral', surfaceSunken: 'neutral',
  onSurface: 'neutral', onSurfaceMuted: 'neutral', outline: 'neutral', outlineStrong: 'neutral', focus: 'brand', scrim: 'neutral',
  brand: 'brand', onBrand: 'neutral', brandContainer: 'brand', onBrandContainer: 'brand', brandText: 'brand',
  accent: 'accent', onAccent: 'neutral', accentContainer: 'accent', onAccentContainer: 'accent',
  success: 'success', onSuccess: 'neutral', successContainer: 'success', onSuccessContainer: 'success',
  warning: 'warning', onWarning: 'neutral', warningContainer: 'warning', onWarningContainer: 'warning',
  danger: 'danger', onDanger: 'neutral', dangerContainer: 'danger', onDangerContainer: 'danger',
};

/** Below this chroma a colour reads as grey and its hue means nothing. */
const GREY = 0.03;
/** A brand this muted (a near-black or slate logo) is drawn in greys once it is lifted for a dark page. */
const NEAR_GREY = 0.06;
/** How far a role's hue may drift from its palette's (contrast fixes move lightness, gamut trims chroma). */
export const ROLE_HUE_TOLERANCE = 20;

const hueGap = (x: number, y: number): number => {
  const d = Math.abs(x - y) % 360;
  return d > 180 ? 360 - d : d;
};

export type RoleTrace = { role: keyof ColorTokens; palette: PaletteFamily; tone: Tone; hex: Hex; onPalette: boolean };

/**
 * Where each role sits: its palette and the nearest tone. A role is on its
 * palette when it is a grey of the neutrals, or carries its palette's hue.
 */
export const traceRoles = (roles: ColorTokens, palettes: Palettes): RoleTrace[] =>
  (Object.keys(ROLE_PALETTE) as (keyof ColorTokens)[]).map((role) => {
    const family = ROLE_PALETTE[role];
    const p = palettes[family];
    const c = hexToOklch(roles[role]);
    const tone = PALETTE_TONES.reduce((best, t) => (Math.abs(t / 100 - c.l) < Math.abs(best / 100 - c.l) ? t : best), PALETTE_TONES[0]);
    const grey = c.c < GREY;
    const onPalette =
      family === 'neutral'
        ? grey || hueGap(c.h, p.hue) <= ROLE_HUE_TOLERANCE
        : grey
          ? p.chroma < NEAR_GREY
          : p.chroma < GREY || hueGap(c.h, p.hue) <= ROLE_HUE_TOLERANCE;
    return { role, palette: family, tone, hex: roles[role], onPalette };
  });
