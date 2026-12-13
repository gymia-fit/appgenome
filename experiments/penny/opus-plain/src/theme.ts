// Design tokens for Penny, derived from assets/brand/brand.json.
// Colours were checked for contrast: text tokens reach at least 4.5:1 on the
// surfaces they are used on, and graphic tokens at least 3:1.

export const colors = {
  bg: '#f3f8f8',
  surface: '#ffffff',
  surfaceAlt: '#e6eded',
  border: '#cedada',
  // Outline for inputs and controls: 4.7:1 on white, so the edge is visible.
  borderStrong: '#6b7575',
  text: '#111717',
  textMuted: '#585f5f',
  // Brand teal: logo and decoration (4.1:1 on white, fine for graphics).
  brand: '#0f8b8d',
  brandDark: '#01585a',
  brandLight: '#55bdbf',
  // Filled primary controls: white text on this is 5.6:1.
  accent: '#037476',
  onAccent: '#ffffff',
  accentSoft: '#d5f3f3',
  accentText: '#037476',
  success: '#02823b',
  successText: '#016b30',
  successSoft: '#e3f4ea',
  danger: '#cf3640',
  dangerText: '#b3262f',
  dangerSoft: '#fdecee',
  overlay: 'rgba(17, 23, 23, 0.45)',
} as const;

export const fonts = {
  display: 'DMSerifDisplay_400Regular',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46, letterSpacing: -0.2 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
} as const;

export type TypeVariant = keyof typeof type;

/** Minimum touch target, in points. */
export const touchTarget = 44;

/** Content column width on large (web/tablet) screens. */
export const maxContentWidth = 560;
