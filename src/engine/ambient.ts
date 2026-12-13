import { brandPalette } from './brand-palette';
import { hexToOklch, oklchToHex, type Hex, type Scheme } from './color';
import type { AppSpec } from './spec';

/**
 * Ambient design: the same brand, dressed for the hour and the weather.
 * Daylight picks light or dark; both nudge the brand colour's hue and
 * strength a little and may calm the motion. The palette is derived again
 * from the nudged colour, so every contrast rule still holds. Pure and
 * deterministic: the same brand, hour and weather give the same design.
 */

export type Daylight = 'dawn' | 'day' | 'dusk' | 'night';
export type Weather = 'clear' | 'clouds' | 'fog' | 'rain' | 'snow' | 'storm';
export type Ambient = { daylight: Daylight; weather: Weather };

export const DAYLIGHTS: readonly Daylight[] = ['dawn', 'day', 'dusk', 'night'];
export const WEATHERS: readonly Weather[] = ['clear', 'clouds', 'fog', 'rain', 'snow', 'storm'];

/** One nudge: pull the hue toward `toward` by `pull` (0..1), scale chroma, maybe set scheme and calm motion. */
type Nudge = { toward?: number; pull?: number; chroma?: number; scheme?: Scheme; calm?: boolean; warmth?: number };

/** Hues (OKLCH degrees) the light leans to. */
const HUE = { sunrise: 70, sunset: 40, night: 265, rain: 235, storm: 285 } as const;

export const DAYLIGHT_RULES: Readonly<Record<Daylight, Nudge>> = {
  dawn: { scheme: 'light', toward: HUE.sunrise, pull: 0.2, warmth: 0.2 },
  day: { scheme: 'light' },
  dusk: { scheme: 'dark', toward: HUE.sunset, pull: 0.25, warmth: 0.25 },
  night: { scheme: 'dark', toward: HUE.night, pull: 0.2, chroma: 0.85, calm: true },
};

export const WEATHER_RULES: Readonly<Record<Weather, Nudge>> = {
  clear: { chroma: 1.1 },
  clouds: { chroma: 0.75 },
  fog: { chroma: 0.55, calm: true },
  rain: { toward: HUE.rain, pull: 0.15, chroma: 0.8, calm: true },
  snow: { chroma: 0.6, warmth: -0.2 },
  storm: { toward: HUE.storm, pull: 0.2, chroma: 0.9, calm: true },
};

/** Shortest way round the hue circle from `from` toward `to`, `pull` of the way. */
export const leanHue = (from: number, to: number, pull: number): number => {
  const d = ((to - from + 540) % 360) - 180;
  return (from + d * pull + 360) % 360;
};

const MAX_CHROMA = 0.37;
/** A hue further than this from the light's hue keeps its own: an orange brand does not turn pink in the rain. */
export const MAX_LEAN_DEG = 100;
const hueGap = (a: number, b: number) => Math.abs(((b - a + 540) % 360) - 180);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const nudgeColor = (hex: Hex, n: Nudge): Hex => {
  const c = hexToOklch(hex);
  const h = n.toward !== undefined && n.pull && hueGap(c.h, n.toward) <= MAX_LEAN_DEG ? leanHue(c.h, n.toward, n.pull) : c.h;
  return oklchToHex({ l: c.l, c: Math.min(MAX_CHROMA, c.c * (n.chroma ?? 1)), h });
};

/** Hours (local) when the sky changes, used when sunrise and sunset are not known. */
export const DEFAULT_SUN = { rise: 6.5, set: 19.5 } as const;
/** How long dawn and dusk last on each side of sunrise and sunset, in hours. */
const TWILIGHT_H = 0.75;

/** The daylight at an hour of the day (0..24), given sunrise and sunset hours. */
export const daylightAt = (hour: number, sun: { rise: number; set: number } = DEFAULT_SUN): Daylight => {
  if (Math.abs(hour - sun.rise) <= TWILIGHT_H) return 'dawn';
  if (Math.abs(hour - sun.set) <= TWILIGHT_H) return 'dusk';
  return hour > sun.rise && hour < sun.set ? 'day' : 'night';
};

/** WMO weather code (as Open-Meteo reports it) to a kind of weather. */
export const weatherFromCode = (code: number): Weather => {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 2) return 'clouds';
  return 'clear';
};

/** The brand dressed for the ambient: palette, scheme and motion; structure, type and components untouched. */
export const ambientise = (spec: AppSpec, ambient: Ambient): AppSpec => {
  const light = DAYLIGHT_RULES[ambient.daylight];
  const sky = WEATHER_RULES[ambient.weather];
  const primary = nudgeColor(nudgeColor(spec.brand.primary, light), sky);
  const scheme = light.scheme ?? spec.brand.scheme;
  const warmth = clamp01(spec.brand.vector.warmth + (light.warmth ?? 0) + (sky.warmth ?? 0));
  const calm = (light.calm || sky.calm) && spec.tokens.motion === 'snappy';
  return {
    ...spec,
    brand: { ...spec.brand, scheme },
    tokens: {
      ...spec.tokens,
      colors: brandPalette(spec, { primary, scheme, warmth }),
      ...(calm ? { motion: 'gentle' as const } : {}),
    },
  };
};
