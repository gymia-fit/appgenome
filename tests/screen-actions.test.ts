import { describe, expect, it } from 'vitest';
import { catalog } from '../examples/minimal/catalog.generated';
import type { ScreenArchetypeDef } from '../src/engine/catalog';
import { generateSpec, rankActions } from '../src/engine/generate';
import { checkActions, validateSpec } from '../src/engine/validate';
import { fitnessCatalog } from '../src/domain/fitness';
import { vec } from '../src/engine/vector';
import { PageSchema, BlockSchema } from '../src/app-dir/schema';

const screen = (over: Partial<ScreenArchetypeDef>): ScreenArchetypeDef => ({ id: 'x.page', intent: 'x', label: 'X', vector: vec({}), ...over });

describe('rankActions: the engine keeps every screen to its emphasis budget', () => {
  it('the screen comes first, then blocks in display order; tone defaults to brand', () => {
    const s = screen({
      actions: [{ id: 'save', rank: 'high' }],
      blocks: [
        { id: 'a', label: 'A', vector: vec({}), actions: [{ id: 'share', rank: 'medium' }] },
        { id: 'b', label: 'B', vector: vec({}), actions: [{ id: 'remove', rank: 'low', tone: 'danger' }] },
      ],
    });
    expect(rankActions(s, ['b', 'a'])).toEqual([
      { id: 'save', rank: 'high', tone: 'brand' },
      { id: 'remove', rank: 'low', tone: 'danger' },
      { id: 'share', rank: 'medium', tone: 'brand' },
    ]);
  });

  it('a second high action drops to medium; past two medium, the rest drop to low', () => {
    const s = screen({
      blocks: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id, vector: vec({}), actions: [{ id: `go-${id}`, rank: 'high' as const }] })),
    });
    expect(rankActions(s, ['a', 'b', 'c', 'd'])!.map((a) => `${a.id}:${a.rank}`)).toEqual(['go-a:high', 'go-b:medium', 'go-c:medium', 'go-d:low']);
  });

  it('an action offered twice keeps its highest rank, once', () => {
    const s = screen({
      actions: [{ id: 'join', rank: 'medium' }],
      blocks: [{ id: 'hero', label: 'Hero', vector: vec({}), actions: [{ id: 'join', rank: 'high' }] }],
    });
    expect(rankActions(s, ['hero'])).toEqual([{ id: 'join', rank: 'high', tone: 'brand' }]);
  });

  it('blocks not shown bring no actions; nothing offered = undefined', () => {
    const s = screen({ blocks: [{ id: 'a', label: 'A', vector: vec({}), actions: [{ id: 'x', rank: 'high' }] }] });
    expect(rankActions(s, [])).toBeUndefined();
  });
});

describe('states: actions that never share the screen are budgeted apart', () => {
  const session = screen({
    actions: [
      { id: 'log-set', rank: 'high', state: 'set' },
      { id: 'skip-rest', rank: 'medium', state: 'rest' },
      { id: 'finish', rank: 'high', state: 'done' },
    ],
  });

  it('one high per state: log set and finish both stay high', () => {
    expect(rankActions(session, [])!.map((a) => `${a.id}:${a.rank}`)).toEqual(['log-set:high', 'skip-rest:medium', 'finish:high']);
  });

  it('an action without a state shows in every state, so it takes the high slot from all of them', () => {
    const s = screen({ actions: [{ id: 'help', rank: 'high' }, ...session.actions!] });
    expect(rankActions(s, [])!.map((a) => `${a.id}:${a.rank}`)).toEqual(['help:high', 'log-set:medium', 'skip-rest:medium', 'finish:medium']);
  });

  it('a stateless high after a stated one drops: it would be the second high in that state', () => {
    const s = screen({ actions: [...session.actions!, { id: 'help', rank: 'high' }] });
    expect(rankActions(s, [])!.find((a) => a.id === 'help')!.rank).toBe('medium');
  });

  it('validation counts each state apart', () => {
    const ok = [{ id: 'a', rank: 'high' as const, tone: 'brand' as const, state: 'one' }, { id: 'b', rank: 'high' as const, tone: 'brand' as const, state: 'two' }];
    expect(checkActions(ok, 'p')).toEqual([]);
    const bad = [...ok, { id: 'c', rank: 'high' as const, tone: 'brand' as const }];
    expect(checkActions(bad, 'p').map((i) => i.message)).toEqual([
      expect.stringContaining('in state "one"'),
      expect.stringContaining('in state "two"'),
    ]);
  });
});

