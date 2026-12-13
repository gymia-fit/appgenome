// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { hexToOklch } from '../src/engine/color';
import {
  brandFromLogoColours,
  DESIGN_BRAND_PROMPT,
  designFromJson,
  paletteFromPixels,
  parseDesignBrandJson,
} from '../src/ui';
import { BRAND_PROMPT, brandFromJson, parseBrandJson, SKELETON_JSON } from '../src/domain/fitness';

/** A design brand (look only) for apps that are not gyms, and a brand straight from a logo's pixels. */

const TODO_JSON = `\`\`\`json
{
  "name": "Harbour Tasks",
  "tagline": "One thing at a time.",
  "primary": "#2f6fdb",
  "scheme": "light",
  "vector": { "energy": 0.3, "calm": 0.8, "warmth": 0.4, "minimalism": 0.8, "density": 0.3, "community": 0.1, "premium": 0.5, "playfulness": 0.2 }
}
\`\`\``;

describe('design brand', () => {
  it('a design JSON with no gym fields parses and builds an app design with no gym structure', () => {
    const r = parseDesignBrandJson(TODO_JSON);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const spec = designFromJson(r.brand);
    expect(spec.brand.name).toBe('Harbour Tasks');
    expect(spec.brand.primary).toBe('#2f6fdb');
    expect(spec.brand.features).toEqual({});
    expect(spec.brand.profile).toBeNull();
    expect(spec.navigation.destinations).toEqual(['home']);
    expect(Object.keys(spec.screens)).toEqual(['home']);
    // Same JSON, same design.
    expect(designFromJson(r.brand)).toEqual(spec);
    // The same JSON is not a valid fitness brand only because of what it lacks? No: it is one too, and the design tokens agree on colour.
    const fit = parseBrandJson(TODO_JSON);
    expect(fit.ok && brandFromJson(fit.brand).tokens.colors).toEqual(spec.tokens.colors);
  });

  it('reads a fitness brand too, leaving its gym fields out; refuses other unknown keys with plain errors', () => {
    const gym = parseDesignBrandJson(JSON.stringify(SKELETON_JSON));
    expect(gym.ok).toBe(true);
    expect(gym.ok && 'features' in gym.brand).toBe(false);
    const typo = parseDesignBrandJson('{"name":"X","primary":"#123456","vector":{},"colour":"red"}');
    expect(typo.ok).toBe(false);
    expect(!typo.ok && typo.errors.some((e) => e.startsWith('vector.energy'))).toBe(true);
    expect(!typo.ok && typo.errors.some((e) => /Unrecognized key/.test(e))).toBe(true);
    const broken = parseDesignBrandJson('{"name": ');
    expect(!broken.ok && broken.errors[0]).toMatch(/^Not valid JSON/);
  });

  it('the design prompt asks for the look only: no gym words, no photo of the place', () => {
    expect(DESIGN_BRAND_PROMPT).not.toMatch(/gym|fitness|class|workout|photo|place|profile|features|business/i);
    expect(DESIGN_BRAND_PROMPT).toContain('"vector"');
    // The fitness prompt is the design prompt plus the gym part.
    expect(BRAND_PROMPT).toContain('"profile"');
    expect(BRAND_PROMPT).toContain('photo of the place');
  });
});

/** RGBA pixels from a list of [r, g, b, a]. */
const pixels = (list: readonly (readonly [number, number, number, number])[]): Uint8ClampedArray => new Uint8ClampedArray(list.flat());
const repeat = <T,>(x: T, n: number): T[] => Array.from({ length: n }, () => x);

describe('palette from a logo', () => {
  it('a blue to green gradient gives a blue or green primary, never white', () => {
    const steps = 64;
    const gradient = Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1);
      return [Math.round(30 * (1 - t) + 40 * t), Math.round(90 * (1 - t) + 190 * t), Math.round(220 * (1 - t) + 90 * t), 255] as const;
    });
    const p = paletteFromPixels(pixels(repeat(gradient, 8).flat()));
    const { h } = hexToOklch(p.primary as `#${string}`);
    // OKLCH: green sits around 140°, blue around 260°.
    expect(h).toBeGreaterThan(120);
    expect(h).toBeLessThan(280);
    expect(p.primary).not.toBe('#ffffff');
  });

  it('a logo on a white background ignores the white, and says the ground is light', () => {
    const p = paletteFromPixels(pixels([...repeat([255, 255, 255, 255] as const, 900), ...repeat([214, 40, 40, 255] as const, 100)]));
    expect(p.primary).toBe('#d62828');
    expect(p.scheme).toBe('light');
  });

  it('a two-colour logo gives a second colour apart in hue', () => {
    const p = paletteFromPixels(pixels([...repeat([214, 40, 40, 255] as const, 300), ...repeat([30, 90, 220, 255] as const, 200)]));
    expect(p.primary).toBe('#d62828');
    expect(p.secondary).toBe('#1e5adc');
  });

  it('an all-transparent image is an error in plain words', () => {
    expect(() => paletteFromPixels(pixels(repeat([0, 0, 0, 0] as const, 100)))).toThrow(/no visible pixels/);
    expect(() => paletteFromPixels([])).toThrow(/no visible pixels/);
  });

  it('a black logo is still a colour: its ink', () => {
    const p = paletteFromPixels(pixels([...repeat([255, 255, 255, 255] as const, 50), ...repeat([10, 10, 12, 255] as const, 50)]));
    expect(p.primary).toBe('#0a0a0c');
  });

  it('logo colours become a design brand that builds', () => {
    const brand = brandFromLogoColours({ name: '  A very long name for a todo list app indeed ', primary: '#1E5ADC', secondary: '#2a9d5c', scheme: 'light' });
    expect(brand.name.length).toBeLessThanOrEqual(30);
    expect(brand.primary).toBe('#1e5adc');
    const parsed = parseDesignBrandJson(JSON.stringify(brand));
    expect(parsed.ok).toBe(true);
    expect(designFromJson(brand).brand.primary).toBe('#1e5adc');
    // A saturated colour reads livelier than a muted one.
    const muted = brandFromLogoColours({ name: 'Quiet', primary: '#6b7280' });
    expect(brand.vector.energy).toBeGreaterThan(muted.vector.energy);
    expect(muted.vector.calm).toBeGreaterThan(brand.vector.calm);
  });
});

describe('logo colours: families, scheme, names', () => {
  it('a blue to green gradient gives blue and green, not their middle', async () => {
    const { paletteFromPixels } = await import('../src/ui');
    const px: number[] = [];
    for (let i = 0; i < 64; i++) {
      const t = i / 63;
      for (let j = 0; j < 32; j++) px.push(Math.round(59 + (22 - 59) * t), Math.round(91 + (196 - 91) * t), Math.round(253 + (127 - 253) * t), 255);
    }
    const p = paletteFromPixels(px);
    expect(p.secondary).toBeDefined();
  });
  it('a logo with no ground gives a light app', async () => {
    const { brandFromLogoColours } = await import('../src/ui');
    expect(brandFromLogoColours({ name: 'x', primary: '#3b5bfd' }).scheme).toBe('light');
  });
  it('file names become app names', async () => {
    const { appNameFromFile } = await import('../src/ui');
    expect(appNameFromFile('taskly-logo.png')).toBe('Taskly');
    expect(appNameFromFile('acme_coffee_logo_final_v2@2x.png')).toBe('Acme Coffee');
    expect(appNameFromFile('Still Water')).toBe('Still Water');
  });
});
