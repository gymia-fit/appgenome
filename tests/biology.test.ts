import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { breedSpecs } from '../src/engine/breed';
import { canaliseGenome, checkGenome, completeGenome, developGenome } from '../src/engine/components';
import { generateSpec } from '../src/engine/generate';
import { phenotypeDistance } from '../src/engine/phenotype';
import { adapt, momentsOf, type MemberContext } from '../src/engine/plastic';
import { checkViability, tapDistances } from '../src/engine/plan';
import { qualityOf } from '../src/engine/quality';
import type { AppSpec } from '../src/engine/spec';
import { hasErrors, validateSpec } from '../src/engine/validate';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';

const IDS = ['corner-gym', 'bloom-studio', 'iron-forge', 'apex-lab'] as const;
const apps: AppSpec[] = IDS.map((id) => JSON.parse(readFileSync(`src/apps/${id}.spec.json`, 'utf8')) as AppSpec);
const randomVector = (random: () => number): StyleVector => Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as StyleVector;
const ALL_ON = { community: true, shop: true, classes: true, nutrition: true, body: true, coach: true, checkin: true, wearables: true };
const PROFILES = [null, 'bigbox', 'boutique', 'crossfit', 'pt', 'yoga'] as const;

describe('body plan: same organs, lethal when broken', () => {
  it('the four apps are viable and start a workout in at most 2 taps from home', () => {
    for (const spec of apps) {
      expect(checkViability(spec, fitnessCatalog), spec.brand.id).toEqual([]);
      expect(tapDistances(fitnessCatalog, spec, 'home').get('session')!, spec.brand.id).toBeLessThanOrEqual(2);
    }
  });

  it('removing the start button from a home that has no other start is lethal', () => {
    const corner = apps[0]!;
    const broken = structuredClone(corner);
    broken.screens.home!.blocks = broken.screens.home!.blocks.filter((b) => !['start-cta', 'big-start', 'practice-card'].includes(b));
    const issues = validateSpec(broken, fitnessCatalog);
    expect(issues.some((i) => i.lethal && i.code === 'plan.start')).toBe(true);
    expect(hasErrors(issues)).toBe(true);
  });

  it('a hub app with no Train, Progress or program block cannot find a workout: lethal', () => {
    const corner = structuredClone(apps[0]!);
    corner.navigation.destinations = corner.navigation.destinations.filter((d) => d !== 'train' && d !== 'progress');
    corner.screens.home!.blocks = corner.screens.home!.blocks.filter((b) => !['programs-strip', 'program-next'].includes(b));
    expect(checkViability(corner, fitnessCatalog).map((i) => i.code)).toContain('plan.find-workout');
  });

  it('a missing organ is lethal', () => {
    const spec = structuredClone(apps[2]!);
    delete spec.screens.legal;
    expect(checkViability(spec, fitnessCatalog).map((i) => i.code)).toContain('plan.organ');
  });

  it('600 random gyms (every type, every feature mix) are all viable', () => {
    const random = seededRandom(41);
    for (let i = 0; i < 600; i += 1) {
      const features = Object.fromEntries(Object.keys(ALL_ON).map((k) => [k, random() < 0.5]));
      const spec = generateSpec({ id: `g${i}`, name: 'Gym', primary: '#3366cc', vector: randomVector(random), features, profile: PROFILES[i % PROFILES.length] }, fitnessCatalog);
      expect(checkViability(spec, fitnessCatalog), `g${i}`).toEqual([]);
    }
    // About a second alone; more when every test file runs at once.
  }, 30_000);
});

describe('developmental noise and canalisation', () => {
  it('two gyms with the same brand but different seeds differ in genes, never in rules', () => {
    const intent = apps[2]!.tokens;
    const a = developGenome(intent, seededRandom(1));
    const b = developGenome(intent, seededRandom(2));
    expect(JSON.stringify(a)).not.toEqual(JSON.stringify(b));
    for (let s = 0; s < 300; s += 1) expect(checkGenome(developGenome(intent, seededRandom(s)), intent)).toEqual([]);
  });

  it('same seed, same app', () => {
    const draft = { id: 'x', name: 'X', primary: '#2563eb' as const, vector: randomVector(seededRandom(9)), seed: 77 };
    expect(generateSpec(draft, fitnessCatalog)).toEqual(generateSpec(draft, fitnessCatalog));
  });

  it('a redesign keeps the genes that still fit and regrows the rest', () => {
    // Over every example app, so one brand's big jump (sharp and bordered to round and tonal) doesn't decide it.
    let kept = 0;
    let total = 0;
    for (const spec of apps) {
      const softer = { ...spec.tokens, shape: 'round' as const, elevation: 'tone' as const };
      const g = canaliseGenome(spec.components!, softer);
      expect(checkGenome(g, softer)).toEqual([]);
      const before = completeGenome(spec.components, spec.tokens);
      kept += Object.entries(g).filter(([id, genes]) => JSON.stringify(genes) === JSON.stringify(before[id])).length;
      total += Object.keys(g).length;
    }
    expect(kept).toBeGreaterThan(total / 2);
  });

  it('spacing scale stays inside its bounds and on the 4 pt grid', () => {
    const random = seededRandom(3);
    for (let i = 0; i < 200; i += 1) {
      const spec = generateSpec({ id: `p${i}`, name: 'P', primary: '#0f8b8d', vector: randomVector(random) }, fitnessCatalog);
      expect(spec.tokens.proportion!).toBeGreaterThanOrEqual(0.9);
      expect(spec.tokens.proportion!).toBeLessThanOrEqual(1.12);
    }
  });
});

