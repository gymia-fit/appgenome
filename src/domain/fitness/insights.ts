import type { BodyEntry, GymClass, Macros, NutritionDay, Recovery, SessionLog, Workout, Challenge } from './types';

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
