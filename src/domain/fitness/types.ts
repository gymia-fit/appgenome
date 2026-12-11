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

export type GymClass = { id: string; title: string; coach: string; startsAt: string; spotsLeft: number };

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
};

export type Member = { id: string; name: string; joinedAt: string; goalPerWeek: number };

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

export type Settings = { reminders: boolean; units: 'kg' | 'lb'; shareActivity: boolean };
