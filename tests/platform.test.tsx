// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { checkGenome, COMPONENTS, defaultGenome, GENE_GROUPS, GENOME_RULES, platformGenome } from '../src/engine/components';
import { PLATFORM_ONLY_OPTIONS, PLATFORM_OPEN, PLATFORM_RULES, PLATFORMS, platformOptions, type DesignPlatform } from '../src/engine/platform';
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
    for (const c of COMPONENTS) expect(covered.has(c.id) || Object.keys(c.genes).every((g) => PLATFORM_OPEN[`${c.id}.${g}`]), c.id).toBe(true);
    for (const r of PLATFORM_RULES) {
      expect(r.source, r.id).toMatch(/^https:\/\//);
      // A rule that forbids options says so.
      if (r.only?.length) expect(r.title, r.id).toMatch(/stronger than brand fit/);
    }
    for (const reason of Object.values(PLATFORM_OPEN)) expect(reason.length).toBeGreaterThan(0);
  });

  it('place every part: a platform rule, or a reason it is left to the brand, never both', () => {
    const ruled = new Map<string, number>();
    for (const r of PLATFORM_RULES) ruled.set(`${r.component}.${r.gene}`, (ruled.get(`${r.component}.${r.gene}`) ?? 0) + 1);
    const genes = GENE_GROUPS.flatMap((c) => Object.keys(c.genes).map((g) => `${c.id}.${g}`));
    for (const gene of genes) {
      const open = PLATFORM_OPEN[gene] !== undefined;
      expect(open || ruled.has(gene), `${gene} has neither a platform rule nor a reason`).toBe(true);
      expect(open && ruled.has(gene), `${gene} is both ruled and open`).toBe(false);
      expect(ruled.get(gene) ?? 0, `${gene} has two rules`).toBeLessThanOrEqual(1);
    }
    for (const key of [...Object.keys(PLATFORM_OPEN), ...ruled.keys()]) expect(genes, key).toContain(key);
    for (const r of PLATFORM_RULES) {
      const options = GENE_GROUPS.find((c) => c.id === r.component)!.genes[r.gene]!;
      for (const list of Object.values(r.native)) for (const o of list) expect(options, `${r.id}: ${o}`).toContain(o);
      // A strong rule names the options on every platform it binds.
      for (const p of r.only ?? []) expect(r.native[p]?.length, `${r.id} on ${p}`).toBeGreaterThan(0);
    }
  });

  it('follow the platform guides where they are firm', () => {
    for (const brand of BRANDS) {
      const { ios, android, web } = brand.platforms! as Record<DesignPlatform, Record<string, Record<string, string>>>;
      // M3 and the web: a round checkbox reads as a radio; radios have a dot.
      expect(['rounded', 'square']).toContain(android!.checkbox!.shape);
      expect(['rounded', 'square']).toContain(web!.checkbox!.shape);
      expect(android!.radio!.style).toBe('dot');
      expect(web!.radio!.style).toBe('dot');
      expect(android!['tab-bar']!.indicator).toBe('pill');
      // iOS: destructive menu items are red; action sheets are lists; the chosen day is filled.
      expect(ios!.menu!.destructive).toBe('red');
      expect(ios!['action-sheet']!.layout).toBe('list');
      expect(ios!.calendar!.selected).toBe('fill');
      // On a phone the keyboard covers the middle: the command palette opens at the top.
      expect(ios!.command!.place).toBe('top');
      expect(android!.command!.place).toBe('top');
    }
  });

  it('lean native where the guides prefer but do not insist', () => {
    // Lenient rules may keep the brand's own pick, so these hold for most brands, not all.
    const share = (p: DesignPlatform, id: string, gene: string, option: string) => BRANDS.filter((b) => b.platforms![p]![id]![gene] === option).length / BRANDS.length;
    // M3: small rounded chips even beside pill buttons; the navigation bar's pill holds a filled icon.
    expect(share('android', 'chip', 'shape', 'rounded')).toBeGreaterThan(0.5);
    expect(share('android', 'tab-bar', 'icon', 'fill-active')).toBeGreaterThan(0.5);
    // Sheets always rise in the runtime; on iOS the overlay gene (alerts, menus, messages) seldom rises.
    expect(share('ios', 'motion', 'overlay', 'rise')).toBeLessThan(0.5);
  });

  it('let the brand vary what the platform leaves open', () => {
    const distinct = (p: DesignPlatform, id: string, gene: string) => new Set(BRANDS.map((b) => b.platforms![p]![id]![gene])).size;
    // Parts the web has no convention for: they change from brand to brand there.
    for (const [id, gene] of [['button', 'shape'], ['chip', 'shape'], ['icon-tile', 'shape'], ['motion', 'press'], ['command', 'place'], ['accordion', 'icon']] as const)
      expect(distinct('web', id, gene), `web ${id}.${gene}`).toBeGreaterThan(1);
    // Parts no platform rules: they change on every platform.
    for (const [id, gene] of [['card', 'header'], ['date-tile', 'layout'], ['icon', 'weight']] as const)
      for (const p of PLATFORMS) expect(distinct(p, id, gene), `${p} ${id}.${gene}`).toBeGreaterThan(1);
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
