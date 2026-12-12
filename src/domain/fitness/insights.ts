import type { BodyEntry, Challenge, CompletedSet, GymClass, Macros, NutritionDay, Program, Recovery, SessionLog, Workout } from './types';

/** Pure derivations over history. Screens show them differently; the numbers are the same everywhere. */

const DAY = 86_400_000;
const dayKey = (time: number): string => new Date(time).toISOString().slice(0, 10);

/** Consecutive days with a session, counting back from today (or yesterday, if today is still open). */
export const streakDays = (history: readonly SessionLog[], now: number): number => {
  const days = new Set(history.map((h) => dayKey(Date.parse(h.finishedAt))));
  let cursor = days.has(dayKey(now)) ? now : now - DAY;
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor -= DAY;
  }
  return streak;
};

/** Sessions per day for the last 7 days, oldest first. */
export const lastSevenDays = (history: readonly SessionLog[], now: number): number[] =>
  Array.from({ length: 7 }, (_, i) => {
    const key = dayKey(now - (6 - i) * DAY);
    return history.filter((h) => dayKey(Date.parse(h.finishedAt)) === key).length;
  });

export const sessionsThisWeek = (history: readonly SessionLog[], now: number): number =>
  history.filter((h) => now - Date.parse(h.finishedAt) < 7 * DAY).length;

/** Training volume per week for the last `weeks` weeks, oldest first. */
export const weeklyVolume = (history: readonly SessionLog[], now: number, weeks = 6): number[] =>
  Array.from({ length: weeks }, (_, i) => {
    const end = now - (weeks - 1 - i) * 7 * DAY;
    const start = end - 7 * DAY;
    return history
      .filter((h) => {
        const t = Date.parse(h.finishedAt);
        return t > start && t <= end;
      })
      .reduce((sum, h) => sum + h.volume, 0);
  });

export type PersonalRecord = { exerciseId: string; name: string; load: number; reps: number };

export const personalRecords = (history: readonly SessionLog[], workouts: readonly Workout[], limit = 4): PersonalRecord[] => {
  const names = new Map(workouts.flatMap((w) => w.exercises.map((e) => [e.id, e.name] as const)));
  const best = new Map<string, PersonalRecord>();
  for (const log of history) {
    for (const set of log.sets) {
      if (set.load === null) continue;
      const current = best.get(set.exerciseId);
      if (!current || set.load > current.load) {
        best.set(set.exerciseId, { exerciseId: set.exerciseId, name: names.get(set.exerciseId) ?? set.exerciseId, load: set.load, reps: set.value });
      }
    }
  }
  return [...best.values()].sort((a, b) => b.load - a.load).slice(0, limit);
};

/** Suggests the workout trained least recently, preferring the member's usual styles. */
export const recommendWorkout = (history: readonly SessionLog[], workouts: readonly Workout[], preferredStyles: readonly Workout['style'][]): Workout | null => {
  const lastDone = new Map<string, number>();
  for (const log of history) {
    const t = Date.parse(log.finishedAt);
    lastDone.set(log.workoutId, Math.max(lastDone.get(log.workoutId) ?? 0, t));
  }
  const pool = workouts.filter((w) => preferredStyles.length === 0 || preferredStyles.includes(w.style));
  const candidates = pool.length > 0 ? pool : workouts;
  return [...candidates].sort((a, b) => (lastDone.get(a.id) ?? 0) - (lastDone.get(b.id) ?? 0))[0] ?? null;
};

