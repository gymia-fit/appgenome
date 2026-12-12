import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { ANATOMY, componentBeauty, measureProportions, PROPORTIONS } from '../src/engine/anatomy';
import { typeFitFor } from '../src/engine/catalog';
import { COMPONENTS } from '../src/engine/components';
import { systemFor } from '../src/engine/design-rules';
import { generateSpec } from '../src/engine/generate';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';

const ids = new Set(COMPONENTS.map((c) => c.id));
const randomVector = (random: () => number): StyleVector => Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as StyleVector;

describe('component anatomy', () => {
  it('names real components, with sensible part counts', () => {
    for (const [id, parts] of Object.entries(ANATOMY)) {
      expect(ids.has(id), id).toBe(true);
      for (const p of parts) expect(p.min <= p.max && p.max >= 1, `${id}.${p.id}`).toBe(true);
    }
  });

  it('every proportion names a real component, a valid range and a source', () => {
    for (const p of PROPORTIONS) {
      expect(ids.has(p.component), p.id).toBe(true);
      expect(p.range[0]).toBeLessThan(p.range[1]);
      expect(p.source).toMatch(/https:\/\//);
    }
  });

  it('600 random brands: every component in proportion, beauty above one half', () => {
    const random = seededRandom(12);
    for (let i = 0; i < 600; i += 1) {
      const spec = generateSpec({ id: `a${i}`, name: 'A', primary: '#e11d48', vector: randomVector(random) }, fitnessCatalog);
      const system = systemFor(spec.tokens, typeFitFor(fitnessCatalog, spec.tokens.font));
      const off = measureProportions(system).filter((r) => !r.ok);
      expect(off, `a${i}`).toEqual([]);
      for (const [c, b] of Object.entries(componentBeauty(system))) expect(b, `a${i} ${c}`).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('a stat number never shrinks to its label size (the flat type scale used to give 1.6x)', () => {
    const spec = generateSpec({ id: 'flat', name: 'F', primary: '#2563eb', vector: { energy: 0.1, calm: 0.9, warmth: 0.5, minimalism: 0.9, density: 0.9, community: 0.2, premium: 0.2, playfulness: 0.1 } }, fitnessCatalog);
    const s = systemFor(spec.tokens);
    expect(s.ui.type.stat.size / s.type.label.size).toBeGreaterThanOrEqual(1.8);
  });
});
