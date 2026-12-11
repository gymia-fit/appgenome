import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { parseInstruction } from '../src/engine/chat';
import { generateSpec, structuralDistance } from '../src/engine/generate';
import { applyOps } from '../src/engine/ops';
import { validateSpec } from '../src/engine/validate';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';

const profiles = fitnessCatalog.profiles ?? [];
const randomVector = (random: () => number): StyleVector =>
  Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as StyleVector;
const gym = (profile: string, vector: StyleVector, features: Record<string, boolean> = {}, id = 'g') =>
  generateSpec({ id, name: 'Gym', primary: '#3366cc', vector, features, profile }, fitnessCatalog);

describe('gym types', () => {
  it('has the five researched types, each with a description and aliases', () => {
    expect(profiles.map((p) => p.id)).toEqual(['bigbox', 'boutique', 'crossfit', 'pt', 'yoga']);
    for (const p of profiles) {
      expect(p.description.length).toBeGreaterThan(20);
      expect(p.aliases?.length).toBeGreaterThan(0);
    }
  });

  it("every type's rules name real blocks and cite a source", () => {
    const blocks = new Set(fitnessCatalog.screens.flatMap((s) => (s.blocks ?? []).map((b) => b.id)));
    for (const p of profiles) {
      for (const id of Object.keys(p.blocks ?? {})) expect(blocks.has(id), `${p.id}: ${id}`).toBe(true);
      for (const r of p.patterns ?? []) {
        expect(r.source).toMatch(/^https:\/\//);
        if ('blocks' in r) for (const b of r.blocks) expect(blocks.has(b), `${p.id}: ${b}`).toBe(true);
      }
    }
  });

  it('40 random gyms of each type: core tabs present, no errors, no pattern warnings', () => {
    const random = seededRandom(5);
    for (const p of profiles) {
      for (let i = 0; i < 40; i += 1) {
        const spec = gym(p.id, randomVector(random));
        for (const tab of p.tabs ?? []) expect(spec.navigation.destinations, `${p.id} ${tab}`).toContain(tab);
        const issues = validateSpec(spec, fitnessCatalog);
        expect(issues.filter((x) => x.level === 'error')).toEqual([]);
        expect(issues.filter((x) => x.code.startsWith('pattern.')).map((x) => x.message)).toEqual([]);
      }
    }
  });

  it('type steers structure: a studio leads with classes, PT gets a coach tab, a big gym shows the pass', () => {
    const v: StyleVector = { energy: 0.5, calm: 0.5, warmth: 0.5, minimalism: 0.5, density: 0.6, community: 0.5, premium: 0.5, playfulness: 0.5 };
    const yoga = gym('yoga', v);
    expect(yoga.navigation.destinations).toContain('classes');
    const pt = gym('pt', v);
    expect(pt.navigation.destinations).toContain('coach');
    const big = gym('bigbox', v);
    expect(big.screens.home?.blocks).toContain('checkin-pass');
    expect(structuralDistance(yoga, pt)).toBeGreaterThan(0.3);
  });

  it("the gym's own settings win over the type's defaults", () => {
    const v = randomVector(seededRandom(2));
    const spec = gym('bigbox', v, { classes: false });
    expect(spec.brand.features.classes).toBe(false);
    expect(spec.brand.features.checkin).toBe(true);
    expect(spec.screens.classes).toBeUndefined();
  });

  it('same type, different brands still come out different', () => {
    const random = seededRandom(9);
    const a = gym('crossfit', randomVector(random), {}, 'a');
    const b = gym('crossfit', randomVector(random), {}, 'b');
    expect(a.fingerprint).not.toBe(b.fingerprint);
  });

  it('"we are a crossfit box" in chat switches type, swaps defaults, keeps owner edits', () => {
    const v: StyleVector = { energy: 0.3, calm: 0.8, warmth: 0.7, minimalism: 0.7, density: 0.3, community: 0.5, premium: 0.3, playfulness: 0.3 };
    let spec = gym('yoga', v, { nutrition: true });
    const parsed = parseInstruction("actually we're a crossfit box", spec, fitnessCatalog);
    expect(parsed.ops).toContainEqual({ op: 'setProfile', profile: 'crossfit' });
    const result = applyOps(spec, parsed.ops, fitnessCatalog);
    expect(result.rejected).toEqual([]);
    spec = result.spec;
    expect(spec.brand.profile).toBe('crossfit');
    expect(spec.navigation.destinations).toEqual(expect.arrayContaining(['classes', 'community']));
    expect(spec.brand.features.shop).toBeUndefined();
    expect(spec.brand.features.nutrition).toBe(true);
  });
});
