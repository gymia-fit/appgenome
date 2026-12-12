import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AppSpec } from '../src/engine/spec';
import { createBrand } from '../src/library/brand';
import { libraryIssues } from '../src/library/engine';
import { buildTokenMap } from '../src/library/graph';
import { rulesOfNode, rulesOfTokenGroup } from '../src/library/rules';

const SLOW = 60_000;

describe('createBrand', () => {
  it('is deterministic and every brand it makes keeps every rule', () => {
    for (const primary of ['#e4572e', '#2563eb', '#16a34a', '#7c3aed', '#1c1c1c'] as const) {
      const a = createBrand({ name: 'Test Gym', primary });
      expect(createBrand({ name: 'Test Gym', primary })).toEqual(a);
      expect(libraryIssues(a), primary).toEqual([]);
    }
  }, SLOW);

  it('different names give different designs; overrides are applied and the result stays valid', () => {
    const a = createBrand({ name: 'North', primary: '#2563eb' });
    const b = createBrand({ name: 'South', primary: '#2563eb' });
    expect(JSON.stringify(a.tokens) === JSON.stringify(b.tokens) && JSON.stringify(a.components) === JSON.stringify(b.components)).toBe(false);
    const c = createBrand({ name: 'North', primary: '#2563eb', shape: 'round', density: 'compact', motion: 'still', scheme: 'dark' });
    expect(c.tokens.shape).toBe('round');
    expect(c.tokens.density).toBe('compact');
    expect(c.brand.scheme).toBe('dark');
    expect(libraryIssues(c)).toEqual([]);
  }, SLOW);
});

describe('rules attached to network elements', () => {
  const spec = JSON.parse(readFileSync('src/apps/bloom-studio.spec.json', 'utf8')) as AppSpec;
  const map = buildTokenMap(spec);

  it('a colour token carries its contrast rules; spacing carries the grid', () => {
    expect(rulesOfTokenGroup(spec, 'color.text').map((r) => r.id)).toContain('contrast-text-on-bg');
    expect(rulesOfTokenGroup(spec, 'space').map((r) => r.id)).toContain('grid-4pt');
  });

  it('a component carries its own variant and proportion rules before the ones through its tokens', () => {
    const rules = rulesOfNode(map, spec, 'c:button');
    const ids = rules.map((r) => r.id);
    expect(ids).toContain('shape-family');
    expect(ids).toContain('button-height-to-label');
    const firstToken = rules.findIndex((r) => r.via === 'token');
    expect(rules.slice(0, firstToken).every((r) => r.via === 'own')).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a shipped app breaks none of the rules attached anywhere', () => {
    for (const n of map.nodes) for (const r of rulesOfNode(map, spec, n.id)) expect(r.message, `${n.id} ${r.id}`).toBeNull();
  }, SLOW);
});
