import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createMemoryBackend, SEED_WORKOUTS } from '../src/domain/fitness/backend';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { createFitnessCore } from '../src/domain/fitness/core';
import { lastSevenDays, macroTotals, readinessBand, streakDays, weeklyVolume } from '../src/domain/fitness/insights';
import { sessionProgress, sessionReducer, startSession } from '../src/domain/fitness/session';
import type { SessionLog } from '../src/domain/fitness/types';

const NOW = Date.parse('2026-12-11T12:00:00Z');
const DAY = 86_400_000;
const workout = SEED_WORKOUTS.find((w) => w.id === 'w-press-day')!;

describe('session engine', () => {
  it('walks sets, rests and exercises to done', () => {
    let s = startSession(workout, NOW);
    s = sessionReducer(s, { type: 'completeSet', value: 5, load: 60, now: NOW });
    expect(s.phase).toBe('rest');
    expect(s.setIndex).toBe(1);
    s = sessionReducer(s, { type: 'tick', now: NOW + 1000 });
    expect(s.phase).toBe('rest');
    s = sessionReducer(s, { type: 'tick', now: NOW + workout.exercises[0]!.restSeconds * 1000 });
    expect(s.phase).toBe('work');
    for (let i = 0; i < 100 && s.phase !== 'done'; i += 1) {
      s = sessionReducer(s, { type: 'completeSet', value: 5, load: 60, now: NOW });
      s = sessionReducer(s, { type: 'skipRest' });
    }
    expect(s.phase).toBe('done');
    expect(sessionProgress(s)).toBe(1);
  });

  it('ignores sets logged during rest', () => {
    let s = sessionReducer(startSession(workout, NOW), { type: 'completeSet', value: 5, load: 60, now: NOW });
    const during = sessionReducer(s, { type: 'completeSet', value: 5, load: 60, now: NOW });
    expect(during).toBe(s);
    s = sessionReducer(s, { type: 'skipExercise' });
    expect(s.exerciseIndex).toBe(1);
  });
});

describe('insights', () => {
  const log = (daysAgo: number, volume = 100): SessionLog => ({
    id: `l${daysAgo}`, workoutId: 'w', workoutTitle: 'W', finishedAt: new Date(NOW - daysAgo * DAY).toISOString(), minutes: 30, volume, sets: [], note: '',
  });

  it('counts a streak that is still open today', () => {
    expect(streakDays([log(1), log(2), log(3), log(5)], NOW)).toBe(3);
    expect(streakDays([log(0), log(1)], NOW)).toBe(2);
    expect(streakDays([log(3)], NOW)).toBe(0);
  });

  it('buckets the week and volume', () => {
    expect(lastSevenDays([log(0), log(0), log(6)], NOW)).toEqual([1, 0, 0, 0, 0, 0, 2]);
    expect(weeklyVolume([log(1, 50), log(8, 70)], NOW, 2)).toEqual([70, 50]);
  });
});

describe('core', () => {
  it('logs a full session through the backend port', async () => {
    let t = NOW;
    const core = createFitnessCore(createMemoryBackend({ now: () => t, latencyMs: 0 }), () => t);
    await core.actions.load();
    const before = core.getState().data!.history.length;
    core.actions.startSession('w-metcon');
    core.actions.completeSet(40, null);
    t += 10 * 60_000;
    const saved = await core.actions.finishSession('ok');
    expect(saved?.minutes).toBe(10);
    expect(core.getState().data!.history.length).toBe(before + 1);
    expect(core.getState().session).toBeNull();
  });

  it('cart and checkout', async () => {
    const core = createFitnessCore(createMemoryBackend({ latencyMs: 0 }));
    await core.actions.load();
    core.actions.addToCart('pr-2');
    core.actions.addToCart('pr-2');
    core.actions.removeFromCart('pr-2');
    const order = await core.actions.checkout();
    expect(order?.total).toBe(6);
    expect(core.getState().cart).toEqual([]);
  });
});

