import type { TextStyle } from 'react-native';
import brand from '../../assets/brand/brand.json';

export type Variant = 'ios' | 'android' | 'web';

const c = brand.colors;

/** Brand colours from assets/brand/brand.json plus a few derived tints. */
export const colors = {
  ...c,
  logoPrimary: brand.logoTones.primary,
  logoSecond: brand.logoTones.second,
  logoDark: brand.logoTones.dark,
  logoLight: brand.logoTones.light,
  /** Hairline separators (iOS) and dividers (Android). */
  separator: '#d6e2da',
  /** Android navigation bar / surface container. */
  surfaceContainer: '#e7f0ea',
  /** Brand tint used behind brand text for tonal buttons; brand text keeps > 4.5:1 on it. */
  brandTint: '#e1efe6',
  white: '#ffffff',
  ink: '#101814',
} as const;

export const fonts = {
  display: 'Fraunces_500Medium',
  displaySemi: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_400Regular_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type TextRole =
  | 'display'
  | 'largeTitle'
  | 'title'
  | 'title2'
  | 'headline'
  | 'body'
  | 'subhead'
  | 'footnote'
  | 'caption'
  | 'label'
  | 'button'
  | 'overline';

const displaySpacing = brand.font.display.letterSpacing;

/** Each platform keeps its own type scale (iOS HIG, Material 3, web), set in the brand fonts. */
export const typeScale: Record<Variant, Record<TextRole, TextStyle>> = {
  ios: {
    display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46, letterSpacing: displaySpacing },
    largeTitle: { fontFamily: fonts.display, fontSize: 34, lineHeight: 41, letterSpacing: displaySpacing },
    title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: displaySpacing },
    title2: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25, letterSpacing: displaySpacing },
    headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.4 },
    body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, letterSpacing: -0.4 },
    subhead: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
    footnote: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, letterSpacing: -0.1 },
    caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
    label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
    button: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.4 },
    overline: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, letterSpacing: -0.1, textTransform: 'uppercase' },
  },
  android: {
    display: { fontFamily: fonts.display, fontSize: 36, lineHeight: 44, letterSpacing: displaySpacing },
    largeTitle: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, letterSpacing: displaySpacing },
    title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: displaySpacing },
    title2: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, letterSpacing: displaySpacing },
    headline: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, letterSpacing: 0.15 },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, letterSpacing: 0.3 },
    subhead: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, letterSpacing: 0.25 },
    footnote: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, letterSpacing: 0.4 },
    caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
    label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
    button: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
    overline: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  },
  web: {
    display: { fontFamily: fonts.display, fontSize: 52, lineHeight: 58, letterSpacing: -1 },
    largeTitle: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, letterSpacing: -0.6 },
    title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 30, letterSpacing: displaySpacing },
    title2: { fontFamily: fonts.display, fontSize: 18, lineHeight: 26, letterSpacing: displaySpacing },
    headline: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
    subhead: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
    footnote: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
    caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
    label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
    button: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
    overline: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.8, textTransform: 'uppercase' },
  },
};

/** Platform metrics: minimum touch target, screen gutters, corner radii. */
export const metrics: Record<
  Variant,
  { touch: number; gutter: number; radius: number; rowMin: number; controlHeight: number }
> = {
  ios: { touch: 44, gutter: 16, radius: 12, rowMin: 44, controlHeight: 50 },
  android: { touch: 48, gutter: 16, radius: 16, rowMin: 56, controlHeight: 40 },
  web: { touch: 44, gutter: 24, radius: 12, rowMin: 56, controlHeight: 44 },
};

export const brandInfo = {
  name: brand.brandJson.name,
  tagline: brand.brandJson.tagline,
};
