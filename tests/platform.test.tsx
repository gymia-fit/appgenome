// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { checkGenome, COMPONENTS, defaultGenome, GENOME_RULES, platformGenome } from '../src/engine/components';
import { PLATFORM_ONLY_OPTIONS, PLATFORM_RULES, PLATFORMS, platformOptions, type DesignPlatform } from '../src/engine/platform';
import { genomeFor, specFor } from '../src/engine/platform-spec';
import { createBrand } from '../src/library/brand';
import { shuffleLibrary } from '../src/library/engine';
import { themeFrom } from '../src/runtime/theme';
import { fitnessCatalog } from '../src/domain/fitness/catalog';

const COLOURS = ['#2f6fdb', '#ff4d1a', '#699476', '#22d2ed', '#8b5cf6', '#e11d48', '#0f766e', '#ca8a04'] as const;
/** Many brands: every colour with several seeds, so every shape, density, depth and motion turns up. */
const BRANDS = COLOURS.flatMap((primary, i) => Array.from({ length: 5 }, (_, s) => createBrand({ name: `Brand ${i}-${s}`, primary, seed: i * 101 + s })));

/** The rules that are stronger than brand fit on a platform. */
const strongOn = (p: DesignPlatform) => PLATFORM_RULES.filter((r) => r.only?.includes(p));

