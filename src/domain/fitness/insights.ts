import type { SessionLog, Workout } from './types';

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
