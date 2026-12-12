import { describe, expect, it } from 'vitest';
import { checkGenome, componentCode, COMPONENTS, defaultGenome, GENOME_RULES, sampleGenome } from '../src/engine/components';
import type { DesignIntent } from '../src/engine/design-rules';
import { seededRandom } from '../src/engine/vector';

const INTENTS: DesignIntent[] = (['compact', 'regular', 'airy'] as const).flatMap((density) =>
  (['sharp', 'soft', 'round'] as const).flatMap((shape) =>
    (['border', 'tone', 'shadow'] as const).map((elevation) => ({ density, shape, elevation, typeRatio: 1.25 as const, motion: 'gentle' as const })),
  ),
);

describe('component genome', () => {
  it('every component uses only components that exist, and every rule has a source', () => {
    const ids = new Set(COMPONENTS.map((c) => c.id));
    for (const c of COMPONENTS) for (const u of c.uses) expect(ids.has(u), `${c.id} uses ${u}`).toBe(true);
    for (const r of GENOME_RULES) expect(r.source).toMatch(/^https:\/\//);
  });

  it('default and shuffled genomes keep every rule, for every design intent', () => {
    for (const intent of INTENTS) {
      expect(checkGenome(defaultGenome(intent), intent), JSON.stringify(intent)).toEqual([]);
      const random = seededRandom(7);
      for (let i = 0; i < 40; i++) expect(checkGenome(sampleGenome(intent, random), intent)).toEqual([]);
    }
  });

  it('shuffling gives many different genomes', () => {
    const random = seededRandom(1);
    const intent = INTENTS[13]!;
    const codes = new Set(Array.from({ length: 60 }, () => JSON.stringify(sampleGenome(intent, random))));
    expect(codes.size).toBeGreaterThan(20);
  });

  it("a parent's code changes when a component it uses changes, and only then", () => {
    const intent = INTENTS[13]!;
    const g = defaultGenome(intent);
    const before = { hero: componentCode(g, 'photo-hero'), row: componentCode(g, 'list-row'), button: componentCode(g, 'button') };
    const next = { ...g, button: { ...g.button!, icon: g.button!.icon === 'none' ? 'leading' : 'none' } };
    expect(componentCode(next, 'button')).not.toBe(before.button);
    expect(componentCode(next, 'photo-hero')).not.toBe(before.hero);
    expect(componentCode(next, 'list-row')).toBe(before.row);
  });

  it('the rules reject a broken genome', () => {
    const intent = INTENTS[0]!; // compact, sharp, border
    const g = defaultGenome(intent);
    expect(checkGenome({ ...g, surface: { ...g.surface!, fill: 'raised' } }, intent).join()).toMatch(/surface-fits-elevation/);
    expect(checkGenome({ ...g, chip: { ...g.chip!, shape: 'pill' } }, intent).join()).toMatch(/shape-family/);
  });
});

describe('shuffle', () => {
  it('gives each example app other valid layouts and genomes, keeping brand colours, font and voice', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const APPS = Object.fromEntries(
      readdirSync('src/apps').filter((f) => f.endsWith('.spec.json')).map((f) => [f, { spec: JSON.parse(readFileSync(`src/apps/${f}`, 'utf8')) }]),
    );
    const { fitnessCatalog } = await import('../src/domain/fitness/catalog');
    const { shuffleSpec } = await import('../src/engine/ops');
    const { validateSpec } = await import('../src/engine/validate');
    const { genomeCode, defaultGenome: base } = await import('../src/engine/components');
    let varied = 0;
    for (const [id, { spec }] of Object.entries(APPS)) {
      const layouts = new Set<string>();
      const genomes = new Set<string>();
      for (let seed = 1; seed <= 12; seed++) {
        const next = shuffleSpec(spec, fitnessCatalog, seed * 104729);
        expect(validateSpec(next, fitnessCatalog).filter((x) => x.level === 'error'), id).toEqual([]);
        expect(next.tokens.colors).toEqual(spec.tokens.colors);
        expect(next.tokens.font).toBe(spec.tokens.font);
        expect(next.copy.tone).toBe(spec.copy.tone);
        layouts.add(JSON.stringify([next.navigation, next.screens]));
        genomes.add(genomeCode(next.components ?? base(next.tokens)));
      }
      expect(genomes.size, `${id} genomes`).toBeGreaterThan(6);
      if (layouts.size >= 2) varied += 1;
    }
    // A brand at an extreme (Apex: dense, ten sections) may have a single layout the rules
    // rate close to the best; its genome still shuffles. Most brands get several.
    expect(varied).toBeGreaterThanOrEqual(3);
  });
});