describe('complex-gym data', () => {
  const setup = async () => {
    const core = createFitnessCore(createMemoryBackend({ now: () => NOW, latencyMs: 0 }), () => NOW);
    await core.actions.load();
    return core;
  };

  it('books an open class and waitlists a full one, and cancels both', async () => {
    const core = await setup();
    const classes = core.getState().data!.classes;
    const open = classes.find((c) => c.spotsLeft > 0 && !c.bookedByMe)!;
    const full = classes.find((c) => c.spotsLeft === 0)!;
    expect(classes.every((c) => Date.parse(c.startsAt) > NOW)).toBe(true);

    await core.actions.toggleBooking(open.id);
    await core.actions.toggleBooking(full.id);
    let now = core.getState().data!.classes;
    expect(now.find((c) => c.id === open.id)).toMatchObject({ bookedByMe: true, spotsLeft: open.spotsLeft - 1 });
    expect(now.find((c) => c.id === full.id)).toMatchObject({ waitlistedByMe: true, bookedByMe: false, spotsLeft: 0 });

    await core.actions.toggleBooking(open.id);
    await core.actions.toggleBooking(full.id);
    now = core.getState().data!.classes;
    expect(now.find((c) => c.id === open.id)).toMatchObject({ bookedByMe: false, spotsLeft: open.spotsLeft });
    expect(now.find((c) => c.id === full.id)?.waitlistedByMe).toBe(false);
  });

  it('logs meals and water, and macros add up', async () => {
    const core = await setup();
    const before = macroTotals(core.getState().data!.nutrition);
    await core.actions.logMeal('Shake', { kcal: 180, protein: 30, carbs: 8, fat: 3 });
    await core.actions.addWater(250);
    await core.actions.addWater(-10_000);
    const day = core.getState().data!.nutrition;
    expect(macroTotals(day)).toEqual({ kcal: before.kcal + 180, protein: before.protein + 30, carbs: before.carbs + 8, fat: before.fat + 3 });
    expect(day.waterMl).toBe(0);
  });

  it('coach replies, weigh-ins append, readiness is banded', async () => {
    const core = await setup();
    const count = core.getState().data!.messages.length;
    await core.actions.sendMessage('   ');
    await core.actions.sendMessage('Done');
    const messages = core.getState().data!.messages;
    expect(messages).toHaveLength(count + 2);
    expect(messages.at(-1)?.from).toBe('coach');

    await core.actions.logWeight(79.5);
    expect(core.getState().data!.body.at(-1)?.weightKg).toBe(79.5);

    const band = readinessBand(core.getState().data!.recovery);
    expect(band.score).toBeGreaterThan(0);
    expect(['low', 'steady', 'high']).toContain(band.band);
  });
});

describe('renderer registry', () => {
  it('has a renderer for every catalog archetype', () => {
    const source = readFileSync(join(__dirname, '..', 'src', 'archetypes', 'registry.tsx'), 'utf8');
    for (const id of [...fitnessCatalog.screens.map((s) => s.id), ...fitnessCatalog.navs.map((n) => n.id)]) {
      expect(source, id).toContain(`'${id}':`);
    }
  });
});

describe('entry pass and challenge', async () => {
  const { passCode, challengeProgress } = await import('../src/domain/fitness/insights');
  it('pass code is stable for a day, changes the next, works without a server', () => {
    const day = Date.UTC(2026, 11, 11, 9);
    expect(passCode('m-1', day)).toBe(passCode('m-1', day + 3_600_000));
    expect(passCode('m-1', day)).not.toBe(passCode('m-1', day + 86_400_000));
    expect(passCode('m-1', day)).not.toBe(passCode('m-2', day));
    expect(passCode('m-1', day)).toMatch(/^[0-9A-Z]{7}$/);
  });
  it('challenge counts only sessions inside the window, capped at the target', () => {
    const now = Date.UTC(2026, 11, 11);
    const at = (d: number) => new Date(now - d * 86_400_000).toISOString();
    const log = (d: number) => ({ id: `l${d}`, workoutId: 'w', workoutTitle: 'W', startedAt: at(d), finishedAt: at(d), sets: [], note: '', minutes: 30, volume: 0 });
    const c = { id: 'c', title: 'x', targetSessions: 2, startsAt: at(5), endsAt: new Date(now + 3 * 86_400_000).toISOString(), participants: 3 };
    expect(challengeProgress(c, [log(1), log(10)], now)).toEqual({ done: 1, target: 2, daysLeft: 3 });
    expect(challengeProgress(c, [log(1), log(2), log(3)], now).done).toBe(2);
  });
});
