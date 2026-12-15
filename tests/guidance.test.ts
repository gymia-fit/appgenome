import { describe, expect, it } from 'vitest';
import api from '../src/docs/api.json';
import { COMPONENT_DOCS } from '../src/docs/content';
import { COMPONENT_GUIDANCE } from '../src/docs/guidance';
import { RULEBOOK } from '../src/rules/registry';

describe('component usage rules', () => {
  const entries = Object.entries(COMPONENT_GUIDANCE);

  it('cover every component page, and only those', () => {
    expect(Object.keys(COMPONENT_DOCS).filter((id) => !COMPONENT_GUIDANCE[id])).toEqual([]);
    expect(Object.keys(COMPONENT_GUIDANCE).filter((id) => !COMPONENT_DOCS[id])).toEqual([]);
  });

  it('give each component 3 to 6 rules, with both a use and an avoid', () => {
    for (const [id, g] of entries) {
      expect(g.use.length, id).toBeGreaterThan(10);
      expect(g.avoid.length, id).toBeGreaterThan(10);
      expect(g.rules.length, id).toBeGreaterThanOrEqual(3);
      expect(g.rules.length, id).toBeLessThanOrEqual(6);
    }
  });

  it('keep every rule short, sourced and, when checked, by a check that exists', () => {
    for (const [id, g] of entries)
      for (const r of g.rules) {
        expect(r.text.length, `${id}: ${r.text}`).toBeLessThanOrEqual(160);
        expect(r.source, `${id}: ${r.text}`).toMatch(/^https:\/\/[^\s]+$/);
        if (r.checkedBy) expect(RULEBOOK[r.checkedBy], `${id}: ${r.checkedBy}`).toBeDefined();
      }
  });

  it('point "use instead" only at components the library exports', () => {
    const exported = new Set(Object.keys(api as Record<string, unknown>));
    for (const [id, g] of entries) for (const i of g.instead) expect(exported.has(i.component), `${id} -> ${i.component}`).toBe(true);
  });
});
