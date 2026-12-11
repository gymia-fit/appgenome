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
} from './insights';
import { restRemaining, sessionProgress } from './session';
import type { Workout } from './types';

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
      suggested: recommendWorkout(data.history, data.workouts, preferredStyles),
      nextClass: data.classes[0] ?? null,
      classes: data.classes,
      lastSession: data.history[0] ?? null,
      highlight: [...data.posts].sort((a, b) => b.cheers - a.cheers)[0] ?? null,
      programs: data.programs,
      announcement: data.announcements[0] ?? null,
      challenge: data.challenge ? { ...data.challenge, ...challengeProgress(data.challenge, data.history, now) } : null,
      pass: { code: passCode(data.member.id, now), name: data.member.name },
      start: core.actions.startSession,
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
  return {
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
