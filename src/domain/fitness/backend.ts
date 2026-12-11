import type { CartLine, GymClass, Member, Post, Product, Program, SessionLog, Settings, Workout } from './types';

/**
 * The port every app talks to. A real deployment implements it against its
 * API; the in-memory adapter below makes the repository runnable offline.
 */
export type Snapshot = {
  member: Member;
  workouts: Workout[];
  programs: Program[];
  classes: GymClass[];
  history: SessionLog[];
  posts: Post[];
  products: Product[];
  settings: Settings;
};

export type FitnessBackend = {
  load(): Promise<Snapshot>;
  saveSession(log: SessionLog): Promise<void>;
  setCheer(postId: string, on: boolean): Promise<void>;
  createPost(body: string): Promise<Post>;
  checkout(cart: CartLine[]): Promise<{ orderId: string; total: number }>;
  updateSettings(settings: Settings): Promise<void>;
  deleteAccount(): Promise<void>;
};

const DAY = 86_400_000;

const ex = (id: string, name: string, muscle: Workout['exercises'][number]['muscle'], sets: number, target: number, timed = false, restSeconds = 60) => ({
  id, name, muscle, sets, target, timed, restSeconds,
});

export const SEED_WORKOUTS: Workout[] = [
  { id: 'w-heavy-pull', title: 'Heavy Pull', focus: 'Back & grip', minutes: 50, level: 'advanced', style: 'strength', exercises: [ex('deadlift', 'Deadlift', 'back', 5, 5, false, 150), ex('row', 'Barbell Row', 'back', 4, 8, false, 90), ex('pullup', 'Weighted Pull-up', 'back', 4, 6, false, 90), ex('farmer', "Farmer's Carry", 'full', 3, 40, true, 60)] },
  { id: 'w-press-day', title: 'Press Day', focus: 'Chest & shoulders', minutes: 45, level: 'intermediate', style: 'strength', exercises: [ex('bench', 'Bench Press', 'chest', 5, 5, false, 120), ex('ohp', 'Overhead Press', 'shoulders', 4, 6, false, 90), ex('dip', 'Dips', 'chest', 3, 10), ex('lateral', 'Lateral Raise', 'shoulders', 3, 15, false, 45)] },
  { id: 'w-leg-engine', title: 'Leg Engine', focus: 'Quads & glutes', minutes: 55, level: 'advanced', style: 'strength', exercises: [ex('squat', 'Back Squat', 'legs', 5, 5, false, 150), ex('rdl', 'Romanian Deadlift', 'legs', 4, 8, false, 90), ex('lunge', 'Walking Lunge', 'legs', 3, 12), ex('calf', 'Calf Raise', 'legs', 3, 15, false, 45)] },
  { id: 'w-metcon', title: 'Furnace 20', focus: 'Conditioning', minutes: 20, level: 'intermediate', style: 'conditioning', exercises: [ex('burpee', 'Burpees', 'full', 4, 40, true, 20), ex('kbswing', 'Kettlebell Swing', 'full', 4, 40, true, 20), ex('row-erg', 'Row Erg Sprint', 'full', 4, 40, true, 20)] },
  { id: 'w-morning-flow', title: 'Morning Flow', focus: 'Mobility & breath', minutes: 25, level: 'beginner', style: 'flow', exercises: [ex('cat-cow', 'Cat-Cow', 'core', 2, 45, true, 15), ex('lowlunge', 'Low Lunge', 'legs', 2, 45, true, 15), ex('downdog', 'Downward Dog', 'full', 2, 60, true, 15), ex('childs', "Child's Pose", 'full', 1, 90, true, 0)] },
  { id: 'w-core-balance', title: 'Core & Balance', focus: 'Deep core', minutes: 30, level: 'beginner', style: 'mobility', exercises: [ex('deadbug', 'Dead Bug', 'core', 3, 10, false, 30), ex('sideplank', 'Side Plank', 'core', 3, 30, true, 30), ex('birddog', 'Bird Dog', 'core', 3, 10, false, 30), ex('glutebridge', 'Glute Bridge', 'legs', 3, 12, false, 30)] },
  { id: 'w-evening-unwind', title: 'Evening Unwind', focus: 'Hips & spine', minutes: 20, level: 'beginner', style: 'flow', exercises: [ex('pigeon', 'Pigeon Pose', 'legs', 2, 60, true, 10), ex('twist', 'Supine Twist', 'core', 2, 45, true, 10), ex('legsup', 'Legs Up the Wall', 'full', 1, 120, true, 0)] },
  { id: 'w-full-body', title: 'Full Body Base', focus: 'Everything, moderately', minutes: 40, level: 'beginner', style: 'strength', exercises: [ex('goblet', 'Goblet Squat', 'legs', 3, 10), ex('pushup', 'Push-up', 'chest', 3, 12), ex('dbrow', 'Dumbbell Row', 'back', 3, 10), ex('plank', 'Plank', 'core', 3, 40, true, 30)] },
];

const SEED_PROGRAMS: Program[] = [
  { id: 'p-strength-531', title: 'Iron Cycle', weeks: 6, workoutIds: ['w-heavy-pull', 'w-press-day', 'w-leg-engine'], blurb: 'Three heavy days a week, add load every week.' },
  { id: 'p-calm-core', title: 'Soft Strength', weeks: 4, workoutIds: ['w-core-balance', 'w-morning-flow', 'w-evening-unwind'], blurb: 'Gentle strength and mobility you look forward to.' },
  { id: 'p-engine', title: 'Engine Builder', weeks: 4, workoutIds: ['w-metcon', 'w-full-body'], blurb: 'Short, hard sessions that build your engine.' },
];

