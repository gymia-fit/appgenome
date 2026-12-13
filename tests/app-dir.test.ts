import { describe, expect, it } from 'vitest';
import { compileAppDir, checkSitemap, type AppDirEntry } from '../src/app-dir';
import { readAppDir } from '../src/app-dir/read';
import { buildManifest } from '../src/app-dir/manifest';
import { variantBrief } from '../src/app-dir/brief';
import type { Catalog } from '../src/engine/catalog';
import { generateSpec, orderBlocks } from '../src/engine/generate';
import { checkViability, tapDistances } from '../src/engine/plan';
import { vec } from '../src/engine/vector';
import { coffee } from '../examples/minimal/catalog';
import { catalog as generated } from '../examples/minimal/catalog.generated';

const kiosk = { id: 'kiosk', name: 'Kiosk Kids', primary: '#ff7a00', vector: vec({ energy: 0.9, playfulness: 0.9, density: 0.8, warmth: 0.8 }), features: {} } as const;
const roastery = { id: 'roastery', name: 'Slow Roastery', primary: '#5b4636', vector: vec({ calm: 0.95, minimalism: 0.9, premium: 0.85, density: 0.15 }), features: {} } as const;

const app = (extra: Partial<Extract<AppDirEntry, { file: 'app' }>['value']> = {}): AppDirEntry => ({
  file: 'app',
  value: {
    home: 'home',
    navs: [{ id: 'tabs', label: 'Tabs', minDestinations: 1, maxDestinations: 5, supportsPrimaryAction: false }],
    fonts: [{ id: 'sans', label: 'Sans', display: { family: 'sans', weight: '600', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' } }],
    tones: [{ id: 'plain', label: 'Plain' }],
    ...extra,
  },
});
const page = (segments: string[], value = {}): AppDirEntry => ({ file: 'page', segments, value });

describe('app directory', () => {
  it('compiles the coffee folders into the hand-written coffee catalog', async () => {
    const compiled = compileAppDir(await readAppDir('examples/minimal/app'));
    expect(compiled.issues).toEqual([]);
    expect(compiled.catalog).toEqual(coffee);
  });

  it('generates the same apps from the folders as from the hand-written catalog', () => {
    const a = generateSpec(kiosk, coffee);
    const b = generateSpec(kiosk, generated);
    expect(b.fingerprint).toBe(a.fingerprint);
    expect(generateSpec(roastery, generated, { others: [b] }).fingerprint).toBe(generateSpec(roastery, coffee, { others: [a] }).fingerprint);
  });

  it('keeps the committed generated catalog up to date', async () => {
    const compiled = compileAppDir(await readAppDir('examples/minimal/app'));
    expect(JSON.parse(JSON.stringify(compiled.catalog))).toEqual(JSON.parse(JSON.stringify(generated)));
  });

  it('reads relationships from the folders', () => {
    const { catalog, issues } = compileAppDir([
      app({ primaryAction: 'session' }),
      page(['home'], { priority: 10, required: true }),
      page(['train'], { priority: 9 }),
      page(['train', 'workout', '[id]']),
      page(['train', 'workout', '[id]', 'exercise', '[id]']),
      page(['(flows)', 'session'], { alsoFrom: ['home', 'train'] }),
      page(['profile'], { alsoFrom: ['home'], priority: 4, reach: { fromHome: 2 } }),
      page(['profile', 'legal'], { required: true }),
      { file: 'rules', segments: ['home'], value: [{ kind: 'at-most', blocks: ['a', 'b'], max: 1, title: 'One primary action', source: 'Material 3' }] },
    ]);
    expect(issues).toEqual([]);
    const by = (id: string) => catalog.intents.find((i) => i.id === id)!;
    expect(by('train')).toMatchObject({ kind: 'destination' });
    expect(by('train').reachableVia).toBeUndefined();
    expect(by('workout')).toMatchObject({ kind: 'detail', reachableVia: ['train'] });
    expect(by('exercise')).toMatchObject({ kind: 'detail', reachableVia: ['workout'] });
    expect(by('session')).toMatchObject({ kind: 'flow', reachableVia: ['home', 'train'] });
    expect(by('profile')).toMatchObject({ kind: 'destination', reachableVia: ['home'] });
    expect(by('legal')).toMatchObject({ kind: 'detail', reachableVia: ['profile'], required: true });
    expect(catalog.patterns).toEqual([{ kind: 'at-most', blocks: ['a', 'b'], max: 1, title: 'One primary action', source: 'Material 3', id: 'home.at-most.1', screen: 'home' }]);
    expect(catalog.plan?.journeys).toContainEqual(expect.objectContaining({ id: 'reach-profile', from: 'home', to: 'profile', maxTaps: 2 }));
    // A page with no layouts gets one that shows all its blocks.
    expect(catalog.screens.map((s) => s.id)).toContain('legal.default');
  });

  it('refuses links to pages that do not exist', () => {
    const { issues } = compileAppDir([
      app(),
      page(['home']),
      { file: 'block', segments: ['home'], name: 'promo', value: { links: ['shop'] } },
      { file: 'layout', segments: ['home'], name: 'main', value: { blocks: ['promo', 'ghost'] } },
    ]);
    expect(issues.map((i) => i.code)).toEqual(['block.links', 'layout.blocks']);
  });
});

describe('block priority', () => {
  it('moves an important block above one the brand prefers slightly', () => {
    const archetype = {
      id: 'home.main',
      intent: 'home',
      label: 'Main',
      vector: vec({}),
      minBlocks: 2,
      blocks: [
        { id: 'stylish', label: 'Stylish', vector: vec({ energy: 0.9 }) },
        { id: 'important', label: 'Important', priority: 8, vector: vec({}) },
      ],
    };
    const brand = vec({ energy: 0.9 });
    expect(orderBlocks({ ...archetype, blocks: archetype.blocks.map(({ priority: _p, ...b }) => b) }, brand, {})[0]).toBe('stylish');
    expect(orderBlocks(archetype, brand, {})[0]).toBe('important');
  });
});

describe('promotion', () => {
  // Classes is a detail page reached from a schedule behind the hub; home can show a
  // shortcut block, but the brand is sparse so the density cut-off leaves it out.
  const build = (reach: number): Catalog =>
    compileAppDir([
      app({ plan: { organs: ['home'], journeys: [] } }),
      page(['home'], { priority: 10, required: true }),
      page(['schedule'], { priority: 6 }),
      page(['schedule', 'class', '[id]'], { reach: { fromHome: reach } }),
      { file: 'block', segments: ['home'], name: '01.hero', value: {} },
      { file: 'block', segments: ['home'], name: 'quote', value: { style: { calm: 0.9 } } },
      { file: 'block', segments: ['home'], name: 'tip', value: { style: { calm: 0.9 } } },
      { file: 'block', segments: ['home'], name: 'next-class', value: { links: ['class'], style: { energy: 0.9 } } },
      { file: 'layout', segments: ['home'], name: 'main', value: { blocks: ['hero', 'quote', 'tip', 'next-class'], minBlocks: 1 } },
    ]).catalog;
  const brand = { id: 'calm', name: 'Calm', primary: '#336699', vector: vec({ calm: 0.95, energy: 0.05, density: 0.05 }), features: {} } as const;

  it('adds a shortcut block when a page is over its tap budget', () => {
    const loose = generateSpec(brand, build(3));
    expect(loose.screens.home?.blocks).not.toContain('next-class');
    const catalog = build(1);
    const tight = generateSpec(brand, catalog);
    expect(tight.screens.home?.blocks).toContain('next-class');
    expect(tapDistances(catalog, tight, 'home').get('class')).toBe(1);
    expect(checkViability(tight, catalog)).toEqual([]);
  });
});

describe('sitemap rules', () => {
  it('flags deep pages, orphans, vague labels, crowded navigation and missing home shortcuts', () => {
    const compiled = compileAppDir([
      app(),
      page(['home'], { priority: 10 }),
      ...['a', 'b', 'c', 'd', 'e'].map((id) => page([id], { priority: 6 })),
      page(['misc'], { label: 'Misc', priority: 2 }),
      page(['a', 'l1']),
      page(['a', 'l1', 'l2']),
      page(['a', 'l1', 'l2', 'l3']),
      page(['a', 'l1', 'l2', 'l3', 'l4']),
      page(['(flows)', 'lonely']),
      page(['a', 'deal'], { reach: { fromHome: 1 } }),
    ]);
    const codes = checkSitemap(compiled).map((i) => `${i.code}:${i.path}`);
    expect(codes).toEqual([
      'sitemap.depth:a/l1/l2/l3/l4',
      'sitemap.orphan:(flows)/lonely',
      'sitemap.scent:misc',
      'sitemap.core-sections:app',
      'sitemap.home-shortcut:a/deal',
    ]);
  });
});

describe('component routing', () => {
  const component = (name: string, value: object): AppDirEntry => ({ file: 'component', name, value });
  const entries: AppDirEntry[] = [
    app({ primaryAction: 'session' }),
    page(['home'], { priority: 10, required: true }),
    page(['train'], { priority: 9 }),
    page(['classes'], { priority: 8, requires: 'classes' }),
    page(['classes', 'class', '[id]']),
    page(['(flows)', 'session'], { alsoFrom: ['home', 'train'] }),
    { file: 'block', segments: ['home'], name: '01.hero', value: {} },
    { file: 'layout', segments: ['home'], name: 'main', value: { blocks: ['hero'] } },
    { file: 'layout', segments: ['home'], name: 'quiet', value: { blocks: ['hero'], routed: false } },
    component('next-class', { about: 'classes', links: ['class'], priority: 8 }),
    component('start', { links: ['session'], priority: 5 }),
    component('streak', { about: 'train', priority: 3 }),
    component('pinned-note', { on: ['train'] }),
    component('self-link', { about: 'train', links: ['train'] }),
    component('loose', {}),
  ];
  const compiled = compileAppDir(entries);
  const where = (id: string) => compiled.routes.filter((r) => r.component === id).map((r) => `${r.page}:${r.rule}`);

  it('places each component by the rules', () => {
    expect(where('next-class')).toEqual(['classes:own-page', 'home:home']);
    expect(where('start')).toEqual(['home:entry', 'train:entry']);
    expect(where('streak')).toEqual(['train:own-page']);
    expect(where('pinned-note')).toEqual(['train:explicit']);
    expect(where('self-link')).toEqual([]);
    expect(compiled.issues.filter((i) => i.code === 'component.unplaced').map((i) => i.path)).toEqual(['components/self-link', 'components/loose']);
  });

  it('adds routed components to layouts, unless a layout opts out', () => {
    const blocks = (id: string) => compiled.catalog.screens.find((s) => s.id === id)?.blocks?.map((b) => b.id);
    expect(blocks('home.main')).toEqual(['hero', 'next-class', 'start']);
    expect(blocks('home.quiet')).toEqual(['hero']);
    expect(blocks('train.default')).toEqual(['start', 'streak', 'pinned-note']);
  });

  it('inherits the feature flag of the page it is about', () => {
    const next = compiled.catalog.screens.find((s) => s.id === 'home.main')?.blocks?.find((b) => b.id === 'next-class');
    expect(next?.requiresFeature).toBe('classes');
    const brand = { id: 'b', name: 'B', primary: '#336699', vector: vec({ density: 1 }), features: {} } as const;
    const spec = generateSpec(brand, compiled.catalog);
    expect(Object.values(spec.screens).flatMap((s) => s.blocks)).not.toContain('next-class');
  });

  it('refuses components that name missing pages', () => {
    const { issues } = compileAppDir([...entries, component('ghost', { about: 'shop' })]);
    expect(issues).toContainEqual(expect.objectContaining({ code: 'component.page', path: 'components/ghost' }));
  });
});

describe('variants', () => {
  const dense = { id: 'dense', name: 'Dense', primary: '#336699', vector: vec({ density: 0.95, premium: 0.2 }), features: { classes: true } } as const;
  const airy = { id: 'airy', name: 'Airy', primary: '#336699', vector: vec({ density: 0.05, premium: 0.95 }), features: { classes: true } } as const;
  const load = async () => readAppDir('tests/fixtures/app-dir');

  it('reads variants beside their component, and keeps AI ones out until reviewed', async () => {
    const entries = await load();
    const next = entries.find((e) => e.file === 'component');
    expect(next?.file === 'component' && next.variants?.map((v) => v.id)).toEqual(['compact', 'poster']);
    const compiled = compileAppDir(entries);
    expect(compiled.issues.map((i) => `${i.code}:${i.path}`)).toEqual(['variant.unreviewed:components/next-class.poster.ts']);
    const block = compiled.catalog.screens.find((s) => s.id === 'home.default')?.blocks?.find((b) => b.id === 'next-class');
    expect(block?.variants?.map((v) => v.id)).toEqual(['compact']);
    expect(Object.keys(compiled.components.blocks)).toEqual(['components/next-class', 'components/next-class#compact']);
  });

  it('draws each block in the variant closest to the brand', async () => {
    const entries = await load();
    const { catalog } = compileAppDir(entries);
    expect(generateSpec(dense, catalog).screens.home?.variants).toEqual({ 'next-class': 'compact' });
    expect(generateSpec(airy, catalog).screens.home?.variants).toBeUndefined();
    // Once a person reviews the AI variant, brands it suits get it.
    const reviewed = entries.map((e) =>
      e.file === 'component' ? { ...e, variants: e.variants?.map((v) => (v.id === 'poster' ? { ...v, value: { ...v.value, reviewed: true } } : v)) } : e,
    );
    expect(generateSpec(airy, compileAppDir(reviewed).catalog).screens.home?.variants).toEqual({ 'next-class': 'poster' });
  });

  it('reports a wrong field in the file that has it', () => {
    const { issues } = compileAppDir([
      app(),
      page(['home'], { priority: 'high' }),
      { file: 'component', name: 'promo', value: { about: 'home', colour: 'red' } as never, variants: [{ id: 'big', value: { author: 'robot' } as never }] },
    ]);
    const schema = issues.filter((i) => i.code === 'schema').map((i) => `${i.path} ${i.message.split(':')[0]}`);
    expect(schema).toEqual(['home/page.ts priority', 'components/promo.ts (file)', 'components/promo.big.ts author']);
  });

  it('writes a manifest an AI can work from', async () => {
    const entries = await load();
    const compiled = compileAppDir(entries);
    const manifest = buildManifest(compiled, entries, compiled.issues, (f) => f.replace(/^.*app-dir\//, ''));
    const part = manifest.parts.find((p) => p.id === 'next-class')!;
    expect(part).toMatchObject({ kind: 'component', describe: expect.stringContaining('next class'), props: { title: 'string' }, component: 'components/next-class.tsx' });
    expect(part.variants.map((v) => [v.id, v.author, v.reviewed, v.inUse])).toEqual([['compact', 'developer', false, true], ['poster', 'ai', false, false]]);
    expect('routes' in part && part.routes.map((r) => r.page)).toEqual(['classes', 'home']);
    expect(Object.keys(manifest.schemas)).toEqual(['page', 'block', 'component', 'variant', 'layout']);
    expect(JSON.parse(JSON.stringify(manifest))).toBeTruthy();
  });

  it('writes a brief with the props and the rules', () => {
    const brief = variantBrief({ name: 'next-class', path: 'components/next-class', variant: 'big', config: { describe: 'Next class.', props: { title: 'string' }, links: ['class'] } });
    expect(brief).toContain('title: string;');
    expect(brief).toContain('It may open: class.');
    expect(brief).toContain('No literal colours');
  });
});
