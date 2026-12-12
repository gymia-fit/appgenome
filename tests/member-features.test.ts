import { describe, expect, it } from 'vitest';
import { createMemoryBackend } from '../src/domain/fitness/backend';
import { createFitnessCore } from '../src/domain/fitness/core';
import {
  achievements,
  bestLoad,
  exerciseHistory,
  lastSetsFor,
  loadIn,
  monthGrid,
  programProgress,
  sessionRecords,
} from '../src/domain/fitness/insights';
import type { SessionLog } from '../src/domain/fitness/types';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { AppSpec } from '../src/engine/spec';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { checkDesignRules, systemFor } from '../src/engine/design-rules';
import { typeFitFor } from '../src/engine/catalog';
import { personalise } from '../src/engine/personalise';

const APPS_DIR = join(__dirname, '..', 'src', 'apps');
const SPECS = readdirSync(APPS_DIR).filter((f) => f.endsWith('.spec.json')).map((f) => JSON.parse(readFileSync(join(APPS_DIR, f), 'utf8')) as AppSpec);

const DAY = 86_400_000;
const T = Date.parse('2026-06-10T12:00:00Z');
const log = (id: string, daysAgo: number, sets: SessionLog['sets'], workoutId = 'w1'): SessionLog => ({
  id,
  workoutId,
  workoutTitle: 'W',
  finishedAt: new Date(T - daysAgo * DAY).toISOString(),
  minutes: 40,
  volume: sets.reduce((s, x) => s + (x.load ?? 0) * x.value, 0),
  sets,
  note: '',
});

// Newest first, as the backend returns it.
const HISTORY = [
  log('c', 1, [{ exerciseId: 'bench', value: 5, load: 80 }, { exerciseId: 'bench', value: 5, load: 82.5 }]),
  log('b', 3, [{ exerciseId: 'bench', value: 5, load: 75 }, { exerciseId: 'row', value: 8, load: 60 }]),
  log('a', 6, [{ exerciseId: 'bench', value: 5, load: 70 }]),
];

describe('per-exercise history', () => {
  it('"last time" is the most recent session that had the exercise', () => {
    expect(lastSetsFor(HISTORY, 'bench').map((s) => s.load)).toEqual([80, 82.5]);
    expect(lastSetsFor(HISTORY, 'row').map((s) => s.load)).toEqual([60]);
    expect(lastSetsFor(HISTORY, 'squat')).toEqual([]);
  });

  it('best load, history oldest first, and records only when a session beats everything before it', () => {
    expect(bestLoad(HISTORY, 'bench')).toBe(82.5);
    expect(exerciseHistory(HISTORY, 'bench').map((p) => p.load)).toEqual([70, 75, 82.5]);
    const names = new Map([['bench', 'Bench'], ['row', 'Row']]);
    expect(sessionRecords(HISTORY[0]!, HISTORY, names).map((r) => [r.name, r.load])).toEqual([['Bench', 82.5]]);
    expect(sessionRecords({ id: 'new', sets: [{ exerciseId: 'bench', value: 5, load: 82.5 }] }, HISTORY, names)).toEqual([]);
  });

  it('loads are shown in the member units', () => {
    expect(loadIn(100, 'kg')).toBe(100);
    expect(loadIn(82.3, 'kg')).toBe(82.5);
    expect(loadIn(100, 'lb')).toBe(220);
  });
});

describe('habit features', () => {
  it('month grid: whole weeks, Monday first, today the last past day', () => {
    const grid = monthGrid(HISTORY, T);
    expect(grid.length).toBe(35);
    expect(new Date(grid[0]!.date).getUTCDay()).toBe(1);
    expect(grid.filter((d) => d.count > 0).length).toBe(3);
    expect(grid.filter((d) => !d.future).at(-1)!.date).toBe('2026-06-10');
  });

  it('achievements count from history and list earned ones first', () => {
    const list = achievements(HISTORY, [], T, 3);
    expect(list[0]!.earned).toBe(true);
    expect(list.find((a) => a.id === 'first')!.earned).toBe(true);
    const ten = list.find((a) => a.id === 'ten')!;
    expect(ten.earned).toBe(false);
    expect(ten.progress).toBeCloseTo(0.3);
  });

  it('program progress: week from the start date, this week done, next workout', () => {
    const program = { id: 'p', title: 'P', weeks: 4, workoutIds: ['w1', 'w2'], blurb: '' };
    const p = programProgress(program, HISTORY, new Date(T - 9 * DAY).toISOString(), T);
    expect(p.week).toBe(2);
    expect(p.doneThisWeek).toBe(1); // only "c" falls inside week 2
    expect(p.nextWorkoutId).toBe('w2');
  });
});

describe('member flows in the core', () => {
  it('welcome answers update the member and their settings; enrolling sets the start date', async () => {
    const core = createFitnessCore(createMemoryBackend({ now: () => T, latencyMs: 0, onboarded: false }), () => T);
    await core.actions.load();
    expect(core.getState().data!.member.onboarded).toBe(false);
    await core.actions.updateMember({ goalPerWeek: 5, styles: ['flow'], onboarded: true });
    await core.actions.updateSettings({ units: 'lb' });
    const d = core.getState().data!;
    expect([d.member.goalPerWeek, d.member.styles, d.member.onboarded, d.settings.units]).toEqual([5, ['flow'], true, 'lb']);
    await core.actions.enroll(d.programs[0]!.id);
    expect(core.getState().data!.member.programStartedAt).toBe(new Date(T).toISOString());
  });

  it('every class has a description, every coach a trainer profile, and joining a full class gives a waitlist place', async () => {
    const core = createFitnessCore(createMemoryBackend({ now: () => T, latencyMs: 0 }), () => T);
    await core.actions.load();
    const d = core.getState().data!;
    for (const c of d.classes) {
      expect(c.description.length).toBeGreaterThan(20);
      expect(d.trainers.some((t) => t.name === c.coach)).toBe(true);
    }
    const full = d.classes.find((c) => c.spotsLeft === 0)!;
    await core.actions.toggleBooking(full.id);
    expect(core.getState().data!.classes.find((c) => c.id === full.id)!.waitlistPosition).toBeGreaterThan(0);
  });
});

describe('member display choices', () => {
  it('each example app passes every design rule in light and in dark, and with reduced motion', () => {
    expect(SPECS.length).toBeGreaterThan(3);
    for (const spec of SPECS) {
      const id = spec.brand.id;
      for (const appearance of ['light', 'dark'] as const) {
        const shown = personalise(spec, { appearance, reduceMotion: true });
        expect(shown.brand.scheme).toBe(appearance);
        expect(shown.tokens.motion).toBe('still');
        const system = systemFor(shown.tokens, typeFitFor(fitnessCatalog, shown.tokens.font));
        expect(checkDesignRules(system, appearance).map((v) => v.rule), `${id} ${appearance}`).toEqual([]);
      }
    }
  });
});