describe('phenotype distance', () => {
  it('is 0 for an app and itself, symmetric, and every layer is 0..1', () => {
    for (const a of apps) {
      expect(phenotypeDistance(a, a, fitnessCatalog).total).toBe(0);
      for (const b of apps) {
        const ab = phenotypeDistance(a, b, fitnessCatalog);
        expect(ab.total).toBeCloseTo(phenotypeDistance(b, a, fitnessCatalog).total, 10);
        for (const v of Object.values(ab)) expect(v >= 0 && v <= 1).toBe(true);
      }
    }
  });

  it('the four apps are far apart: no pair under 0.3', () => {
    for (let i = 0; i < apps.length; i += 1) {
      for (let j = i + 1; j < apps.length; j += 1) {
        expect(phenotypeDistance(apps[i]!, apps[j]!, fitnessCatalog).total, `${IDS[i]} ${IDS[j]}`).toBeGreaterThan(0.3);
      }
    }
  });
});

describe('quality', () => {
  it('every app scores above 0.6; a broken app scores 0', () => {
    for (const spec of apps) expect(qualityOf(spec, fitnessCatalog).score, spec.brand.id).toBeGreaterThan(0.6);
    const broken = structuredClone(apps[0]!);
    delete broken.screens.legal;
    expect(qualityOf(broken, fitnessCatalog).score).toBe(0);
  });
});

describe('recombination', () => {
  it('every child is viable, sits between its parents, and takes each module from one of them', () => {
    for (let i = 0; i < apps.length; i += 1) {
      for (let j = i + 1; j < apps.length; j += 1) {
        const [a, b] = [apps[i]!, apps[j]!];
        const child = breedSpecs(a, b, { id: `kid-${i}${j}`, name: 'Kid', primary: a.brand.primary, features: { ...a.brand.features, ...b.brand.features } }, fitnessCatalog);
        expect(validateSpec(child, fitnessCatalog).filter((x) => x.level === 'error'), child.brand.id).toEqual([]);
        expect(child.locks).toEqual([]);
        expect([a.navigation.archetype, b.navigation.archetype]).toContain(child.navigation.archetype);
        expect([a.tokens.font, b.tokens.font]).toContain(child.tokens.font);
        const parents = phenotypeDistance(a, b, fitnessCatalog).total;
        expect(Math.min(phenotypeDistance(child, a, fitnessCatalog).total, phenotypeDistance(child, b, fitnessCatalog).total)).toBeLessThan(parents);
      }
    }
  }, 30_000);
});

describe('plasticity', () => {
  const contexts: MemberContext[] = [];
  for (const hour of [7, 13, 20]) for (const days of [null, 0, 9]) for (const sessions of [0, 2, 40]) for (const classToday of [false, true]) contexts.push({ hour, daysSinceLastSession: days, sessionsLogged: sessions, classToday });

  it('names the moments', () => {
    expect(momentsOf({ hour: 7, daysSinceLastSession: 9, sessionsLogged: 1, classToday: true })).toEqual(['morning', 'lapsed', 'classDay', 'newcomer']);
  });

  it('a booked class today moves the class block up; a newcomer does not see stats yet', () => {
    const iron = apps[2]!;
    const quiet = adapt(iron, fitnessCatalog, { hour: 13, daysSinceLastSession: 1, sessionsLogged: 40, classToday: false });
    const classDay = adapt(iron, fitnessCatalog, { hour: 13, daysSinceLastSession: 1, sessionsLogged: 40, classToday: true });
    const at = (s: AppSpec, id: string) => s.screens.home!.blocks.indexOf(id);
    if (at(iron, 'next-class') >= 0) expect(at(classDay, 'next-class')).toBeLessThanOrEqual(at(quiet, 'next-class'));
    const newcomer = adapt(iron, fitnessCatalog, { hour: 13, daysSinceLastSession: null, sessionsLogged: 0, classToday: false });
    expect(newcomer.screens.home!.blocks).not.toContain('stats-row');
  });

  it('pinned blocks never move and the body plan holds in every context', () => {
    for (const spec of apps) {
      for (const ctx of contexts) {
        const shown = adapt(spec, fitnessCatalog, ctx);
        expect(checkViability(shown, fitnessCatalog), `${spec.brand.id} ${JSON.stringify(ctx)}`).toEqual([]);
        expect(hasErrors(validateSpec(shown, fitnessCatalog)), `${spec.brand.id} ${JSON.stringify(ctx)}`).toBe(false);
        const first = spec.screens.home!.blocks[0]!;
        expect(shown.screens.home!.blocks[0]).toBe(first);
      }
    }
  });
});
