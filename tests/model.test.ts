import { describe, expect, it } from 'vitest';
import { checkGeneratedSitemap } from '../src/app-dir/sitemap-rules';
import type { NavArchetypeDef } from '../src/engine/catalog';
import { DESIGN_FONTS, DESIGN_TONES } from '../src/engine/design-catalog';
import { defineDomain } from '../src/engine/domain';
import { generateSpec } from '../src/engine/generate';
import { catalogFromModel, sitemapOf, taskPriority, type DomainModel } from '../src/engine/model';
import { checkViability } from '../src/engine/plan';
import { validateSpec } from '../src/engine/validate';
import { vec } from '../src/engine/vector';

/** A clinic, written the way a designer asks at a kickoff: what exists, what people do, how often, how much it matters. */
const clinic: DomainModel = {
  objects: [
    { id: 'doctor', label: 'Doctor', fields: [{ id: 'name', kind: 'person' }, { id: 'specialty', kind: 'text' }] },
    { id: 'appointment', label: 'Appointment', belongsTo: 'doctor', fields: [{ id: 'at', kind: 'time' }, { id: 'place', kind: 'place' }] },
    { id: 'result', label: 'Test result', fields: [{ id: 'status', kind: 'status' }] },
    { id: 'profile', label: 'Profile' },
  ],
  tasks: [
    { id: 'browse-doctors', label: 'Find a doctor', object: 'doctor', verb: 'browse', frequency: 'monthly', importance: 'core' },
    { id: 'view-doctor', label: 'See a doctor', object: 'doctor', verb: 'view', frequency: 'monthly', importance: 'core' },
    { id: 'book', label: 'Book an appointment', object: 'appointment', verb: 'create', frequency: 'weekly', importance: 'critical' },
    { id: 'appointments', label: 'My appointments', object: 'appointment', verb: 'browse', frequency: 'weekly', importance: 'critical' },
    { id: 'view-appointment', label: 'An appointment', object: 'appointment', verb: 'view', frequency: 'weekly', importance: 'core' },
    { id: 'check-in', label: 'Check in', object: 'appointment', verb: 'run', frequency: 'daily', importance: 'critical' },
    { id: 'results', label: 'Test results', object: 'result', verb: 'browse', frequency: 'monthly', importance: 'secondary' },
    { id: 'notifications', label: 'Notifications', object: 'profile', verb: 'manage', frequency: 'rare', importance: 'secondary' },
    { id: 'delete-account', label: 'Delete account', object: 'profile', verb: 'manage', frequency: 'rare', importance: 'occasional', required: true },
  ],
};

const NAVS: NavArchetypeDef[] = [
  { id: 'tabs', label: 'Tabs', vector: vec({}), minDestinations: 2, maxDestinations: 5, supportsPrimaryAction: true },
  { id: 'single', label: 'One screen', vector: vec({}), minDestinations: 1, maxDestinations: 1, supportsPrimaryAction: false },
];

describe('the engine designs the sitemap from the domain model', () => {
  const s = sitemapOf(clinic);
  const page = (id: string) => s.pages.find((p) => p.id === id);

  it('priority comes from how often and how much: daily + critical is 10, rare + occasional is 3', () => {
    expect(taskPriority({ frequency: 'daily', importance: 'critical' })).toBe(10);
    expect(taskPriority({ frequency: 'rare', importance: 'occasional' })).toBe(3);
  });

  it('home, then a section per browsed object, items under their collection, flows under where they start, settings under the account', () => {
    expect(page('home')).toMatchObject({ kind: 'destination', parent: null, required: true });
    expect(page('doctors')).toMatchObject({ kind: 'destination', parent: null, label: 'Doctors' });
    expect(page('doctor')).toMatchObject({ kind: 'detail', parent: 'doctors' });
    expect(page('appointment')).toMatchObject({ kind: 'detail', parent: 'appointments' });
    expect(page('book')).toMatchObject({ kind: 'flow', parent: 'appointments' });
    expect(page('check-in')).toMatchObject({ parent: 'appointment' });
    expect(page('check-in')).toMatchObject({ kind: 'flow' });
    expect(page('delete-account')).toMatchObject({ kind: 'detail', parent: 'account', required: true });
    expect(page('results')).toMatchObject({ kind: 'destination', label: 'Test results', priority: 5 });
  });

  it('the most important daily flow is the primary action; core tasks get tap budgets from home', () => {
    expect(s.primaryActionIntent).toBe('check-in');
    expect(s.plan.journeys).toContainEqual(expect.objectContaining({ id: 'check-in', from: 'home', to: 'check-in', maxTaps: 1 }));
    expect(s.plan.journeys).toContainEqual(expect.objectContaining({ id: 'appointments', to: 'appointments', maxTaps: 2 }));
    expect(s.plan.journeys.some((j) => j.id === 'notifications')).toBe(false);
    expect(s.plan.organs).toEqual(expect.arrayContaining(['home', 'delete-account']));
  });

  it('a model that does not hold together is refused where it is written', () => {
    expect(() => sitemapOf({ objects: [{ id: 'a', label: 'A', belongsTo: 'b' }, { id: 'b', label: 'B', belongsTo: 'a' }], tasks: [] })).toThrow(/belongs to itself/);
    expect(() => sitemapOf({ objects: [], tasks: [{ id: 't', label: 'T', object: 'x', verb: 'browse', frequency: 'daily', importance: 'core' }] })).toThrow(/unknown object/);
  });
});

