import { findScreen, patternsFor, type Catalog, type Moment } from './catalog';
import { arrangeBlocks } from './patterns';
import type { AppSpec } from './spec';

/**
 * Phenotypic plasticity: the same app genotype shows a different face to a
 * member at 7:00 before a booked class than to one back after two weeks away.
 * Only unpinned blocks move or wait; pinned ones (the start button, the hero)
 * never do, the gym's pattern rules are re-applied, and the stored spec is
 * never written. The body plan holds in every context (tests/plastic.test.ts).
 */
export type MemberContext = {
  hour: number;
  /** null: never trained. */
  daysSinceLastSession: number | null;
  sessionsLogged: number;
  classToday: boolean;
};

const MORNING = [5, 11] as const;
const EVENING = [17, 23] as const;
/** Days away after which the app greets a member as returning. */
const LAPSED_DAYS = 5;
/** Sessions under which a member is new. */
const NEWCOMER_SESSIONS = 3;

export const momentsOf = (ctx: MemberContext): Moment[] => {
  const out: Moment[] = [];
  if (ctx.hour >= MORNING[0] && ctx.hour < MORNING[1]) out.push('morning');
  if (ctx.hour >= EVENING[0] && ctx.hour < EVENING[1]) out.push('evening');
  if (ctx.daysSinceLastSession !== null && ctx.daysSinceLastSession >= LAPSED_DAYS) out.push('lapsed');
  if (ctx.classToday) out.push('classDay');
  if (ctx.sessionsLogged < NEWCOMER_SESSIONS) out.push('newcomer');
  return out;
};

export const adapt = (spec: AppSpec, catalog: Catalog, ctx: MemberContext): AppSpec => {
  const moments = momentsOf(ctx);
  const patterns = patternsFor(catalog, spec.brand.profile);
  const screens: AppSpec['screens'] = {};
  for (const [intent, screen] of Object.entries(spec.screens)) {
    const archetype = findScreen(catalog, screen.archetype);
    const defs = new Map((archetype?.blocks ?? []).map((b) => [b.id, b]));
    if (!archetype || screen.blocks.length === 0) {
      screens[intent] = screen;
      continue;
    }
    const pinned = screen.blocks.filter((id) => defs.get(id)?.pinned);
    const loose = screen.blocks.filter((id) => !defs.get(id)?.pinned);
    // Waiting blocks leave only while the screen keeps its minimum.
    const room = Math.max(0, pinned.length + loose.length - (archetype.minBlocks ?? 1));
    const waiting = loose.filter((id) => (defs.get(id)?.plastic?.matureAfter ?? 0) > ctx.sessionsLogged).slice(0, room);
    const boost = (id: string) => moments.reduce((s, m) => s + (defs.get(id)?.plastic?.boost?.[m] ?? 0), 0);
    const ordered = loose
      .filter((id) => !waiting.includes(id))
      .map((id, index) => ({ id, rank: index - boost(id) }))
      .sort((a, b) => a.rank - b.rank)
      .map((x) => x.id);
    screens[intent] = { ...screen, blocks: arrangeBlocks(intent, [...pinned, ...ordered], patterns, pinned) };
  }
  return { ...spec, screens };
};
