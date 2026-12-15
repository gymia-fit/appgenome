import { addDays, daysBetween } from './dates';
import type { CareEvent, CareKind, ISODate, Plant, State } from './types';

export const KINDS: CareKind[] = ['water', 'feed'];

export function intervalDays(plant: Plant, kind: CareKind): number {
  return kind === 'water' ? plant.waterEveryDays : plant.feedEveryWeeks * 7;
}

export function lastCare(events: CareEvent[], plantId: string, kind: CareKind): ISODate | null {
  let last: ISODate | null = null;
  for (const e of events) {
    if (e.plantId === plantId && e.kind === kind && (last === null || e.date > last)) last = e.date;
  }
  return last;
}

/** The date the next care is due; it may be in the past when overdue. */
export function nextDue(plant: Plant, kind: CareKind, events: CareEvent[]): ISODate {
  const base = lastCare(events, plant.id, kind) ?? plant.addedOn;
  return addDays(base, intervalDays(plant, kind));
}

export type Task = {
  plant: Plant;
  kind: CareKind;
  due: ISODate;
  /** Days late; 0 when due today. */
  lateBy: number;
};

/** Everything due today or earlier, most overdue first. */
export function dueTasks(state: State): Task[] {
  const tasks: Task[] = [];
  for (const plant of state.plants) {
    for (const kind of KINDS) {
      const due = nextDue(plant, kind, state.events);
      if (due <= state.today) tasks.push({ plant, kind, due, lateBy: daysBetween(due, state.today) });
    }
  }
  return tasks.sort((a, b) => b.lateBy - a.lateBy || a.plant.name.localeCompare(b.plant.name));
}

export type DoneTask = { plant: Plant; event: CareEvent };

export function doneToday(state: State): DoneTask[] {
  const out: DoneTask[] = [];
  for (const event of state.events) {
    if (event.date !== state.today) continue;
    const plant = state.plants.find((p) => p.id === event.plantId);
    if (plant) out.push({ plant, event });
  }
  return out;
}

export function isPlantOnSchedule(plant: Plant, state: State): boolean {
  return KINDS.every((kind) => nextDue(plant, kind, state.events) >= state.today);
}

export function onScheduleCount(state: State): number {
  return state.plants.filter((p) => isPlantOnSchedule(p, state)).length;
}

/** The next `count` dates for one kind of care, starting today at the earliest. */
export function upcomingDates(plant: Plant, kind: CareKind, state: State, count: number): ISODate[] {
  const interval = intervalDays(plant, kind);
  let date = nextDue(plant, kind, state.events);
  if (date < state.today) date = state.today;
  const out: ISODate[] = [];
  for (let i = 0; i < count; i++) {
    out.push(date);
    date = addDays(date, interval);
  }
  return out;
}

export type DayPlan = { date: ISODate; tasks: Task[] };

/** What is due on each of the next 7 days (overdue care is shown on today). */
export function weekPlan(state: State): DayPlan[] {
  const days: DayPlan[] = Array.from({ length: 7 }, (_, i) => ({ date: addDays(state.today, i), tasks: [] }));
  const last = days[6].date;
  for (const plant of state.plants) {
    for (const kind of KINDS) {
      const first = nextDue(plant, kind, state.events);
      const interval = intervalDays(plant, kind);
      let date = first < state.today ? state.today : first;
      while (date <= last) {
        const day = days[daysBetween(state.today, date)];
        day.tasks.push({ plant, kind, due: date, lateBy: date === state.today ? daysBetween(first, state.today) : 0 });
        date = addDays(date, interval);
      }
    }
  }
  for (const day of days) {
    day.tasks.sort((a, b) => (a.kind === b.kind ? a.plant.name.localeCompare(b.plant.name) : a.kind === 'water' ? -1 : 1));
  }
  return days;
}

export function roomsOf(plants: Plant[]): string[] {
  return Array.from(new Set(plants.map((p) => p.room))).sort();
}

export function historyOf(plantId: string, events: CareEvent[]): CareEvent[] {
  return events
    .filter((e) => e.plantId === plantId)
    .sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
}