export const macroTotals = (day: NutritionDay): Macros =>
  day.meals.reduce(
    (sum, m) => ({ kcal: sum.kcal + m.kcal, protein: sum.protein + m.protein, carbs: sum.carbs + m.carbs, fat: sum.fat + m.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );

/** Readiness band from the latest night versus the member's own two-week baseline. */
export const readinessBand = (recovery: readonly Recovery[]): { score: number; band: 'low' | 'steady' | 'high'; hrvDelta: number } => {
  const latest = recovery[recovery.length - 1];
  if (!latest) return { score: 0, band: 'steady', hrvDelta: 0 };
  const baseline = recovery.slice(0, -1).reduce((sum, r) => sum + r.hrv, 0) / Math.max(1, recovery.length - 1);
  const hrvDelta = Math.round(((latest.hrv - baseline) / baseline) * 100);
  return { score: latest.readiness, band: latest.readiness >= 75 ? 'high' : latest.readiness >= 55 ? 'steady' : 'low', hrvDelta };
};

export const weightChange = (body: readonly BodyEntry[]): number => {
  const first = body[0];
  const last = body[body.length - 1];
  return first && last ? Math.round((last.weightKg - first.weightKg) * 10) / 10 : 0;
};

/** Classes grouped by local day key, in time order. */
export const classesByDay = (classes: readonly GymClass[]): { day: string; classes: GymClass[] }[] => {
  const groups = new Map<string, GymClass[]>();
  for (const c of [...classes].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
    const key = c.startsAt.slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups].map(([day, list]) => ({ day, classes: list }));
};

/** Sessions the member logged inside the challenge window, capped at the target. */
export const challengeProgress = (challenge: Challenge, history: readonly SessionLog[], now: number): { done: number; target: number; daysLeft: number } => {
  const from = Date.parse(challenge.startsAt);
  const to = Date.parse(challenge.endsAt);
  const done = history.filter((h) => {
    const at = Date.parse(h.finishedAt);
    return at >= from && at <= Math.min(to, now);
  }).length;
  return { done: Math.min(done, challenge.targetSessions), target: challenge.targetSessions, daysLeft: Math.max(0, Math.ceil((to - now) / 86_400_000)) };
};

/**
 * Entry code for the front desk. Derived on the device from the member id
 * and the date, so the pass still works offline and when the API is down
 * (members' top complaint about entry passes). The desk recomputes it.
 */
export const passCode = (memberId: string, now: number): string => {
  const day = Math.floor(now / 86_400_000);
  let h = 2166136261;
  for (const ch of `${memberId}:${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h.toString(36).toUpperCase().padStart(7, '0').slice(-7);
};

/* ---------- per-exercise history ---------- */

/** The sets of `exerciseId` from the most recent session that had it (history is newest first). */
export const lastSetsFor = (history: readonly SessionLog[], exerciseId: string): CompletedSet[] => {
  for (const log of history) {
    const sets = log.sets.filter((s) => s.exerciseId === exerciseId);
    if (sets.length > 0) return sets;
  }
  return [];
};

/** Heaviest load ever logged for an exercise, or null when it has never been loaded. */
export const bestLoad = (history: readonly SessionLog[], exerciseId: string): number | null => {
  let best: number | null = null;
  for (const log of history) for (const s of log.sets) if (s.exerciseId === exerciseId && s.load !== null && (best === null || s.load > best)) best = s.load;
  return best;
};

/** Best set per session for one exercise, oldest first: the exercise page's chart and list. */
export const exerciseHistory = (history: readonly SessionLog[], exerciseId: string): { logId: string; at: string; load: number | null; value: number }[] =>
  history
    .map((log) => {
      const sets = log.sets.filter((s) => s.exerciseId === exerciseId);
      if (sets.length === 0) return null;
      const top = sets.reduce((a, b) => ((b.load ?? 0) > (a.load ?? 0) || ((b.load ?? 0) === (a.load ?? 0) && b.value > a.value) ? b : a));
      return { logId: log.id, at: log.finishedAt, load: top.load, value: top.value };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .reverse();

/** Exercises where this session beat every earlier session's heaviest load. */
export const sessionRecords = (log: Pick<SessionLog, 'id' | 'sets'>, history: readonly SessionLog[], names: ReadonlyMap<string, string>): PersonalRecord[] => {
  const earlier = history.filter((h) => h.id !== log.id);
  const out = new Map<string, PersonalRecord>();
  for (const s of log.sets) {
    if (s.load === null) continue;
    const before = bestLoad(earlier, s.exerciseId);
    const current = out.get(s.exerciseId);
    if ((before === null || s.load > before) && (!current || s.load > current.load)) {
      out.set(s.exerciseId, { exerciseId: s.exerciseId, name: names.get(s.exerciseId) ?? s.exerciseId, load: s.load, reps: s.value });
    }
  }
  return [...out.values()];
};

export const exerciseNames = (workouts: readonly Workout[]): Map<string, string> =>
  new Map(workouts.flatMap((w) => w.exercises.map((e) => [e.id, e.name] as const)));

/* ---------- habit: calendar, achievements, programs ---------- */

/** Sessions per day for the last `weeks` whole weeks (Monday first), ending with the current week. */
export const monthGrid = (history: readonly SessionLog[], now: number, weeks = 5): { date: string; count: number; future: boolean }[] => {
  const today = new Date(dayKey(now)).getTime();
  const weekday = (new Date(today).getUTCDay() + 6) % 7;
  const start = today - (weeks * 7 - 7 + weekday) * DAY;
  const counts = new Map<string, number>();
  for (const h of history) {
    const k = dayKey(Date.parse(h.finishedAt));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const t = start + i * DAY;
    return { date: dayKey(t), count: counts.get(dayKey(t)) ?? 0, future: t > today };
  });
};

/** Weeks in a row (ending last week, or this week once it is met) where the member hit their weekly goal. */
export const goalWeeksInARow = (history: readonly SessionLog[], now: number, goal: number): number => {
  let weeks = 0;
  for (let w = 0; w < 52; w += 1) {
    const end = now - w * 7 * DAY;
    const count = history.filter((h) => {
      const t = Date.parse(h.finishedAt);
      return t <= end && t > end - 7 * DAY;
    }).length;
    if (count >= goal) weeks += 1;
    else if (w > 0) break;
  }
  return weeks;
};

export type Achievement = { id: string; title: string; detail: string; progress: number; earned: boolean };

/** Milestones counted from the member's own history; earned ones first. */
export const achievements = (history: readonly SessionLog[], workouts: readonly Workout[], now: number, goal: number): Achievement[] => {
  const sessions = history.length;
  const minutes = history.reduce((sum, h) => sum + h.minutes, 0);
  const records = personalRecords(history, workouts, Number.MAX_SAFE_INTEGER).length;
  const streak = streakDays(history, now);
  const goalWeeks = goalWeeksInARow(history, now, goal);
  const make = (id: string, title: string, value: number, target: number, unit: string): Achievement => ({
    id,
    title,
    detail: value >= target ? `${target} ${unit}` : `${value} of ${target} ${unit}`,
    progress: Math.min(1, value / target),
    earned: value >= target,
  });
  return [
    make('first', 'First session', sessions, 1, 'session'),
    make('ten', 'Ten sessions', sessions, 10, 'sessions'),
    make('fifty', 'Fifty sessions', sessions, 50, 'sessions'),
    make('streak', 'Three days running', streak, 3, 'days'),
    make('goal', 'Goal four weeks running', goalWeeks, 4, 'weeks'),
    make('records', 'Five records', records, 5, 'records'),
    make('hours', 'Ten hours trained', Math.floor(minutes / 60), 10, 'hours'),
  ].sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress);
};

/** Where the member is in their program: week, sessions done this week, and the next workout. */
export const programProgress = (program: Program, history: readonly SessionLog[], startedAt: string, now: number) => {
  const start = Date.parse(startedAt);
  const week = Math.min(program.weeks, Math.max(1, Math.floor((now - start) / (7 * DAY)) + 1));
  const weekStart = start + (week - 1) * 7 * DAY;
  const doneIds = history.filter((h) => Date.parse(h.finishedAt) >= weekStart && program.workoutIds.includes(h.workoutId)).map((h) => h.workoutId);
  const perWeek = program.workoutIds.length;
  const doneThisWeek = Math.min(perWeek, doneIds.length);
  const nextWorkoutId = program.workoutIds.find((id) => !doneIds.includes(id)) ?? program.workoutIds[0] ?? null;
  return { week, weeks: program.weeks, doneThisWeek, perWeek, nextWorkoutId, progress: ((week - 1) * perWeek + doneThisWeek) / (program.weeks * perWeek) };
};

const KG_TO_LB = 2.20462;

/** A load stored in kilograms, in the member's units: whole pounds, or kilograms to the half. */
export const loadIn = (kg: number, units: 'kg' | 'lb'): number => (units === 'lb' ? Math.round(kg * KG_TO_LB) : Math.round(kg * 2) / 2);

/** What the app needs to know about the member's moment to adapt (engine/plastic.ts). */
export const memberContext = (history: readonly SessionLog[], classes: readonly GymClass[], now: number) => {
  const today = new Date(now).toDateString();
  const last = history.reduce((max, h) => Math.max(max, Date.parse(h.finishedAt)), -Infinity);
  return {
    hour: new Date(now).getHours(),
    daysSinceLastSession: Number.isFinite(last) ? Math.floor((now - last) / DAY) : null,
    sessionsLogged: history.length,
    classToday: classes.some((c) => c.bookedByMe && new Date(c.startsAt).toDateString() === today),
  };
};