describe('the generated sitemap is checked like a hand-made one, and builds an app', () => {
  const catalog = catalogFromModel(clinic, { navs: NAVS, screens: [], fonts: DESIGN_FONTS, tones: DESIGN_TONES });

  it('passes the sitemap rules', () => {
    expect(checkGeneratedSitemap(sitemapOf(clinic), catalog)).toEqual([]);
  });

  it('flags its own mistakes: vague labels, too many core sections', () => {
    const vague: DomainModel = { objects: [{ id: 'thing', label: 'Thing', plural: 'Stuff' }], tasks: [{ id: 'b', label: 'Stuff', object: 'thing', verb: 'browse', frequency: 'daily', importance: 'core' }] };
    expect(checkGeneratedSitemap(sitemapOf(vague), catalogFromModel(vague, { navs: NAVS, screens: [], fonts: DESIGN_FONTS, tones: DESIGN_TONES })).map((i) => i.code)).toContain('sitemap.scent');
    const crowded: DomainModel = {
      objects: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, label: id.toUpperCase() })),
      tasks: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id: `browse-${id}`, label: id, object: id, verb: 'browse' as const, frequency: 'daily' as const, importance: 'core' as const })),
    };
    expect(checkGeneratedSitemap(sitemapOf(crowded), catalogFromModel(crowded, { navs: NAVS, screens: [], fonts: DESIGN_FONTS, tones: DESIGN_TONES })).map((i) => i.code)).toContain('sitemap.core-sections');
  });

  it('every page gets a plain layout until the domain draws its own, and the domain is accepted', () => {
    expect(catalog.screens.map((x) => x.intent).sort()).toEqual(catalog.intents.map((i) => i.id).sort());
    expect(() => defineDomain({ id: 'clinic', label: 'Clinic', catalog, model: clinic })).not.toThrow();
    expect(() => defineDomain({ id: 'clinic', label: 'Clinic', catalog: { ...catalog, intents: catalog.intents.filter((i) => i.id !== 'book'), screens: catalog.screens.filter((x) => x.intent !== 'book') }, model: clinic })).toThrow(/"book" is not an intent/);
  });

  it('a brand generates a valid app on it: every top-level section reachable, the journeys within budget', () => {
    const spec = generateSpec({ id: 'north', name: 'North Clinic', primary: '#0f766e', vector: vec({ calm: 0.8 }) }, catalog);
    expect(validateSpec(spec, catalog).filter((i) => i.level === 'error')).toEqual([]);
    expect(checkViability(spec, catalog)).toEqual([]);
    expect(spec.navigation.destinations).toEqual(expect.arrayContaining(['home', 'appointments', 'doctors']));
    expect(spec.navigation.primaryAction).toBe('check-in');
  });
});

describe('any model that holds together gives a viable app', () => {
  it('40 random models: no orphan page, every journey within budget, a valid spec', async () => {
    const { seededRandom } = await import('../src/engine/vector');
    const verbs = ['browse', 'view', 'create', 'run', 'manage'] as const;
    const freq = ['daily', 'weekly', 'monthly', 'rare'] as const;
    const imp = ['critical', 'core', 'secondary', 'occasional'] as const;
    for (let n = 0; n < 40; n++) {
      const r = seededRandom(1000 + n);
      const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
      const objects = Array.from({ length: 2 + Math.floor(r() * 5) }, (_, i) => ({ id: `o${i}`, label: `Object ${i}`, ...(i > 0 && r() < 0.4 ? { belongsTo: `o${Math.floor(r() * i)}` } : {}) }));
      const tasks = Array.from({ length: 3 + Math.floor(r() * 8) }, (_, i) => ({ id: `t${i}`, label: `Task ${i}`, object: pick(objects).id, verb: pick(verbs), frequency: pick(freq), importance: pick(imp) }));
      const model: DomainModel = { objects, tasks };
      const catalog = catalogFromModel(model, { navs: NAVS, screens: [], fonts: DESIGN_FONTS, tones: DESIGN_TONES });
      const issues = checkGeneratedSitemap(sitemapOf(model), catalog).filter((i) => i.level === 'error');
      expect(issues, `model ${n} ${JSON.stringify(issues)}`).toEqual([]);
      const spec = generateSpec({ id: `m${n}`, name: `M${n}`, primary: '#3355aa', vector: vec({ energy: r(), density: r() }) }, catalog);
      expect(validateSpec(spec, catalog).filter((i) => i.level === "error"), `model ${n} ${JSON.stringify(validateSpec(spec, catalog))}`).toEqual([]);
      expect(checkViability(spec, catalog), `model ${n} ${JSON.stringify(model)}`).toEqual([]);
    }
  });
});