describe('the built-in fitness screens rank their actions', () => {
  const spec = generateSpec({ id: 'gym', name: 'Gym', primary: '#336699', vector: vec({ energy: 0.8, density: 0.8 }), features: { classes: true, community: true, shop: true, nutrition: true, body: true, coach: true } }, fitnessCatalog);

  it('the spec validates and every detail page has one high action', () => {
    expect(validateSpec(spec, fitnessCatalog).filter((i) => i.level === 'error')).toEqual([]);
    for (const intent of ['workout', 'program', 'class']) {
      expect(spec.screens[intent]?.actions?.filter((a) => a.rank === 'high')).toHaveLength(1);
    }
  });

  it('the session keeps one high per state', () => {
    const ranks = Object.fromEntries((spec.screens.session?.actions ?? []).map((a) => [a.id, a.rank]));
    expect(ranks).toMatchObject({ 'log-set': 'high', 'skip-rest': 'medium', 'finish-workout': 'high' });
  });

  it('deleting the account is quiet and red', () => {
    expect(spec.screens.profile?.actions).toEqual([{ id: 'delete-account', rank: 'low', tone: 'danger' }]);
  });
});

describe('generated apps carry ranked actions', () => {
  const brand = { id: 'kiosk', name: 'Kiosk Kids', primary: '#ff7a00' as const, vector: vec({ energy: 0.9, playfulness: 0.9, density: 0.8 }), features: {} };
  const spec = generateSpec(brand, catalog);

  it('every screen holds at most one high and two medium actions, and the spec validates', () => {
    for (const s of Object.values(spec.screens)) {
      expect((s.actions ?? []).filter((a) => a.rank === 'high').length).toBeLessThanOrEqual(1);
      expect((s.actions ?? []).filter((a) => a.rank === 'medium').length).toBeLessThanOrEqual(2);
    }
    expect(validateSpec(spec, catalog).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('the order flow (app folder) gets its page actions', () => {
    expect(spec.screens.order?.actions).toEqual([
      { id: 'place-order', rank: 'high', tone: 'brand' },
      { id: 'cancel-order', rank: 'low', tone: 'neutral' },
    ]);
  });

  it('on the menu, the pinned specials keep high and "order again" is shown as medium', () => {
    const menu = spec.screens.menu!;
    const ranks = Object.fromEntries((menu.actions ?? []).map((a) => [a.id, a.rank]));
    expect(menu.blocks).toEqual(expect.arrayContaining(['specials', 'reorder']));
    expect(ranks).toEqual({ 'try-special': 'high', 'order-again': 'medium' });
  });

  it('an action the screen does not offer is an error', () => {
    const bad = { ...spec, screens: { ...spec.screens, order: { ...spec.screens.order!, actions: [{ id: 'teleport', rank: 'low' as const, tone: 'brand' as const }] } } };
    expect(validateSpec(bad, catalog).map((i) => i.code)).toContain('action.unknown');
  });
});

describe('app folders: actions in page.ts and blocks', () => {
  it('accepts ranked actions and rejects a bad rank', () => {
    expect(PageSchema.safeParse({ actions: [{ id: 'save', rank: 'high' }] }).success).toBe(true);
    expect(BlockSchema.safeParse({ actions: [{ id: 'save', rank: 'top' }] }).success).toBe(false);
  });
});
