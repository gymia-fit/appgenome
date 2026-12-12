import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { FitnessCore, CoreState } from './core';
import {
  challengeProgress,
  classesByDay,
  passCode,
  lastSevenDays,
  macroTotals,
  readinessBand,
  weightChange,
  personalRecords,
  recommendWorkout,
  sessionsThisWeek,
  streakDays,
  weeklyVolume,
  achievements,
  bestLoad,
  exerciseHistory,
  exerciseNames,
  lastSetsFor,
  monthGrid,
  programProgress,
  sessionRecords,
} from './insights';
import { restRemaining, sessionProgress } from './session';
import type { SessionLog, Settings, Workout } from './types';

const EMPTY_HISTORY: SessionLog[] = [];

/**
 * One model hook per screen intent. Archetypes render these and nothing else:
 * no fetching, no business rules in views. Hooks return data, status and
 * actions; they never navigate (views emit intents instead).
 */

export const CoreContext = createContext<FitnessCore | null>(null);

export const useCore = (): FitnessCore => {
  const core = useContext(CoreContext);
  if (!core) throw new Error('useCore must be used inside <CoreContext.Provider>');
  return core;
};

const useCoreState = <T>(select: (s: CoreState) => T): T => {
  const core = useCore();
  return useSyncExternalStore(core.subscribe, () => select(core.getState()), () => select(core.getState()));
};

const useData = () => useCoreState((s) => s.data);
const useStatus = () => useCoreState((s) => s.status);

export const useHomeModel = (preferredStyles: readonly Workout['style'][] = []) => {
  const core = useCore();
  const data = useData();
  const status = useStatus();
  return useMemo(() => {
    if (!data) return { status, ready: false as const };
    const now = core.now();
    return {
      status,
      ready: true as const,
      member: data.member,
      streak: streakDays(data.history, now),
      week: lastSevenDays(data.history, now),
      weekCount: sessionsThisWeek(data.history, now),
      goalPerWeek: data.member.goalPerWeek,
      suggested: recommendWorkout(data.history, data.workouts, data.member.styles.length > 0 ? data.member.styles : preferredStyles),
      nextClass: data.classes[0] ?? null,
      classes: data.classes,
      lastSession: data.history[0] ?? null,
      highlight: [...data.posts].sort((a, b) => b.cheers - a.cheers)[0] ?? null,
      programs: data.programs,
      announcement: data.announcements[0] ?? null,
      challenge: data.challenge ? { ...data.challenge, ...challengeProgress(data.challenge, data.history, now) } : null,
      pass: { code: passCode(data.member.id, now), name: data.member.name },
      start: core.actions.startSession,
      achievements: achievements(data.history, data.workouts, now, data.member.goalPerWeek),
      program: programOf(data, now),
    };
    // preferredStyles is a static archetype constant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [core, data, status]);
};

export const useTrainModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(
    () => ({
      workouts: data?.workouts ?? [],
      programs: data?.programs ?? [],
      workoutById: (id: string) => data?.workouts.find((w) => w.id === id) ?? null,
      start: core.actions.startSession,
    }),
    [core, data],
  );
};

export const useSessionModel = () => {
  const core = useCore();
  const session = useCoreState((s) => s.session);
  const [now, setNow] = useState(core.now());

  useEffect(() => {
    if (session?.phase !== 'rest') return undefined;
    setNow(core.now());
    const id = setInterval(() => {
      setNow(core.now());
      core.actions.tick();
    }, 250);
    return () => clearInterval(id);
  }, [core, session?.phase]);

  const exercise = session ? session.workout.exercises[session.exerciseIndex] ?? null : null;
  const history = useCoreState((s) => s.data?.history ?? EMPTY_HISTORY);
  // "Last time" for this exercise and set: the first thing Strong and Hevy show.
  const lastSets = exercise ? lastSetsFor(history, exercise.id) : [];
  const previous = session && lastSets.length > 0 ? lastSets[Math.min(session.setIndex, lastSets.length - 1)] ?? null : null;
  const names = session ? new Map(session.workout.exercises.map((e) => [e.id, e.name] as const)) : new Map<string, string>();
  return {
    previous,
    best: exercise ? bestLoad(history, exercise.id) : null,
    /** Records this session has set so far (against everything before it). */
    records: session ? sessionRecords({ id: 'current', sets: session.sets }, history, names) : [],
    minutes: session ? Math.max(1, Math.round((core.now() - session.startedAt) / 60_000)) : 0,
    volume: session ? session.sets.reduce((sum, s) => sum + (s.load ?? 0) * s.value, 0) : 0,
    active: session !== null,
    session,
    exercise,
    nextExercise: session ? session.workout.exercises[session.exerciseIndex + 1] ?? null : null,
    progress: session ? sessionProgress(session) : 0,
    restLeft: session ? restRemaining(session, now) : 0,
    completeSet: core.actions.completeSet,
    skipRest: core.actions.skipRest,
    skipExercise: core.actions.skipExercise,
    finish: core.actions.finishSession,
    abandon: core.actions.abandonSession,
  };
};

export const useProgressModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    const now = core.now();
    const history = data?.history ?? [];
    return {
      history,
      streak: streakDays(history, now),
      volume: weeklyVolume(history, now),
      records: personalRecords(history, data?.workouts ?? []),
      totalSessions: history.length,
      totalMinutes: history.reduce((sum, h) => sum + h.minutes, 0),
      calendar: monthGrid(history, now),
      achievements: achievements(history, data?.workouts ?? [], now, data?.member.goalPerWeek ?? 3),
    };
  }, [core, data]);
};

