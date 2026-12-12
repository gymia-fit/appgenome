import { describe, expect, it } from 'vitest';
import { ambientise, DAYLIGHTS, daylightAt, leanHue, weatherFromCode, WEATHERS } from '../src/engine/ambient';
import { contrastRatio, CONTRAST_RULES, hexToOklch } from '../src/engine/color';
import { generateFleet } from '../src/site/fleet';

const fleet = generateFleet();
const APP_IDS = Object.keys(fleet);

describe('ambient design', () => {
  it('reads the hour', () => {
    expect(daylightAt(3)).toBe('night');
    expect(daylightAt(6.5)).toBe('dawn');
    expect(daylightAt(13)).toBe('day');
    expect(daylightAt(19.5)).toBe('dusk');
    expect(daylightAt(23)).toBe('night');
    expect(daylightAt(5, { rise: 5, set: 21 })).toBe('dawn');
  });

  it('reads WMO weather codes', () => {
    expect([0, 1, 3, 45, 61, 81, 71, 95].map(weatherFromCode)).toEqual(['clear', 'clear', 'clouds', 'fog', 'rain', 'rain', 'snow', 'storm']);
  });

  it('leans hue the short way round', () => {
    expect(leanHue(350, 10, 0.5)).toBeCloseTo(0);
    expect(leanHue(10, 350, 0.5)).toBeCloseTo(0);
    expect(leanHue(100, 200, 0)).toBe(100);
  });

  it('keeps every contrast rule in every hour and weather, for every brand', () => {
    for (const spec of Object.values(fleet)) {
      for (const daylight of DAYLIGHTS) {
        for (const weather of WEATHERS) {
          const c = ambientise(spec, { daylight, weather }).tokens.colors;
          for (const r of CONTRAST_RULES) expect(contrastRatio(c[r.fg], c[r.bg]), `${spec.brand.id} ${daylight} ${weather} ${r.fg}/${r.bg}`).toBeGreaterThanOrEqual(r.min - 0.01);
        }
      }
    }
  });

  it('is dark at night and light by day, and changes nothing but colour, scheme and motion', () => {
    const spec = fleet[APP_IDS[0]!]!;
    const night = ambientise(spec, { daylight: 'night', weather: 'clear' });
    const day = ambientise(spec, { daylight: 'day', weather: 'clear' });
    expect(night.brand.scheme).toBe('dark');
    expect(day.brand.scheme).toBe('light');
    expect(hexToOklch(night.tokens.colors.bg).l).toBeLessThan(hexToOklch(day.tokens.colors.bg).l);
    expect(night.navigation).toEqual(spec.navigation);
    expect(night.tokens.font).toBe(spec.tokens.font);
    expect(night.components).toEqual(spec.components);
  });

  it('rain is cooler and calmer than a clear day', () => {
    const base = fleet['corner-gym']!;
    const spec = { ...base, tokens: { ...base.tokens, motion: 'snappy' as const } };
    const clear = ambientise(spec, { daylight: 'day', weather: 'clear' });
    const rain = ambientise(spec, { daylight: 'day', weather: 'rain' });
    expect(hexToOklch(rain.tokens.colors.accent).c).toBeLessThan(hexToOklch(clear.tokens.colors.accent).c);
    expect(rain.tokens.motion).toBe('gentle');
    expect(clear.tokens.motion).toBe('snappy');
  });

  it('never drags a far-away hue round the circle', () => {
    const orange = fleet['iron-forge']!;
    const h0 = hexToOklch(ambientise(orange, { daylight: 'day', weather: 'clear' }).tokens.colors.accent).h;
    const h1 = hexToOklch(ambientise(orange, { daylight: 'day', weather: 'rain' }).tokens.colors.accent).h;
    expect(Math.abs(h1 - h0)).toBeLessThan(5);
  });

  it('is deterministic', () => {
    const spec = fleet[APP_IDS[1]!]!;
    expect(ambientise(spec, { daylight: 'dusk', weather: 'snow' })).toEqual(ambientise(spec, { daylight: 'dusk', weather: 'snow' }));
  });
});
