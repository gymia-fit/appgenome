// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { contrastRatio, derivePalette, hexToOklch, type Hex } from '../src/engine/color';
import { checkDesignRules, designSystem, intentFrom } from '../src/engine/design-rules';
import { directionOf } from '../src/engine/locale';
import { PLATFORMS } from '../src/engine/platform';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';
import { brandJsonOf, designFromJson, type BrandJson } from '../src/library/brand-json';
import { brandFromJson, BrandJsonSchema, parseBrandJson } from '../src/domain/fitness/brand';
import { experiment, systemOf } from '../src/library/engine';
import { buildTokenMap, downstream, tokenGroup } from '../src/library/graph';
import { themeFrom } from '../src/runtime/theme';

const BASE: BrandJson = BrandJsonSchema.parse({
  name: 'Iron Yard',
  primary: '#d9480f',
  scheme: 'light',
  vector: { energy: 0.8, calm: 0.2, warmth: 0.6, minimalism: 0.4, density: 0.6, community: 0.7, premium: 0.4, playfulness: 0.3 },
});
const spec = (extra: Partial<BrandJson> = {}) => brandFromJson(BrandJsonSchema.parse({ ...BASE, ...extra }));

describe('brand.json facts beyond the look', () => {
  it('a brand without them is drawn exactly as before (the second colour is the accent)', () => {
    const s = spec();
    expect(s.tokens.colors.accent).toBe(s.tokens.colors.brand);
    expect(s.tokens.contrast).toBeUndefined();
    expect(s.tokens.minText).toBeUndefined();
    expect(s.tokens.direction).toBeUndefined();
    const { accent: _s, onAccent: _so, accentContainer: _sc, onAccentContainer: _soc, ...rest } = s.tokens.colors;
    const { accent: _p, onAccent: _po, accentContainer: _pc, onAccentContainer: _poc, ...plain } = derivePalette(BASE.primary as Hex, 'light', BASE.vector.warmth, { elevation: s.tokens.elevation });
    expect(rest).toEqual(plain);
  });

  it('every field parses, and round-trips through brandJsonOf', () => {
    const full = { ...BASE, platforms: ['ios', 'android'], secondary: '#2563eb', font: 'editorial', locale: 'ar-EG', accessibility: { contrast: 'AAA', minText: 14 }, voice: 'calm' };
    const parsed = parseBrandJson(JSON.stringify(full));
    expect(parsed.ok).toBe(true);
    const s = brandFromJson(BrandJsonSchema.parse(full));
    expect(BrandJsonSchema.parse(brandJsonOf(s))).toMatchObject({ platforms: ['ios', 'android'], secondary: '#2563eb', font: 'editorial', locale: 'ar-EG', accessibility: { contrast: 'AAA', minText: 14 }, voice: 'calm' });
  });

  it('refuses what the catalog does not know', () => {
    for (const bad of [{ font: 'comic' }, { voice: 'angry' }, { platforms: [] }, { platforms: ['ios', 'ios'] }, { accessibility: { minText: 10 } }, { locale: 'english please' }, { secondary: 'blue' }]) {
      expect(parseBrandJson(JSON.stringify({ ...BASE, ...bad })).ok, JSON.stringify(bad)).toBe(false);
    }
  });

  it('secondary: the accent roles take its hue; graphics get it at 3:1; buttons keep the brand hue', () => {
    const s = spec({ secondary: '#2563eb' });
    const hue = (h: string) => hexToOklch(h as Hex).h;
    expect(Math.abs(hue(s.tokens.colors.accentContainer) - hue('#2563eb'))).toBeLessThan(15);
    expect(Math.abs(hue(s.tokens.colors.brandContainer) - hue(s.tokens.colors.brand))).toBeLessThan(15);
    expect(contrastRatio(s.tokens.colors.accent, s.tokens.colors.bg)).toBeGreaterThanOrEqual(3);
    expect(s.tokens.colors.brand).toBe(spec().tokens.colors.brand);
  });

  it('accessibility AAA: every text colour reaches 7:1 on page and card; minText lifts the small sizes', () => {
    const s = spec({ accessibility: { contrast: 'AAA', minText: 14 } });
    const c = s.tokens.colors;
    for (const fg of [c.onSurface, c.onSurfaceMuted, c.brandText]) for (const bg of [c.bg, c.surface]) expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(6.99);
    const sys = systemOf(s);
    expect(Math.min(...Object.values(sys.type).map((t) => t.size))).toBeGreaterThanOrEqual(14);
    expect(sys.type.body.size).toBeGreaterThanOrEqual(16);
    expect(checkDesignRules(sys, s.brand.scheme).filter((f) => f.level === 'error')).toEqual([]);
  });

  it('locale: right-to-left languages mirror the app; prices and dates follow the locale', () => {
    expect(directionOf('ar-EG')).toBe('rtl');
    expect(directionOf('he')).toBe('rtl');
    expect(directionOf('en-GB')).toBe('ltr');
    const rtl = themeFrom(spec({ locale: 'ar-EG' }), fitnessCatalog);
    expect(rtl.direction).toBe('rtl');
    expect(rtl.locale).toBe('ar-EG');
    expect(themeFrom(spec({ locale: 'it' }), fitnessCatalog).direction).toBe('ltr');
  });

  it('font and voice: the brand’s pick wins over the vector’s', () => {
    const s = spec({ font: 'luxe', voice: 'coach' });
    expect(s.tokens.font).toBe('luxe');
    expect(s.copy.tone).toBe('coach');
    expect(designFromJson({ ...BASE, font: 'plain' }).tokens.font).toBe('plain');
  });

  it('platforms: genomes are made only for where the app ships', () => {
    expect(Object.keys(spec({ platforms: ['ios'] }).platforms ?? {})).toEqual(['ios']);
    expect(Object.keys(spec().platforms ?? {}).sort()).toEqual([...PLATFORMS].sort());
  });

  it('in the network, each new input moves tokens and reaches components', () => {
    const s = spec();
    const map = buildTokenMap(s);
    for (const knob of ['secondary', 'contrast', 'minText', 'direction'] as const) {
      const reached = [...downstream(map, [`in:${knob}`])].filter((id) => id.startsWith('c:'));
      expect(reached.length, knob).toBeGreaterThan(5);
    }
    const groups = new Set(experiment(s, 'contrast', 'AAA').changes.map((c) => tokenGroup(c.path)));
    expect(groups.size).toBeGreaterThanOrEqual(3);
  });

  it('300 random brands at AAA with larger text (12 to 16) and a second colour break no design rule on any platform', () => {
    const random = seededRandom(11);
    const failures: string[] = [];
    for (let i = 0; i < 50; i += 1) {
      const v = Object.fromEntries(STYLE_DIMS.map((d) => [d, Math.round(random() * 100) / 100])) as StyleVector;
      const primary = `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}` as Hex;
      const secondary = `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}` as Hex;
      const minText = 12 + (i % 5);
      for (const platform of PLATFORMS)
        for (const scheme of ['light', 'dark'] as const) {
          const intent = { ...intentFrom(v), platform, contrast: 'AAA' as const, minText };
          for (const f of checkDesignRules(designSystem(intent, derivePalette(primary, scheme, v.warmth, { elevation: intent.elevation, accent: secondary, contrast: 'AAA' })), scheme))
            if (f.level === 'error') failures.push(`${platform} ${primary}/${secondary} ${scheme} min ${minText}: ${f.message}`);
        }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});