export const useCommunityModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    const now = core.now();
    const posts = data?.posts ?? [];
    // Leaderboard: sessions in the last 30 days, the member against seeded peers.
    const mine = (data?.history ?? []).filter((h) => now - Date.parse(h.finishedAt) < 30 * 86_400_000).length;
    const board = [
      { name: 'Marta', sessions: mine + 4 },
      { name: data?.member.name ?? 'You', sessions: mine, me: true },
      { name: 'Dario', sessions: Math.max(0, mine - 2) },
      { name: 'Sam', sessions: Math.max(0, mine - 5) },
      { name: 'Ines', sessions: Math.max(0, mine - 7) },
    ].sort((a, b) => b.sessions - a.sessions);
    return { posts, board, toggleCheer: core.actions.toggleCheer, createPost: core.actions.createPost };
  }, [core, data]);
};

export const useShopModel = () => {
  const core = useCore();
  const data = useData();
  const cart = useCoreState((s) => s.cart);
  const lastOrder = useCoreState((s) => s.lastOrder);
  return useMemo(() => {
    const products = data?.products ?? [];
    const lines = cart.map((l) => ({ ...l, product: products.find((p) => p.id === l.productId)! })).filter((l) => l.product);
    return {
      products,
      lines,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      total: lines.reduce((sum, l) => sum + l.qty * l.product.price, 0),
      lastOrder,
      add: core.actions.addToCart,
      remove: core.actions.removeFromCart,
      checkout: core.actions.checkout,
    };
  }, [core, data, cart, lastOrder]);
};

export const useProfileModel = () => {
  const core = useCore();
  const data = useData();
  const deleted = useCoreState((s) => s.accountDeleted);
  return {
    member: data?.member ?? null,
    settings: data?.settings ?? null,
    accountDeleted: deleted,
    update: core.actions.updateSettings,
    deleteAccount: core.actions.deleteAccount,
  };
};

/** One workout, its exercises with the member's best and last result for each. */
export const useWorkoutModel = (id: string | undefined) => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    // No id (a bare deep link): the workout Home would suggest.
    const workout = data?.workouts.find((w) => w.id === id) ?? (id === undefined && data ? recommendWorkout(data.history, data.workouts, data.member.styles) : null);
    const history = data?.history ?? [];
    return {
      workout,
      exercises: (workout?.exercises ?? []).map((e) => ({ exercise: e, best: bestLoad(history, e.id), last: lastSetsFor(history, e.id)[0] ?? null })),
      timesDone: history.filter((h) => h.workoutId === workout?.id).length,
      inProgram: data ? programsWith(data.programs, workout?.id) : [],
      start: core.actions.startSession,
    };
  }, [core, data, id]);
};

const programsWith = (programs: readonly { id: string; title: string; workoutIds: string[] }[], workoutId: string | undefined) =>
  programs.filter((p) => workoutId !== undefined && p.workoutIds.includes(workoutId)).map((p) => p.title);

/** One exercise: cues, best load, and its history across sessions. */
export const useExerciseModel = (id: string | undefined) => {
  const data = useData();
  return useMemo(() => {
    // No id: the exercise of the member's latest set.
    const fallback = id === undefined ? data?.history[0]?.sets[0]?.exerciseId : undefined;
    const exId = id ?? fallback;
    const exercise = data?.workouts.flatMap((w) => w.exercises).find((e) => e.id === exId) ?? null;
    const history = data?.history ?? [];
    const points = exId ? exerciseHistory(history, exId) : [];
    return { exercise, best: exId ? bestLoad(history, exId) : null, points, recent: [...points].reverse().slice(0, 5) };
  }, [data, id]);
};

