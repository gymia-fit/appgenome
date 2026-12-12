import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPONENTS } from '../src/engine/components';
import type { AppSpec } from '../src/engine/spec';
import { flattenTokens, shuffleLibrary, systemOf } from '../src/library/engine';
import { buildTokenMap, chainOf, downstream, tokenGroup, upstream } from '../src/library/graph';

const spec = JSON.parse(readFileSync('src/apps/iron-forge.spec.json', 'utf8')) as AppSpec;
const map = buildTokenMap(spec);

describe('token map', () => {
  it('every component is fed by at least one token and reachable from an input', () => {
    for (const c of COMPONENTS) {
      expect(map.edges.some((e) => e.to === `c:${c.id}` && e.from.startsWith('tk:')), c.id).toBe(true);
      expect([...upstream(map, [`c:${c.id}`])].some((n) => n.startsWith('in:')), c.id).toBe(true);
    }
  });

  it('every token block is read by a component; the ones no input moves are true constants', () => {
    const tokens = map.nodes.filter((x) => x.column === 'token');
    for (const n of tokens) expect(map.edges.some((e) => e.from === n.id), n.id).toBe(true);
    const fixed = tokens.filter((n) => !map.edges.some((e) => e.to === n.id && e.from.startsWith('in:')));
    // A token no input moves must really be constant: same values in every shuffled library.
    const libs = [1, 2, 3, 4, 5].map((seed) => flattenTokens(systemOf(shuffleLibrary(seed))));
    for (const n of fixed) {
      const group = n.id.slice(3);
      const values = libs.map((flat) => JSON.stringify(Object.entries(flat).filter(([p]) => tokenGroup(p) === group)));
      expect(new Set(values).size, group).toBe(1);
    }
  }, 60_000);

  it('a change plays as a chain: input, then tokens, then the components reading them, then what is built from those', () => {
    const chain = chainOf(map, spec, 'shape', spec.tokens.shape === 'round' ? 'sharp' : 'round');
    expect(chain.changes.length).toBeGreaterThan(0);
    expect(chain.step.get('in:shape')).toBe(0);
    for (const [id, step] of chain.step) {
      if (id.startsWith('tk:')) expect(step).toBe(1);
      if (id.startsWith('c:')) expect(step).toBeGreaterThanOrEqual(2);
    }
    expect([...chain.step.keys()].every((id) => downstream(map, ['in:shape']).has(id))).toBe(true);
  });

  it('colour does not move spacing; motion does not move colour', () => {
    const colour = chainOf(map, spec, 'primary', '#16a34a');
    expect([...colour.step.keys()].some((k) => k === 'tk:space')).toBe(false);
    const motion = chainOf(map, spec, 'motion', spec.tokens.motion === 'gentle' ? 'snappy' : 'gentle');
    expect([...motion.step.keys()].some((k) => k.startsWith('tk:color.'))).toBe(false);
  });
});
