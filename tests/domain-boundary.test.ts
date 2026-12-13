// @vitest-environment happy-dom
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appBrandPrompt, appBrandSchema, appFromJson, createBrand, defineDomain, DESIGN_FONTS, DESIGN_TONES, skeletonAppFor, vec, type Catalog } from '../src/ui';

/**
 * The library core serves any kind of app: it must not import a domain.
 * Fitness lives in src/domain/fitness and uses the same extension point
 * (defineDomain) a third-party domain would.
 */

const ROOT = resolve(__dirname, '..');
const DOMAINS = join(ROOT, 'src', 'domain');
/** The library core: the public entry and every folder it is built from. */
const CORE = ['src/ui.ts', 'src/engine', 'src/library', 'src/rules', 'src/runtime', 'src/app-dir', 'src/archetypes/ui', 'src/archetypes/nav'];

const sourceFiles = (path: string): string[] => {
  const abs = join(ROOT, path);
  if (statSync(abs).isFile()) return [abs];
  return readdirSync(abs, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sourceFiles(relative(ROOT, join(abs, e.name))) : /\.tsx?$/.test(e.name) ? [join(abs, e.name)] : [],
  );
};

const SPECIFIER = /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g;

const importsOf = (file: string): string[] => [...readFileSync(file, 'utf8').matchAll(SPECIFIER)].map((m) => m[1] ?? m[2] ?? m[3]!).filter((s) => s.startsWith('.'));

/** A relative specifier as a file, the way Metro and tsc find it (web variants included). */
const resolveImport = (from: string, spec: string): string[] => {
  const base = resolve(dirname(from), spec);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.web.ts`, `${base}.web.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')];
  return candidates.filter((c) => existsSync(c) && statSync(c).isFile());
};

/** Forward slashes on every OS, so a failure reads the same everywhere. */
const rel = (file: string) => relative(ROOT, file).split('\\').join('/');

const inDomain = (file: string) => !relative(DOMAINS, file).startsWith('..');

describe('library core is domain-agnostic', () => {
  it('no file in the library core imports from a domain', () => {
    const offenders = CORE.flatMap(sourceFiles).flatMap((file) =>
      importsOf(file)
        .filter((spec) => resolveImport(file, spec).some(inDomain) || /(^|\/)domain\//.test(spec))
        .map((spec) => `${rel(file)} -> ${spec}`),
    );
    expect(offenders).toEqual([]);
  });

  it('nothing reachable from the public entry (src/ui.ts) is domain code', () => {
    const seen = new Set<string>();
    const queue = [join(ROOT, 'src', 'ui.ts')];
    while (queue.length) {
      const file = queue.pop()!;
      if (seen.has(file)) continue;
      seen.add(file);
      for (const spec of importsOf(file)) queue.push(...resolveImport(file, spec));
    }
    expect([...seen].filter(inDomain).map(rel)).toEqual([]);
    expect(seen.size).toBeGreaterThan(20);
  });
});

/** A domain that is not fitness, built only from the public API. */
const libraryCatalog: Catalog = {
  homeIntent: 'shelf',
  primaryActionIntent: 'scan',
  intents: [
    { id: 'shelf', label: 'Shelf', kind: 'destination', priority: 10, required: true, vector: vec({}) },
    { id: 'search', label: 'Search', kind: 'destination', priority: 8, vector: vec({ density: 0.7 }) },
    { id: 'loans', label: 'Loans', kind: 'destination', priority: 6, requiresFeature: 'loans', vector: vec({ premium: 0.4 }) },
    { id: 'scan', label: 'Scan a book', kind: 'flow', priority: 0, reachableVia: ['shelf'], vector: vec({}) },
  ],
  navs: [{ id: 'tabs', label: 'Tabs', vector: vec({}), minDestinations: 1, maxDestinations: 5, supportsPrimaryAction: true }],
  screens: [
    { id: 'shelf.grid', intent: 'shelf', label: 'Grid', vector: vec({ playfulness: 0.6 }) },
    { id: 'search.page', intent: 'search', label: 'Search', vector: vec({}) },
    { id: 'loans.page', intent: 'loans', label: 'Loans', vector: vec({}) },
    { id: 'scan.page', intent: 'scan', label: 'Scan', vector: vec({}) },
  ],
  fonts: DESIGN_FONTS,
  tones: DESIGN_TONES,
  profiles: [{ id: 'public', label: 'Public library', description: 'Free to join.', features: { loans: true } }],
};

describe('a third-party domain', () => {
  const library = defineDomain({ id: 'library', label: 'Library', catalog: libraryCatalog });
  const brand = { name: 'Paper Lantern', primary: '#2f6fdb', vector: { energy: 0.3, calm: 0.7, warmth: 0.6, minimalism: 0.5, density: 0.4, community: 0.5, premium: 0.3, playfulness: 0.4 } };

  it('builds an app with its own structure and none of fitness', () => {
    const spec = appFromJson(library, { ...brand, profile: 'public', features: { loans: true } });
    expect(spec.navigation.destinations).toContain('shelf');
    expect(spec.navigation.destinations).toContain('loans');
    expect(Object.keys(spec.screens).sort()).toEqual(['loans', 'scan', 'search', 'shelf']);
    expect(JSON.stringify(spec)).not.toMatch(/workout|gym|exercise/i);
  });

  it('checks brand JSON against its own features and profiles, and asks for them in its prompt', () => {
    const schema = appBrandSchema(library);
    expect(schema.safeParse({ ...brand, features: { loans: true } }).success).toBe(true);
    expect(schema.safeParse({ ...brand, features: { classes: true } }).success).toBe(false);
    expect(schema.safeParse({ ...brand, profile: 'crossfit' }).success).toBe(false);
    expect(appBrandPrompt(library)).toContain('"loans": boolean');
    expect(appBrandPrompt(library)).not.toMatch(/classes|crossfit/);
    expect(skeletonAppFor(library).brand.features).toEqual({ loans: true });
  });

  it('createBrand builds structure from the catalog it is given, a design only without one', () => {
    expect(Object.keys(createBrand({ primary: '#2f6fdb', catalog: library.catalog }).screens)).toContain('shelf');
    expect(Object.keys(createBrand({ primary: '#2f6fdb' }).screens)).toEqual(['home']);
  });

  it('defineDomain refuses a broken catalog', () => {
    expect(() => defineDomain({ id: 'broken', label: 'Broken', catalog: { ...libraryCatalog, homeIntent: 'nowhere' } })).toThrow(/homeIntent "nowhere"/);
    expect(() => defineDomain({ id: 'broken', label: 'Broken', catalog: { ...libraryCatalog, screens: libraryCatalog.screens.slice(1) } })).toThrow(/intent "shelf" has no screen/);
  });
});