describe('platform rules', () => {
  it('cover every component, each with a source', () => {
    const covered = new Set(PLATFORM_RULES.map((r) => r.component));
    for (const c of COMPONENTS) expect(covered.has(c.id), c.id).toBe(true);
    for (const r of PLATFORM_RULES) {
      expect(r.source, r.id).toMatch(/^https:\/\//);
      const def = [...COMPONENTS].find((c) => c.id === r.component);
      const options = def?.genes[r.gene] ?? (r.component === 'field' || r.component === 'motion' || r.component === 'icon' || r.component === 'glyph' ? undefined : []);
      for (const list of Object.values(r.native)) for (const o of list) if (options) expect(options, `${r.id}: ${o}`).toContain(o);
      // A rule that forbids options says so.
      if (r.only?.length) expect(r.title, r.id).toMatch(/stronger than brand fit/);
    }
  });

  it('let remixes vary every part a platform leaves open, not just the first native option', () => {
    const seen = new Map<string, Set<string>>();
    for (let seed = 2; seed < 42; seed += 1) {
      const spec = specFor(shuffleLibrary(seed), 'web');
      for (const [c, genes] of Object.entries(genomeFor(spec))) for (const [k, v] of Object.entries(genes ?? {})) seen.set(`${c}.${k}`, (seen.get(`${c}.${k}`) ?? new Set()).add(String(v)));
    }
    expect(seen.get('side-nav.indicator')!.size).toBeGreaterThanOrEqual(4);
    expect(seen.get('button.shape')!.size).toBeGreaterThanOrEqual(2);
    const locked = new Set(PLATFORM_RULES.filter((r) => r.only?.includes('web') && r.native.web!.length === 1).map((r) => `${r.component}.${r.gene}`));
    const stuck = COMPONENTS.flatMap((d) => Object.entries(d.genes).filter(([k, o]) => o.length > 1 && !locked.has(`${d.id}.${k}`) && seen.get(`${d.id}.${k}`)!.size === 1).map(([k]) => `${d.id}.${k}`));
    // A few parts follow another part's strict rule; most of the web design must move with the brand.
    expect(stuck.length, stuck.join(', ')).toBeLessThanOrEqual(8);
  });

  it('hold on every platform genome, for many brands', () => {
    for (const brand of BRANDS)
      for (const p of PLATFORMS) {
        const genome = brand.platforms?.[p];
        expect(genome, `${brand.brand.name} ${p}`).toBeDefined();
        expect(checkGenome(genome!, { ...brand.tokens, platform: p }), `${brand.brand.name} on ${p}`).toEqual([]);
        for (const r of strongOn(p)) expect(r.native[p], `${brand.brand.name} ${r.id}`).toContain(genome![r.component]![r.gene]);
      }
  });

  it('give iOS and Android different designs for the same brand, each native', () => {
    for (const brand of BRANDS) {
      const ios = brand.platforms!.ios!;
      const android = brand.platforms!.android!;
      expect(JSON.stringify(ios)).not.toBe(JSON.stringify(android));
      expect(ios['tab-bar']).toMatchObject({ indicator: 'tint', labels: 'always', icon: 'fill-active' });
      expect(android['tab-bar']!.indicator).toBe('pill');
      expect(ios.fab!.place).toBe('inline');
      expect(ios.segmented!.style).toBe('sliding');
      expect(android.segmented!.style).toBe('outlined');
      expect(ios.sheet!.handle).toBe('bar');
      expect(ios['top-bar']).toMatchObject({ title: 'large', back: 'label' });
      expect(android['top-bar']!.back).toBe('icon');
      expect(android.motion!.press).toBe('ripple');
      expect(brand.platforms!.web!.link!.underline).toBe('always');
    }
  });

  it('keep the brand: what no platform rule touches stays as the brand chose it', () => {
    const touched = new Set(PLATFORM_RULES.map((r) => `${r.component}.${r.gene}`));
    let kept = 0;
    let total = 0;
    for (const brand of BRANDS)
      for (const p of PLATFORMS)
        for (const def of COMPONENTS)
          for (const gene of Object.keys(def.genes)) {
            if (touched.has(`${def.id}.${gene}`)) continue;
            total += 1;
            if (brand.platforms![p]![def.id]![gene] === brand.components![def.id]![gene]) kept += 1;
          }
    expect(kept / total).toBeGreaterThan(0.8);
  });

  it('are deterministic: same brand and platform, same design', () => {
    const a = createBrand({ name: 'Same', primary: '#2f6fdb', seed: 7 });
    const b = createBrand({ name: 'Same', primary: '#2f6fdb', seed: 7 });
    expect(b.platforms).toEqual(a.platforms);
    for (const p of PLATFORMS) expect(platformGenome(a.components!, a.tokens, p)).toEqual(a.platforms![p]);
  });

  it('never use an option made for another platform, nor one without a platform', () => {
    const intent = { density: 'regular', shape: 'soft', elevation: 'border', typeRatio: 1.25, motion: 'gentle' } as const;
    for (const [id, genes] of Object.entries(PLATFORM_ONLY_OPTIONS))
      for (const [gene, options] of Object.entries(genes))
        for (const [option, where] of Object.entries(options)) {
          expect(defaultGenome(intent)[id]![gene]).not.toBe(option);
          for (const brand of BRANDS) for (const p of PLATFORMS) if (!where.includes(p)) expect(brand.platforms![p]![id]![gene], `${option} on ${p}`).not.toBe(option);
          for (const p of PLATFORMS) expect(platformOptions(id, gene, [option], p)[0]!.status).toBe(where.includes(p) ? 'native' : 'never');
        }
    // The checks are in the rulebook, so the design check reports them like any other rule.
    expect(GENOME_RULES.some((r) => r.id === 'platform-only-options')).toBe(true);
  });

  it('keep a pin on every platform that allows it', () => {
    const brand = createBrand({ name: 'Pinned', primary: '#699476', seed: 3, components: { shelf: { card: 'wide' } } });
    for (const p of PLATFORMS) expect(brand.platforms![p]!.shelf!.card).toBe('wide');
  });

  it('the theme draws the platform asked for', () => {
    const brand = BRANDS[0]!;
    for (const p of PLATFORMS) {
      const theme = themeFrom(specFor(brand, p), fitnessCatalog);
      expect(theme.platform).toBe(p);
      expect(theme.genes).toEqual(brand.platforms![p]);
      expect(genomeFor(specFor(brand, p))).toEqual(brand.platforms![p]);
    }
    // A spec without stored platform genomes gets the same ones derived.
    const bare = { ...brand, platforms: undefined };
    for (const p of PLATFORMS) expect(genomeFor(specFor(bare, p))).toEqual(brand.platforms![p]);
  });
});
