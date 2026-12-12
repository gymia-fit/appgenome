/** Fitness domain model. UI-free; every generated app shares it. */

export type Muscle = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'full';

export type Exercise = {
  id: string;
  name: string;
  muscle: Muscle;
  /** Reps per set, or seconds when `timed`. */
  target: number;
  sets: number;
  timed: boolean;
  restSeconds: number;
  /** Two or three form cues, shown on the exercise page. */
  cues?: readonly string[];
};

export type Workout = {
  id: string;
  title: string;
  focus: string;
  minutes: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  style: 'strength' | 'conditioning' | 'mobility' | 'flow';
  exercises: Exercise[];
};

export type Program = { id: string; title: string; weeks: number; workoutIds: string[]; blurb: string };

export type GymClass = {
  id: string;
  title: string;
  coach: string;
  room: string;
  startsAt: string;
  durationMin: number;
  intensity: 1 | 2 | 3;
  capacity: number;
  booked: number;
  spotsLeft: number;
  bookedByMe: boolean;
  waitlistedByMe: boolean;
  /** What to expect, in the gym's words. */
  description: string;
  /** The member's place on the waitlist, when on it. */
  waitlistPosition: number | null;
};

/** A coach or teacher who leads classes. */
export type Trainer = { name: string; role: string; bio: string };

/** House rules the class pages must state before the member books. */
export type BookingPolicy = { cancelHours: number };

export type CompletedSet = { exerciseId: string; value: number; load: number | null };

export type SessionLog = {
  id: string;
  workoutId: string;
  workoutTitle: string;
  finishedAt: string;
  minutes: number;
  volume: number;
  sets: CompletedSet[];
  note: string;
  /** Session RPE, 1 (very easy) to 10 (max effort), if the member rated it. */
  effort?: number;
};

export type Member = {
  id: string;
  name: string;
  joinedAt: string;
  goalPerWeek: number;
  /** Set by the welcome flow; until then the app asks first. */
  onboarded: boolean;
  /** Styles the member picked, used to suggest workouts. Empty = no preference. */
  styles: Workout['style'][];
  /** The program the member follows, and when they started it. */
  programId: string | null;
  programStartedAt: string | null;
};

export type Post = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  cheers: number;
  cheeredByMe: boolean;
};

export type Product = { id: string; name: string; price: number; tag: string };

export type CartLine = { productId: string; qty: number };

export type ReminderTime = 'morning' | 'midday' | 'evening';
export type NotifyTopic = 'classes' | 'coach' | 'challenges';
export type Settings = {
  reminders: boolean;
  units: 'kg' | 'lb';
  shareActivity: boolean;
  /** When the workout reminder arrives. */
  reminderTime: ReminderTime;
  /** Which kinds of news the member is notified about. */
  notify: Record<NotifyTopic, boolean>;
  /** Follow the brand's scheme, or the member's own choice. */
  appearance: Appearance;
};

export type Appearance = 'brand' | 'light' | 'dark';

export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

export type Meal = Macros & { id: string; name: string; at: string };

export type NutritionDay = { targets: Macros & { waterMl: number }; meals: Meal[]; waterMl: number };

export type BodyEntry = { date: string; weightKg: number; bodyFatPct: number; waistCm: number };

/** One night of wearable data. */
export type Recovery = { date: string; hrv: number; restingHr: number; sleepHours: number; readiness: number };

export type CoachMessage = { id: string; from: 'coach' | 'me'; body: string; at: string };

export type Coach = { name: string; role: string };

/** A message from the gym to every member (opening hours, events, coach notes). */
export type Announcement = { id: string; title: string; body: string; from: string; at: string };

/** A gym-wide challenge; progress is counted from the member's own sessions in the window. */
export type Challenge = { id: string; title: string; targetSessions: number; startsAt: string; endsAt: string; participants: number };
