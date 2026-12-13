import type { Density } from './design-rules';
import type { DesignPlatform } from './platform';

/**
 * What the platform decides under the brand: the base sizes and habits people
 * already know there. The brand still picks colour, type ratio, shape, depth
 * style and mood; the platform sets the ground they stand on (body size, touch
 * area, control heights, margins, tempo, depth, hover and haptics), so the same
 * brand reads as native on iOS, Android and the web. Every value keeps the
 * library's own floors (44 pt touch, 16 px body, the 4 pt grid).
 *
 * `none` is the brand's own design with no platform: the values the engine
 * used before platforms reached the tokens, so a spec without a platform is
 * drawn exactly as before.
 */
export type PlatformProfile = {
  /** Body text size: HIG body 17 pt, M3 body-large 16 sp, 16 px on the web. */
  body: number;
  /** The small-text size (label, caption, tab and badge text): HIG footnote 13 pt, M3 label-medium 12 sp, 13 px on the web. Null = one step under body on the brand's scale. */
  small: number | null;
  /** The smallest touch area: HIG 44 pt, M3 48 dp, 44 px on the web (WCAG 2.5.5). */
  hit: number;
  /** Visual control heights per density: button, text field, one-line row, two-line row. */
  button: Readonly<Record<Density, number>>;
  input: Readonly<Record<Density, number>>;
  row: Readonly<Record<Density, number>>;
  row2: Readonly<Record<Density, number>>;
  /** The bottom bar: HIG tab bar about 49 pt, M3 navigation bar 80 dp, a slim bar on the web. */
  tabBar: Readonly<Record<Density, number>>;
  /** The top bar: HIG navigation bar 44 pt (plus a large title), M3 top app bar 64 dp, a web header. */
  topBar: Readonly<Record<Density, number>>;
  /** Side margin floor: HIG 20 pt on phones, M3 16 dp, wider on the web. */
  gutter: number;
  /** Motion tempo against the brand's own: the web runs a little shorter (a page, not an app); phones keep the brand's (the motion rules cap it at 500 ms). */
  tempo: number;
  /** How far a pressed control shrinks, when the platform has its own habit (null = the brand's shape decides). Android's ripple comes from the genome (motion.press ripple). */
  pressScale: number | null;
  /** How strong the shadows a brand casts are on this platform (iOS lists rarely cast; M3 elevation does). */
  shadow: number;
  /** Hover layer: only where a pointer hovers. */
  hover: number;
  /** Haptics: phones only. */
  haptics: boolean;
};

const per = (compact: number, regular: number, airy: number): Readonly<Record<Density, number>> => ({ compact, regular, airy });

export const PLATFORM_PROFILE: Readonly<Record<DesignPlatform | 'none', PlatformProfile>> = {
  none: {
    body: 16,
    small: null,
    hit: 44,
    button: per(44, 48, 52),
    input: per(44, 48, 52),
    row: per(48, 56, 56),
    row2: per(64, 72, 72),
    tabBar: per(56, 64, 64),
    topBar: per(56, 56, 64),
    gutter: 16,
    tempo: 1,
    pressScale: null,
    shadow: 1,
    hover: 0.08,
    haptics: true,
  },
  ios: {
    body: 17,
    small: 13,
    hit: 44,
    button: per(44, 52, 56),
    input: per(44, 44, 48),
    row: per(44, 48, 52),
    row2: per(60, 64, 68),
    tabBar: per(48, 52, 56),
    topBar: per(44, 44, 52),
    gutter: 20,
    tempo: 1,
    pressScale: null,
    shadow: 0.5,
    hover: 0,
    haptics: true,
  },
  android: {
    body: 16,
    small: 12,
    hit: 48,
    button: per(48, 48, 56),
    input: per(56, 56, 56),
    row: per(56, 56, 64),
    row2: per(72, 72, 80),
    tabBar: per(80, 80, 80),
    topBar: per(64, 64, 64),
    gutter: 16,
    tempo: 1,
    pressScale: null,
    shadow: 1.25,
    hover: 0,
    haptics: true,
  },
  web: {
    body: 16,
    small: 13,
    hit: 44,
    button: per(44, 44, 48),
    input: per(44, 44, 48),
    row: per(44, 48, 52),
    row2: per(60, 64, 68),
    tabBar: per(56, 56, 56),
    topBar: per(56, 56, 64),
    gutter: 24,
    tempo: 0.9,
    pressScale: 0.98,
    shadow: 0.75,
    hover: 0.08,
    haptics: false,
  },
};

export const profileFor = (platform: DesignPlatform | undefined): PlatformProfile => PLATFORM_PROFILE[platform ?? 'none'];
