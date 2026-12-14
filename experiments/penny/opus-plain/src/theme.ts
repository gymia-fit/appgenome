import brand from '../assets/brand/brand.json';

const c = brand.colors;

/**
 * Colours come from assets/brand/brand.json. Where a brand colour is too light
 * for text or for white-on-colour buttons (accent #0f8b8d is ~4.2:1 on white),
 * the darker brand tones (accentText / logoTones.dark) are used instead so
 * every text pairing reaches at least 4.5:1.
 */
export const colors = {
  bg: c.bg,
  surface: c.surface,
  surfaceAlt: c.surfaceAlt,
  border: c.border,
  text: c.text,
  textMuted: c.textMuted,
  brand: c.accent,
  brandSoft: c.accentSoft,
  brandText: c.accentText,
  brandDark: brand.logoTones.dark,
  onBrand: '#ffffff',
  success: c.success,
  danger: c.danger,
  dangerSoft: '#fde8ea',
  successSoft: '#e3f5ea',
  focus: brand.logoTones.second,
} as const;

export const fonts = {
  display: 'DMSerifDisplay_400Regular',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const displayLetterSpacing = brand.font.display.letterSpacing;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Minimum touch target (points), per WCAG / platform guidelines. */
export const MIN_TOUCH = 44;