/** Deterministic pseudo-history so screens have something real to show. */
const seedHistory = (now: number): SessionLog[] => {
  const pattern = [1, 2, 4, 5, 7, 8, 9, 11, 13, 15, 16, 19, 22, 23, 26, 29];
  return pattern.map((daysAgo, index) => {
    const workout = SEED_WORKOUTS[index % SEED_WORKOUTS.length]!;
    const sets = workout.exercises.flatMap((exercise) =>
      Array.from({ length: exercise.sets }, (_, s) => ({
        exerciseId: exercise.id,
        value: exercise.target,
        load: exercise.timed ? null : 20 + ((index * 7 + s * 5) % 60),
      })),
    );
    return {
      id: `log-${index}`,
      workoutId: workout.id,
      workoutTitle: workout.title,
      finishedAt: new Date(now - daysAgo * DAY + 18 * 3_600_000).toISOString(),
      minutes: workout.minutes,
      volume: sets.reduce((sum, set) => sum + (set.load ?? 0) * set.value, 0),
      sets,
      note: index % 3 === 0 ? 'Felt strong today.' : '',
    };
  });
};

export type MemoryBackendOptions = { now?: () => number; latencyMs?: number };

export const createMemoryBackend = (options: MemoryBackendOptions = {}): FitnessBackend => {
  const now = options.now ?? Date.now;
  const latency = options.latencyMs ?? 120;
  const wait = <T>(value: T): Promise<T> =>
    latency > 0 ? new Promise((resolve) => setTimeout(() => resolve(value), latency)) : Promise.resolve(value);

  const t = now();
  const state: Snapshot = {
    member: { id: 'm-1', name: 'Alex', joinedAt: new Date(t - 120 * DAY).toISOString(), goalPerWeek: 4 },
    workouts: SEED_WORKOUTS,
    programs: SEED_PROGRAMS,
    classes: [
      { id: 'c-1', title: 'Barbell Club', coach: 'Marta', startsAt: new Date(t + 3 * 3_600_000).toISOString(), spotsLeft: 4 },
      { id: 'c-2', title: 'Slow Flow', coach: 'Ines', startsAt: new Date(t + 26 * 3_600_000).toISOString(), spotsLeft: 9 },
      { id: 'c-3', title: 'Engine Hour', coach: 'Dario', startsAt: new Date(t + 30 * 3_600_000).toISOString(), spotsLeft: 2 },
    ],
    history: seedHistory(t),
    posts: [
      { id: 'post-1', author: 'Marta', body: 'New squat PR at 140 kg. Two years of showing up.', createdAt: new Date(t - 2 * 3_600_000).toISOString(), cheers: 24, cheeredByMe: false },
      { id: 'post-2', author: 'Sam', body: 'First week without missing a session.', createdAt: new Date(t - 9 * 3_600_000).toISOString(), cheers: 11, cheeredByMe: true },
      { id: 'post-3', author: 'Ines', body: 'Saturday slow flow is open to beginners, bring a friend.', createdAt: new Date(t - DAY).toISOString(), cheers: 8, cheeredByMe: false },
      { id: 'post-4', author: 'Dario', body: 'Engine Hour leaderboard resets Monday.', createdAt: new Date(t - 2 * DAY).toISOString(), cheers: 15, cheeredByMe: false },
    ],
    products: [
      { id: 'pr-1', name: 'Lifting Belt', price: 59, tag: 'gear' },
      { id: 'pr-2', name: 'Chalk Block', price: 6, tag: 'gear' },
      { id: 'pr-3', name: 'Whey 1 kg', price: 34, tag: 'fuel' },
      { id: 'pr-4', name: 'Club Tee', price: 25, tag: 'merch' },
      { id: 'pr-5', name: '10-Class Pass', price: 120, tag: 'pass' },
      { id: 'pr-6', name: 'Shaker', price: 9, tag: 'gear' },
    ],
    settings: { reminders: true, units: 'kg', shareActivity: true },
  };

  return {
    load: () => wait(JSON.parse(JSON.stringify(state)) as Snapshot),
    saveSession: async (log) => {
      state.history = [log, ...state.history];
      await wait(undefined);
    },
    setCheer: async (postId, on) => {
      state.posts = state.posts.map((p) =>
        p.id === postId && p.cheeredByMe !== on ? { ...p, cheeredByMe: on, cheers: p.cheers + (on ? 1 : -1) } : p,
      );
      await wait(undefined);
    },
    createPost: async (body) => {
      const post: Post = { id: `post-${now()}`, author: state.member.name, body, createdAt: new Date(now()).toISOString(), cheers: 0, cheeredByMe: false };
      state.posts = [post, ...state.posts];
      return wait(post);
    },
    checkout: async (cart) => {
      const total = cart.reduce((sum, line) => sum + (state.products.find((p) => p.id === line.productId)?.price ?? 0) * line.qty, 0);
      return wait({ orderId: `order-${now()}`, total });
    },
    updateSettings: async (settings) => {
      state.settings = settings;
      await wait(undefined);
    },
    deleteAccount: () => wait(undefined),
  };
};
