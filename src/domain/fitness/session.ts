import type { CompletedSet, SessionLog, Workout } from './types';

/**
 * Workout session engine as a pure reducer. Both session archetypes
 * (a dense strength HUD and a one-pose-at-a-time flow) drive this same
 * machine, so logging rules cannot drift between apps.
 */

export type SessionPhase = 'work' | 'rest' | 'done';

export type SessionState = {
  workout: Workout;
  startedAt: number;
  exerciseIndex: number;
  setIndex: number;
  phase: SessionPhase;
  restEndsAt: number | null;
  sets: CompletedSet[];
};

export type SessionEvent =
  | { type: 'completeSet'; value: number; load: number | null; now: number }
  | { type: 'skipRest' }
  | { type: 'tick'; now: number }
  | { type: 'skipExercise' };

export const startSession = (workout: Workout, now: number): SessionState => ({
  workout,
  startedAt: now,
  exerciseIndex: 0,
  setIndex: 0,
  phase: workout.exercises.length === 0 ? 'done' : 'work',
  restEndsAt: null,
  sets: [],
});

const advance = (state: SessionState): Pick<SessionState, 'exerciseIndex' | 'setIndex' | 'phase'> => {
  const exercise = state.workout.exercises[state.exerciseIndex];
  if (exercise && state.setIndex + 1 < exercise.sets) {
    return { exerciseIndex: state.exerciseIndex, setIndex: state.setIndex + 1, phase: 'work' };
  }
  if (state.exerciseIndex + 1 < state.workout.exercises.length) {
    return { exerciseIndex: state.exerciseIndex + 1, setIndex: 0, phase: 'work' };
  }
  return { exerciseIndex: state.exerciseIndex, setIndex: state.setIndex, phase: 'done' };
};

export const sessionReducer = (state: SessionState, event: SessionEvent): SessionState => {
  switch (event.type) {
    case 'completeSet': {
      if (state.phase !== 'work') return state;
      const exercise = state.workout.exercises[state.exerciseIndex];
      if (!exercise) return state;
      const sets = [...state.sets, { exerciseId: exercise.id, value: event.value, load: event.load }];
      const next = advance(state);
      if (next.phase === 'done') return { ...state, ...next, sets, restEndsAt: null };
      const rest = exercise.restSeconds;
      return rest > 0
        ? { ...state, ...next, sets, phase: 'rest', restEndsAt: event.now + rest * 1000 }
        : { ...state, ...next, sets, restEndsAt: null };
    }
    case 'skipRest':
      return state.phase === 'rest' ? { ...state, phase: 'work', restEndsAt: null } : state;
    case 'tick':
      return state.phase === 'rest' && state.restEndsAt !== null && event.now >= state.restEndsAt
        ? { ...state, phase: 'work', restEndsAt: null }
        : state;
    case 'skipExercise': {
      if (state.phase === 'done') return state;
      const last = state.exerciseIndex + 1 >= state.workout.exercises.length;
      return last
        ? { ...state, phase: 'done', restEndsAt: null }
        : { ...state, exerciseIndex: state.exerciseIndex + 1, setIndex: 0, phase: 'work', restEndsAt: null };
    }
  }
};

export const totalSets = (workout: Workout): number => workout.exercises.reduce((sum, e) => sum + e.sets, 0);

export const sessionProgress = (state: SessionState): number => {
  const total = totalSets(state.workout);
  return total === 0 ? 1 : Math.min(1, state.sets.length / total);
};

export const restRemaining = (state: SessionState, now: number): number =>
  state.phase === 'rest' && state.restEndsAt !== null ? Math.max(0, Math.ceil((state.restEndsAt - now) / 1000)) : 0;

export const toLog = (state: SessionState, now: number, note: string, effort?: number): SessionLog => ({
  id: `log-${now}`,
  workoutId: state.workout.id,
  workoutTitle: state.workout.title,
  finishedAt: new Date(now).toISOString(),
  minutes: Math.max(1, Math.round((now - state.startedAt) / 60_000)),
  volume: state.sets.reduce((sum, s) => sum + (s.load ?? 0) * s.value, 0),
  sets: state.sets,
  note,
  ...(effort === undefined ? {} : { effort: Math.min(10, Math.max(1, Math.round(effort))) }),
});
