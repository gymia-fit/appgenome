import { describe, expect, it } from 'vitest';
import { COMPONENTS } from '../src/engine/components';
import { COMPONENT_MOTION } from '../src/engine/motion';
import {
  COMPONENT_TOKENS,
  componentSheet,
  experiment,
  flattenTokens,
  geneOptions,
  knobReach,
  libraryDistance,
  libraryIssues,
  shuffleLibrary,
  shuffleSet,
  systemOf,
  tokensOf,
  withKnobs,
} from '../src/library/engine';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

const HEAVY = 60_000;

describe('UI library', () => {
  it('every shuffle keeps every rule and the same seed gives the same library', () => {
    for (const seed of SEEDS) {
      const lib = shuffleLibrary(seed);
      expect(libraryIssues(lib), `seed ${seed}`).toEqual([]);
      expect(shuffleLibrary(seed)).toEqual(lib);
    }
  }, HEAVY);

  it('a shuffle lands far from the library on screen', () => {
    let lib = shuffleLibrary(1);
    for (const seed of SEEDS.slice(1, 8)) {
      const next = shuffleLibrary(seed, new Set(), [lib]);
      expect(libraryDistance(lib, next), `seed ${seed}`).toBeGreaterThan(0.3);
      lib = next;
    }
  }, HEAVY);

  it('a set of six differs in colour, scheme and shape', () => {
    const six = shuffleSet(1, 6);
    expect(new Set(six.map((l) => l.brand.primary)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(six.map((l) => l.tokens.shape)).size).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < six.length; i += 1) for (let j = i + 1; j < six.length; j += 1) expect(libraryDistance(six[i]!, six[j]!)).toBeGreaterThan(0.25);
  }, HEAVY);

  it('every component lists the tokens it reads, and each exists in every library', () => {
    for (const c of COMPONENTS) expect(COMPONENT_TOKENS[c.id]?.length, c.id).toBeGreaterThan(0);
    for (const seed of SEEDS.slice(0, 5)) {
      const paths = Object.keys(flattenTokens(systemOf(shuffleLibrary(seed))));
      for (const [c, prefixes] of Object.entries(COMPONENT_TOKENS))
        for (const p of prefixes) expect(paths.some((x) => x === p || x.startsWith(`${p}.`)), `${c} ${p}`).toBe(true);
    }
  }, HEAVY);

  it('a component that moves reads the tokens of every motion role it declares', () => {
    const flat = flattenTokens(systemOf(shuffleLibrary(1)));
    for (const c of COMPONENTS)
      for (const role of COMPONENT_MOTION[c.id] ?? []) expect(tokensOf(c.id, flat).some(([p]) => p.startsWith(`ui.motion.roles.${role}.`)), `${c.id} ${role}`).toBe(true);
  }, HEAVY);

  it('experiment: density moves spacing, sizes and motion together', () => {
    const lib = withKnobs(shuffleLibrary(3), { density: 'regular' });
    const { changes } = experiment(lib, 'density', 'airy');
    const paths = changes.map((c) => c.path);
    expect(paths.some((p) => p.startsWith('ui.space'))).toBe(true);
    expect(paths.some((p) => p.startsWith('size.'))).toBe(true);
    expect(paths.some((p) => p.startsWith('ui.motion.roles.enter'))).toBe(true);
    expect(paths.some((p) => p.startsWith('colors.'))).toBe(false);
  }, HEAVY);

  it('experiment: the brand colour reaches colours only; motion does not reach colours', () => {
    const lib = shuffleLibrary(5);
    const colour = experiment(lib, 'primary').changes;
    expect(colour.length).toBeGreaterThan(0);
    const isColour = (v: unknown) => typeof v === 'string' && /^(#|rgba?\()/.test(v);
    for (const c of colour) expect(isColour(c.after), c.path).toBe(true);
    expect(experiment(lib, 'motion').changes.every((p) => !p.path.startsWith('colors.'))).toBe(true);
  }, HEAVY);

  it('every input reaches some components; density and colour reach most', () => {
    const reach = knobReach(shuffleLibrary(2));
    for (const [k, v] of Object.entries(reach)) expect(v.length, k).toBeGreaterThan(0);
    expect(reach.density.length).toBeGreaterThan(COMPONENTS.length / 2);
    expect(reach.primary.length).toBeGreaterThan(COMPONENTS.length / 2);
  }, HEAVY);

  it('every brand colour and scheme the page offers keeps contrast', () => {
    const lib = shuffleLibrary(7);
    for (const primary of ['#e4572e', '#2563eb', '#0f8b8d', '#7c3aed', '#c9a227', '#e11d48', '#16a34a', '#1c1c1c', '#db2777', '#0891b2'])
      for (const scheme of ['light', 'dark']) {
        const issues = libraryIssues(withKnobs(lib, { primary, scheme })).filter((m) => /contrast/i.test(m));
        expect(issues, `${primary} ${scheme}`).toEqual([]);
      }
  }, HEAVY);

  it('a component sheet links genes to the rules they take part in', () => {
    const lib = shuffleLibrary(4);
    expect(componentSheet(lib, 'button').rules).toContain('shape-family');
    const sheet = componentSheet(lib, 'button');
    expect(sheet.tokens.length).toBeGreaterThan(5);
    expect(sheet.motion.map((m) => m.role)).toContain('press');
    const options = geneOptions(lib.components ?? {}, lib.tokens, 'button', 'shape');
    expect(options.length).toBe(3);
  }, HEAVY);

  it('switching a rule off lets the shuffle ignore it', () => {
    const off = new Set(['accent-budget']);
    for (const seed of SEEDS.slice(0, 5)) expect(libraryIssues(shuffleLibrary(seed, off), off)).toEqual([]);
  });
});
