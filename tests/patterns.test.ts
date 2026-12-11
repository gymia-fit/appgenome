import { describe, expect, it } from 'vitest';
import { arrangeBlocks, arrangeDestinations, checkPatterns, type PatternRule } from '../src/engine/patterns';

const r = (rule: Omit<PatternRule, 'title' | 'source'> & Record<string, unknown>): PatternRule =>
  ({ title: rule.id, source: 'https://example.org', ...rule }) as PatternRule;

describe('arrange', () => {
  it('puts nav-last intents at the end, in rule order', () => {
    const rules = [r({ id: 'acct', kind: 'nav-last', intents: ['profile'] })];
    expect(arrangeDestinations(['home', 'profile', 'train', 'shop'], rules)).toEqual(['home', 'train', 'shop', 'profile']);
  });

  it('respects before, keeping preference otherwise', () => {
    const rules = [r({ id: 'b', kind: 'before', first: 'cta', then: 'feed' })];
    expect(arrangeBlocks('home', ['feed', 'stats', 'cta'], rules)).toEqual(['stats', 'cta', 'feed']);
  });

  it('separates apart blocks when possible', () => {
    const rules = [r({ id: 'a', kind: 'apart', blocks: ['chart1', 'chart2'] })];
    const out = arrangeBlocks('home', ['chart1', 'chart2', 'text'], rules);
    expect(out).toEqual(['chart1', 'text', 'chart2']);
  });

  it('caps at-most and drops blocks missing their partner', () => {
    const rules = [
      r({ id: 'one-primary', kind: 'at-most', blocks: ['cta', 'big-start'], max: 1 }),
      r({ id: 'pair', kind: 'needs', block: 'rank', needs: ['feed'] }),
    ];
    expect(arrangeBlocks('home', ['cta', 'big-start', 'rank', 'stats'], rules)).toEqual(['cta', 'stats']);
  });

  it('brings an early block into the window', () => {
    const rules = [r({ id: 'e', kind: 'early', blocks: ['cta'], within: 2 })];
    expect(arrangeBlocks('home', ['a', 'b', 'c', 'cta'], rules).indexOf('cta')).toBeLessThan(2);
  });

  it('keeps pinned blocks first and scopes rules to their screen', () => {
    const rules = [r({ id: 'b', kind: 'before', screen: 'train', first: 'x', then: 'y' })];
    expect(arrangeBlocks('home', ['y', 'x'], rules, ['hero'])).toEqual(['y', 'x']);
    expect(arrangeBlocks('train', ['hero', 'y', 'x'], rules, ['hero'])).toEqual(['hero', 'x', 'y']);
  });

  it('arranged output always passes its own check', () => {
    const rules = [
      r({ id: 'b', kind: 'before', first: 'cta', then: 'feed' }),
      r({ id: 'a', kind: 'apart', blocks: ['chart1', 'chart2'] }),
      r({ id: 'e', kind: 'early', blocks: ['cta'], within: 2 }),
    ];
    const blocks = arrangeBlocks('home', ['feed', 'chart1', 'chart2', 'stats', 'cta'], rules);
    expect(checkPatterns({ navigation: { destinations: ['home'] }, screens: { home: { blocks } } }, rules)).toEqual([]);
  });
});

describe('check', () => {
  it('reports each kind with its level', () => {
    const rules = [
      r({ id: 'acct', kind: 'nav-last', intents: ['profile'] }),
      r({ id: 'one', kind: 'at-most', blocks: ['cta', 'big'], max: 1, level: 'error' }),
    ];
    const v = checkPatterns({ navigation: { destinations: ['home', 'profile', 'train'] }, screens: { home: { blocks: ['cta', 'big'] } } }, rules);
    expect(v.map((x) => [x.rule, x.level])).toEqual([['acct', 'warn'], ['one', 'error']]);
  });
});

describe('fitness catalog patterns', async () => {
  const { fitnessCatalog } = await import('../src/domain/fitness/catalog');
  const { generateSpec } = await import('../src/engine/generate');
  const { validateSpec } = await import('../src/engine/validate');
  const { seededRandom, STYLE_DIMS } = await import('../src/engine/vector');

  const blockIds = new Set(fitnessCatalog.screens.flatMap((s) => (s.blocks ?? []).map((b) => b.id)));
  const intentIds = new Set(fitnessCatalog.intents.map((i) => i.id));

  it('every rule names real blocks and intents, and cites a source', () => {
    for (const rule of fitnessCatalog.patterns ?? []) {
      const names =
        rule.kind === 'nav-last' ? rule.intents
        : rule.kind === 'before' ? [rule.first, rule.then]
        : rule.kind === 'needs' ? [rule.block, ...rule.needs]
        : rule.kind === 'nav-max' ? []
        : rule.blocks;
      const known = rule.kind === 'nav-last' ? intentIds : blockIds;
      for (const n of names) expect(known.has(n), `${rule.id}: ${n}`).toBe(true);
      expect(rule.source).toMatch(/^https:\/\//);
    }
  });

  it('tab labels are one or two short words (NN/g, Apple)', () => {
    for (const i of fitnessCatalog.intents.filter((x) => x.kind === 'destination')) {
      expect(i.label.split(/\s+/).length, i.label).toBeLessThanOrEqual(2);
      expect(i.label.length, i.label).toBeLessThanOrEqual(12);
    }
  });

  it('120 random gyms come out with no pattern warnings', () => {
    const random = seededRandom(11);
    const found: string[] = [];
    for (let i = 0; i < 120; i += 1) {
      const vector = Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as Parameters<typeof generateSpec>[0]['vector'];
      const features = { community: random() > 0.4, shop: random() > 0.5, checkin: random() > 0.3, classes: random() > 0.5, nutrition: random() > 0.6, coach: random() > 0.6, body: random() > 0.6, wearables: random() > 0.7 };
      const spec = generateSpec({ id: `g${i}`, name: 'Gym', primary: '#3366cc', vector, features }, fitnessCatalog);
      for (const issue of validateSpec(spec, fitnessCatalog)) if (issue.code.startsWith('pattern.')) found.push(`${spec.screens.home?.archetype} ${issue.message}`);
    }
    expect(found.slice(0, 5)).toEqual([]);
  });
});
