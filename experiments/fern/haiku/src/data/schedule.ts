import { addDays, daysBetween } from './dates';
import type { AppData, CareEntry, CareKind, Plant } from './types';

/** Days between two waterings of this kind. */
export const everyDays = (plant: Plant, kind: CareKind): number => (kind === 'water' ? plant.waterEvery : plant.feedEvery * 7);

/** The latest day this plant got this care, or null when never. */
export const lastCare = (data: AppData, plantId: string, kind: CareKind): string | null => {
  let last: string | null = null;
  for (const c of data.care) if (c.plantId === plantId && c.kind === kind && (last === null || c.date > last)) last = c.date;
  return last;
};

/** The day this care is next due. A plant never given it is due today. */
export const nextDue = (data: AppData, plant: Plant, kind: CareKind, today: string): string => {
  const last = lastCare(data, plant.id, kind);
  return last === null ? today : addDays(last, everyDays(plant, kind));
};

export type TaskState = 'overdue' | 'due' | 'done';

export type Task = {
  plant: Plant;
  kind: CareKind;
  due: string;
  state: TaskState;
  /** Days past due (0 when on time). */
  late: number;
};

export const isDone = (data: AppData, plantId: string, kind: CareKind, day: string): boolean =>
  data.care.some((c) => c.plantId === plantId && c.kind === kind && c.date === day);

/** The care a plant needs today: due, overdue, or already done today. Overdue first. */
export const todayTasks = (data: AppData, today: string): Task[] => {
  const tasks: Task[] = [];
  for (const plant of data.plants)
    for (const kind of ['water', 'feed'] as const) {
      const done = isDone(data, plant.id, kind, today);
      const due = nextDue(data, plant, kind, today);
      const late = Math.max(0, daysBetween(due, today));
      if (done) tasks.push({ plant, kind, due: today, state: 'done', late: 0 });
      else if (late > 0) tasks.push({ plant, kind, due, state: 'overdue', late });
      else if (daysBetween(today, due) === 0) tasks.push({ plant, kind, due, state: 'due', late: 0 });
    }
  const rank: Record<TaskState, number> = { overdue: 0, due: 1, done: 2 };
  return tasks.sort((a, b) => rank[a.state] - rank[b.state] || b.late - a.late);
};

/** Plants with nothing overdue: the number the Today screen shows. */
export const onScheduleCount = (data: AppData, today: string): number => {
  const late = new Set(
    todayTasks(data, today)
      .filter((t) => t.state === 'overdue')
      .map((t) => t.plant.id),
  );
  return data.plants.filter((p) => !late.has(p.id)).length;
};

/** Each day from `today` on, within `days`, that a care falls due (an overdue one counts on today). */
export const dueWithin = (data: AppData, plant: Plant, kind: CareKind, today: string, days: number): string[] => {
  const every = everyDays(plant, kind);
  let next = nextDue(data, plant, kind, today);
  const out: string[] = [];
  if (daysBetween(today, next) < 0) {
    out.push(today);
    next = addDays(today, every);
  }
  while (daysBetween(today, next) < days) {
    out.push(next);
    next = addDays(next, every);
  }
  return out;
};

/** The log entry for one care on one day (water carries the plant's amount). */
export const careEntry = (plant: Plant, kind: CareKind, date: string): CareEntry => ({
  id: `${plant.id}-${kind}-${date}`,
  plantId: plant.id,
  kind,
  date,
  ...(kind === 'water' ? { ml: plant.waterMl } : {}),
});