/** One finished session with the records it set. */
export const useLogModel = (id: string | undefined) => {
  const data = useData();
  return useMemo(() => {
    const history = data?.history ?? [];
    // No id: the latest session.
    const log = history.find((h) => h.id === id) ?? (id === undefined ? history[0] ?? null : null);
    const names = exerciseNames(data?.workouts ?? []);
    const older = log ? history.slice(history.indexOf(log) + 1) : [];
    const byExercise = log
      ? [...new Set(log.sets.map((s) => s.exerciseId))].map((exerciseId) => ({ exerciseId, name: names.get(exerciseId) ?? exerciseId, sets: log.sets.filter((s) => s.exerciseId === exerciseId) }))
      : [];
    return { log, records: log ? sessionRecords(log, older, names) : [], byExercise };
  }, [data, id]);
};

/** One class: who leads it, the policy, and booking. */
export const useClassModel = (id: string | undefined) => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    // No id: the next class.
    const gymClass = data?.classes.find((c) => c.id === id) ?? (id === undefined ? data?.classes[0] ?? null : null);
    const trainer = gymClass ? data?.trainers.find((t) => t.name === gymClass.coach) ?? null : null;
    const now = core.now();
    const hoursToStart = gymClass ? (Date.parse(gymClass.startsAt) - now) / 3_600_000 : 0;
    const cancelHours = data?.policy.cancelHours ?? 0;
    return {
      gymClass,
      trainer,
      cancelHours,
      /** Cancelling now would fall inside the late-cancel window. */
      lateCancel: !!gymClass?.bookedByMe && hoursToStart < cancelHours,
      toggleBooking: core.actions.toggleBooking,
    };
  }, [core, data, id]);
};

/** First-run setup: weekly goal, styles, reminder time and units. */
export const useWelcomeModel = () => {
  const core = useCore();
  const data = useData();
  return {
    member: data?.member ?? null,
    settings: data?.settings ?? null,
    finish: async (answers: { goalPerWeek: number; styles: Workout['style'][]; reminderTime: Settings['reminderTime']; units: Settings['units'] }) => {
      await core.actions.updateSettings({ reminderTime: answers.reminderTime, units: answers.units, reminders: true });
      await core.actions.updateMember({ goalPerWeek: answers.goalPerWeek, styles: answers.styles, onboarded: true });
    },
  };
};

const programOf = (data: NonNullable<CoreState['data']>, now: number) => {
  const program = data.programs.find((p) => p.id === data.member.programId);
  if (!program || !data.member.programStartedAt) return null;
  const progress = programProgress(program, data.history, data.member.programStartedAt, now);
  return { ...program, ...progress, next: data.workouts.find((w) => w.id === progress.nextWorkoutId) ?? null };
};

export const useProgramsModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(
    () => ({ programs: data?.programs ?? [], current: data ? programOf(data, core.now()) : null, enroll: core.actions.enroll }),
    [core, data],
  );
};

export const useClassesModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    const classes = data?.classes ?? [];
    return {
      days: classesByDay(classes),
      mine: classes.filter((c) => c.bookedByMe || c.waitlistedByMe),
      toggleBooking: core.actions.toggleBooking,
    };
  }, [core, data]);
};

export const useNutritionModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    const day = data?.nutrition ?? null;
    return {
      day,
      totals: day ? macroTotals(day) : { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      logMeal: core.actions.logMeal,
      addWater: core.actions.addWater,
    };
  }, [core, data]);
};

export const useBodyModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(() => {
    const body = data?.body ?? [];
    const recovery = data?.recovery ?? [];
    return {
      body,
      latest: body[body.length - 1] ?? null,
      change: weightChange(body),
      recovery,
      readiness: readinessBand(recovery),
      logWeight: core.actions.logWeight,
    };
  }, [core, data]);
};

export const useCoachModel = () => {
  const core = useCore();
  const data = useData();
  return useMemo(
    () => ({ coach: data?.coach ?? null, messages: data?.messages ?? [], send: core.actions.sendMessage }),
    [core, data],
  );
};

/** Everything the info-dense home needs, computed once. */
export const useCommandModel = () => {
  const home = useHomeModel(['strength', 'conditioning']);
  const body = useBodyModel();
  const nutrition = useNutritionModel();
  const coach = useCoachModel();
  const classes = useClassesModel();
  const community = useCommunityModel();
  return { home, body, nutrition, coach, classes, community };
};
