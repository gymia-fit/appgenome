import type {
  BodyEntry,
  CartLine,
  Coach,
  CoachMessage,
  GymClass,
  Meal,
  Member,
  NutritionDay,
  Post,
  Product,
  Program,
  Recovery,
  SessionLog,
  Settings,
  Workout,
  Announcement,
  Challenge,
} from './types';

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
  nutrition: NutritionDay;
  body: BodyEntry[];
  recovery: Recovery[];
  coach: Coach;
  messages: CoachMessage[];
  announcements: Announcement[];
  challenge: Challenge | null;
};

export type FitnessBackend = {
  load(): Promise<Snapshot>;
  saveSession(log: SessionLog): Promise<void>;
  setCheer(postId: string, on: boolean): Promise<void>;
  createPost(body: string): Promise<Post>;
  checkout(cart: CartLine[]): Promise<{ orderId: string; total: number }>;
  updateSettings(settings: Settings): Promise<void>;
  deleteAccount(): Promise<void>;
  /** Books, or joins the waitlist when full; `on: false` cancels either. */
  setBooking(classId: string, on: boolean): Promise<GymClass>;
  logMeal(meal: Meal): Promise<void>;
  setWater(ml: number): Promise<void>;
  logBody(entry: BodyEntry): Promise<void>;
  /** Returns the member's message and, when the coach answers, the reply. */
  sendMessage(body: string): Promise<CoachMessage[]>;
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


const CLASS_TEMPLATES = [
  { title: 'Barbell Club', coach: 'Marta', room: 'Platform', durationMin: 60, intensity: 3, capacity: 12 },
  { title: 'Slow Flow', coach: 'Ines', room: 'Studio', durationMin: 45, intensity: 1, capacity: 20 },
  { title: 'Engine Hour', coach: 'Dario', room: 'Turf', durationMin: 50, intensity: 3, capacity: 16 },
  { title: 'Mobility Lab', coach: 'Ines', room: 'Studio', durationMin: 30, intensity: 1, capacity: 14 },
  { title: 'Hyrox Prep', coach: 'Dario', room: 'Turf', durationMin: 60, intensity: 3, capacity: 10 },
  { title: 'Strength Basics', coach: 'Marta', room: 'Platform', durationMin: 45, intensity: 2, capacity: 8 },
] as const;
const CLASS_HOURS = [7, 12.5, 18, 19.5];

/** Seven days of timetable; some classes full so the waitlist path is visible. */
const seedClasses = (now: number): GymClass[] => {
  const midnight = now - (now % DAY);
  const out: GymClass[] = [];
  for (let d = 0; d < 7; d += 1) {
    CLASS_HOURS.forEach((hour, slot) => {
      const t = CLASS_TEMPLATES[(d * 2 + slot) % CLASS_TEMPLATES.length]!;
      const startsAt = midnight + d * DAY + hour * 3_600_000;
      if (startsAt < now + 30 * 60_000) return;
      const booked = Math.min(t.capacity, Math.round(t.capacity * (((d * 7 + slot * 3) % 10) / 9)));
      out.push({
        id: `c-${d}-${slot}`,
        title: t.title,
        coach: t.coach,
        room: t.room,
        startsAt: new Date(startsAt).toISOString(),
        durationMin: t.durationMin,
        intensity: t.intensity,
        capacity: t.capacity,
        booked,
        spotsLeft: t.capacity - booked,
        bookedByMe: d === 1 && slot === 0,
        waitlistedByMe: false,
      });
    });
  }
  return out.map((c) => (c.bookedByMe ? { ...c, booked: Math.min(c.capacity, c.booked + 1), spotsLeft: Math.max(0, c.spotsLeft - 1) } : c));
};

const seedNutrition = (now: number): NutritionDay => {
  const at = (h: number) => new Date(now - (now % DAY) + h * 3_600_000).toISOString();
  return {
    targets: { kcal: 2600, protein: 170, carbs: 290, fat: 80, waterMl: 3000 },
    waterMl: 1250,
    meals: [
      { id: 'meal-1', name: 'Oats, whey, berries', at: at(7.5), kcal: 520, protein: 38, carbs: 72, fat: 9 },
      { id: 'meal-2', name: 'Chicken rice bowl', at: at(12.75), kcal: 780, protein: 55, carbs: 95, fat: 18 },
    ],
  };
};

const seedBody = (now: number): BodyEntry[] =>
  Array.from({ length: 12 }, (_, i) => {
    const weeksAgo = 11 - i;
    const wobble = ((i * 37) % 7) / 10 - 0.3;
    return {
      date: new Date(now - weeksAgo * 7 * DAY).toISOString(),
      weightKg: Math.round((84.6 - i * 0.32 + wobble) * 10) / 10,
      bodyFatPct: Math.round((19.8 - i * 0.18 + wobble / 2) * 10) / 10,
      waistCm: Math.round((88 - i * 0.25) * 10) / 10,
    };
  });

const seedRecovery = (now: number): Recovery[] =>
  Array.from({ length: 14 }, (_, i) => {
    const daysAgo = 13 - i;
    const wave = Math.sin(i * 0.9);
    const hrv = Math.round(62 + wave * 9 + i * 0.4);
    const sleepHours = Math.round((7.1 + Math.cos(i * 1.3) * 0.8) * 10) / 10;
    const restingHr = Math.round(54 - wave * 3);
    return {
      date: new Date(now - daysAgo * DAY).toISOString(),
      hrv,
      restingHr,
      sleepHours,
      readiness: Math.max(20, Math.min(99, Math.round(hrv * 0.8 + sleepHours * 4 - (restingHr - 50) * 1.5))),
    };
  });

const COACH_REPLIES = [
  'Noted. Keep RPE around 7 today and we reassess on Monday.',
  'Good. Swap the last conditioning block for a 20 min walk if sleep stays under 7 h.',
  'Great work. I moved your deload to next week.',
];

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
    classes: seedClasses(t),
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
    nutrition: seedNutrition(t),
    body: seedBody(t),
    recovery: seedRecovery(t),
    coach: { name: 'Dario', role: 'Head coach' },
    announcements: [
      { id: 'ann-1', title: 'Open on the holiday Monday', body: 'Doors 8:00 to 14:00, classes as Sunday.', from: 'Front desk', at: new Date(t - 5 * 3_600_000).toISOString() },
      { id: 'ann-2', title: 'New squat racks on the platform', body: 'Two more racks from Thursday. Book Barbell Club early.', from: 'Marta', at: new Date(t - 3 * DAY).toISOString() },
    ],
    challenge: {
      id: 'ch-1',
      title: '12 sessions in 30 days',
      targetSessions: 12,
      startsAt: new Date(t - 18 * DAY).toISOString(),
      endsAt: new Date(t + 12 * DAY).toISOString(),
      participants: 86,
    },
    messages: [
      { id: 'msg-1', from: 'coach', body: 'Week 3 of the block. Heavy pulls Thursday, keep sleep above 7 h.', at: new Date(t - 26 * 3_600_000).toISOString() },
      { id: 'msg-2', from: 'me', body: 'Left knee a bit stiff after lunges.', at: new Date(t - 20 * 3_600_000).toISOString() },
      { id: 'msg-3', from: 'coach', body: 'Swap lunges for step-ups this week. Tell me how it feels.', at: new Date(t - 19 * 3_600_000).toISOString() },
    ],
  };
  let replyIndex = 0;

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
    setBooking: async (classId, on) => {
      const current = state.classes.find((c) => c.id === classId);
      if (!current) throw new Error(`unknown class ${classId}`);
      let next = current;
      if (on && !current.bookedByMe && !current.waitlistedByMe) {
        next = current.spotsLeft > 0
          ? { ...current, bookedByMe: true, booked: current.booked + 1, spotsLeft: current.spotsLeft - 1 }
          : { ...current, waitlistedByMe: true };
      } else if (!on && current.bookedByMe) {
        next = { ...current, bookedByMe: false, booked: current.booked - 1, spotsLeft: current.spotsLeft + 1 };
      } else if (!on && current.waitlistedByMe) {
        next = { ...current, waitlistedByMe: false };
      }
      state.classes = state.classes.map((c) => (c.id === classId ? next : c));
      return wait(next);
    },
    logMeal: async (meal) => {
      state.nutrition = { ...state.nutrition, meals: [...state.nutrition.meals, meal] };
      await wait(undefined);
    },
    setWater: async (ml) => {
      state.nutrition = { ...state.nutrition, waterMl: ml };
      await wait(undefined);
    },
    logBody: async (entry) => {
      state.body = [...state.body, entry];
      await wait(undefined);
    },
    sendMessage: async (body) => {
      const mine: CoachMessage = { id: `msg-${now()}`, from: 'me', body, at: new Date(now()).toISOString() };
      const reply: CoachMessage = { id: `msg-${now()}-r`, from: 'coach', body: COACH_REPLIES[replyIndex % COACH_REPLIES.length]!, at: new Date(now() + 1000).toISOString() };
      replyIndex += 1;
      state.messages = [...state.messages, mine, reply];
      return wait([mine, reply]);
    },
  };
};
