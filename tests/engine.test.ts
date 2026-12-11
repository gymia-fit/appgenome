import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { parseInstruction } from '../src/engine/chat';
import { CONTRAST_RULES, contrastRatio, derivePalette, ensureContrast } from '../src/engine/color';
import { generateSpec, structuralDistance } from '../src/engine/generate';
import { applyOps } from '../src/engine/ops';
import type { AppSpec, BrandInputDraft } from '../src/engine/spec';
import { hasErrors, validateSpec } from '../src/engine/validate';
import { affinity, similarity, vec } from '../src/engine/vector';

const IRON: BrandInputDraft = {
  id: 'iron',
  name: 'Iron',
  primary: '#ff4d1a',
  vector: vec({ energy: 0.8, calm: 0.2, density: 0.9, premium: 0.7, minimalism: 0.25 }),
  features: { community: true, shop: true },
};
const BLOOM: BrandInputDraft = {
  id: 'bloom',
  name: 'Bloom',
  primary: '#699476',
  vector: vec({ energy: 0.15, calm: 0.95, warmth: 0.5, minimalism: 0.85, density: 0.25 }),
  features: { community: true, shop: false },
};

const loadSpec = (id: string): AppSpec => JSON.parse(readFileSync(join(__dirname, '..', 'src', 'apps', `${id}.spec.json`), 'utf8')) as AppSpec;

describe('vectors', () => {
  it('neutral dimensions carry no opinion', () => {
    expect(affinity(vec({}), vec({ energy: 1 }))).toBe(0);
    expect(similarity(vec({ calm: 0.3 }), vec({ calm: 0.3 }))).toBe(1);
  });
});

describe('colour', () => {
  it('derived palettes pass every contrast rule for many brand colours', () => {
    for (const primary of ['#ff4d1a', '#699476', '#f5c518', '#1e3a8a', '#ffffff', '#000000', '#ec4899'] as const) {
      for (const scheme of ['dark', 'light'] as const) {
        const colors = derivePalette(primary, scheme, 0.5);
        for (const rule of CONTRAST_RULES) {
          expect(contrastRatio(colors[rule.fg], colors[rule.bg]), `${primary} ${scheme} ${rule.fg}/${rule.bg}`).toBeGreaterThanOrEqual(rule.min);
        }
      }
    }
  });

  it('ensureContrast only moves lightness until the target is met', () => {
    const fixed = ensureContrast('#777777', '#ffffff', 4.5);
    expect(contrastRatio(fixed, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('generation', () => {
  it('is deterministic', () => {
    expect(generateSpec(IRON, fitnessCatalog)).toEqual(generateSpec(IRON, fitnessCatalog));
  });

  it('turns different brands into structurally different, valid apps', () => {
    const iron = generateSpec(IRON, fitnessCatalog);
    const bloom = generateSpec(BLOOM, fitnessCatalog, { others: [iron] });
    expect(hasErrors(validateSpec(iron, fitnessCatalog))).toBe(false);
    expect(hasErrors(validateSpec(bloom, fitnessCatalog))).toBe(false);
    expect(iron.navigation.archetype).not.toBe(bloom.navigation.archetype);
    expect(iron.screens.home?.archetype).not.toBe(bloom.screens.home?.archetype);
    expect(structuralDistance(iron, bloom)).toBeGreaterThan(0.6);
  });

  it('respects features: no shop screen when the gym has no shop', () => {
    const bloom = generateSpec(BLOOM, fitnessCatalog);
    expect(bloom.screens.shop).toBeUndefined();
    expect(bloom.navigation.destinations).not.toContain('shop');
  });

  it('diversity pushes a near-identical brand to a different structure', () => {
    const first = generateSpec(IRON, fitnessCatalog);
    const twin = generateSpec({ ...IRON, id: 'iron-twin' }, fitnessCatalog, { others: [first, first, first], diversityWeight: 2 });
    expect(structuralDistance(first, twin)).toBeGreaterThan(0);
  });

  it('the committed example apps are valid and far apart', () => {
    const iron = loadSpec('iron-forge');
    const bloom = loadSpec('bloom-studio');
    expect(hasErrors(validateSpec(iron, fitnessCatalog))).toBe(false);
    expect(hasErrors(validateSpec(bloom, fitnessCatalog))).toBe(false);
    expect(structuralDistance(iron, bloom)).toBeGreaterThan(0.6);
  });
});

describe('operations', () => {
  const base = () => generateSpec(IRON, fitnessCatalog);

  it('applies a valid op and locks what it touched', () => {
    const result = applyOps(base(), [{ op: 'setNavArchetype', archetype: 'rail.top' }], fitnessCatalog);
    expect(result.rejected).toEqual([]);
    expect(result.spec.navigation.archetype).toBe('rail.top');
    expect(result.spec.locks).toContain('navigation');
  });

  it('rejects ops that would break a publish rule and rolls back', () => {
    const spec = base();
    const result = applyOps(
      spec,
      [
        { op: 'setDestinations', destinations: ['train', 'home'] },
        { op: 'removeBlock', intent: 'home', block: 'start-cta' },
        { op: 'setScreenArchetype', intent: 'home', archetype: 'train.list' },
        { op: 'teleport' },
      ],
      fitnessCatalog,
    );
    expect(result.applied).toHaveLength(1); // only removing the pinned CTA is structurally legal
    expect(result.rejected).toHaveLength(3);
    expect(result.spec.navigation.destinations).toEqual(spec.navigation.destinations);
    expect(hasErrors(result.issues)).toBe(false);
  });

  it('keeps locked choices when the style is nudged', () => {
    const locked = applyOps(base(), [{ op: 'setScreenArchetype', intent: 'home', archetype: 'home.sanctuary' }], fitnessCatalog).spec;
    const nudged = applyOps(locked, [{ op: 'nudgeStyle', dim: 'energy', delta: 0.2 }], fitnessCatalog).spec;
    expect(nudged.screens.home?.archetype).toBe('home.sanctuary');
  });

  it('a colour change re-derives a contrast-safe palette', () => {
    const result = applyOps(base(), [{ op: 'setPrimaryColor', color: '#f5c518' }], fitnessCatalog);
    expect(result.rejected).toEqual([]);
    expect(result.spec.brand.primary).toBe('#f5c518');
    expect(hasErrors(result.issues)).toBe(false);
  });
});

describe('chat instructions', () => {
  const spec = generateSpec(BLOOM, fitnessCatalog);

  it.each([
    ['make it bolder', 'nudgeStyle'],
    ['use a tab bar', 'setNavArchetype'],
    ['blue accent please', 'setPrimaryColor'],
    ['go dark', 'setScheme'],
    ['show progress as charts', 'setScreenArchetype'],
    ['remove the week dots', 'removeBlock'],
    ['rename to Bloom Yoga', 'rename'],
  ])('"%s" -> %s', (text, op) => {
    const parsed = parseInstruction(text, spec, fitnessCatalog);
    expect(parsed.ops.map((o) => o.op)).toContain(op);
  });

  it('says when it does not understand', () => {
    expect(parseInstruction('qwerty', spec, fitnessCatalog).unknown).toBe(true);
  });
});
