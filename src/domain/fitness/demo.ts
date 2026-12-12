import type { Muscle, Workout } from './types';

/** Kept here (not imported from backend.ts) so demo.ts stays free of a cycle; backend re-uses the same words. */
const MUSCLE_CUES: Record<Muscle, readonly string[]> = {
  chest: ['Shoulder blades back and down', 'Lower under control', 'Press through the whole hand'],
  back: ['Brace before you pull', 'Lead with the elbows', 'Keep the ribs down'],
  legs: ['Knees track over the toes', 'Push the floor away', 'Stay tall through the chest'],
  shoulders: ['Squeeze the glutes', 'Head through at the top', 'No arching to finish'],
  arms: ['Elbows stay still', 'Full range, no swing', 'Slow on the way down'],
  core: ['Exhale as you brace', 'Lower back stays heavy', 'Move slowly, keep the shape'],
  full: ['Breathe steadily', 'Quality over speed', 'Rest before form breaks'],
};

/**
 * Demo content per gym type, so each example app shows what that kind of gym
 * really runs: a yoga studio's timetable is not "Hyrox Prep", a big gym's
 * home does not say "practice". Only the in-memory backend uses this; a real
 * deployment loads the gym's own data through the same port.
 */

export type ClassTemplate = { title: string; coach: string; room: string; durationMin: number; intensity: 1 | 2 | 3; capacity: number };

export type DemoGym = {
  /** Workout ids from the shared library, plus any type-specific workouts, in the order they matter. */
  workouts: readonly string[];
  extraWorkouts?: readonly Workout[];
  classes: readonly ClassTemplate[];
  posts: readonly { author: string; body: string; cheers: number }[];
  announcements: readonly { title: string; body: string; from: string }[];
  challenge: { title: string; targetSessions: number; participants: number };
  coach: { name: string; role: string };
  products: readonly { name: string; price: number; tag: string }[];
};

const ex = (id: string, name: string, muscle: Workout['exercises'][number]['muscle'], sets: number, target: number, timed = false, restSeconds = 60) => ({
  cues: MUSCLE_CUES[muscle],
  id, name, muscle, sets, target, timed, restSeconds,
});

const DEFAULT: DemoGym = {
  workouts: ['w-heavy-pull', 'w-press-day', 'w-leg-engine', 'w-metcon', 'w-morning-flow', 'w-core-balance', 'w-evening-unwind', 'w-full-body'],
  classes: [
    { title: 'Barbell Club', coach: 'Marta', room: 'Platform', durationMin: 60, intensity: 3, capacity: 12 },
    { title: 'Slow Flow', coach: 'Ines', room: 'Studio', durationMin: 45, intensity: 1, capacity: 20 },
    { title: 'Engine Hour', coach: 'Dario', room: 'Turf', durationMin: 50, intensity: 3, capacity: 16 },
    { title: 'Mobility Lab', coach: 'Ines', room: 'Studio', durationMin: 30, intensity: 1, capacity: 14 },
    { title: 'Hyrox Prep', coach: 'Dario', room: 'Turf', durationMin: 60, intensity: 3, capacity: 10 },
    { title: 'Strength Basics', coach: 'Marta', room: 'Platform', durationMin: 45, intensity: 2, capacity: 8 },
  ],
  posts: [
    { author: 'Marta', body: 'New squat PR at 140 kg. Two years of showing up.', cheers: 24 },
    { author: 'Sam', body: 'First week without missing a session.', cheers: 11 },
    { author: 'Ines', body: 'Saturday slow flow is open to beginners, bring a friend.', cheers: 8 },
    { author: 'Dario', body: 'Engine Hour leaderboard resets Monday.', cheers: 15 },
  ],
  announcements: [
    { title: 'Open on the holiday Monday', body: 'Doors 8:00 to 14:00, classes as Sunday.', from: 'Front desk' },
    { title: 'New squat racks on the platform', body: 'Two more racks from Thursday. Book Barbell Club early.', from: 'Marta' },
  ],
  challenge: { title: '12 sessions in 30 days', targetSessions: 12, participants: 86 },
  coach: { name: 'Dario', role: 'Head coach' },
  products: [
    { name: 'Lifting Belt', price: 59, tag: 'gear' },
    { name: 'Chalk Block', price: 6, tag: 'gear' },
    { name: 'Whey 1 kg', price: 34, tag: 'fuel' },
    { name: 'Club Tee', price: 25, tag: 'merch' },
    { name: '10-Class Pass', price: 120, tag: 'pass' },
    { name: 'Shaker', price: 9, tag: 'gear' },
  ],
};

export const DEMO: Record<string, DemoGym> = {
  bigbox: {
    ...DEFAULT,
    workouts: ['w-machine-circuit', 'w-full-body', 'w-press-day', 'w-leg-engine', 'w-tread-intervals', 'w-core-balance', 'w-heavy-pull'],
    extraWorkouts: [
      { id: 'w-machine-circuit', title: 'Machine Circuit', focus: 'Whole body, guided', minutes: 35, level: 'beginner', style: 'strength', exercises: [ex('legpress', 'Leg Press', 'legs', 3, 12), ex('chestpress', 'Chest Press Machine', 'chest', 3, 12), ex('latpull', 'Lat Pulldown', 'back', 3, 12), ex('cablecrunch', 'Cable Crunch', 'core', 3, 15, false, 45)] },
      { id: 'w-tread-intervals', title: 'Treadmill Intervals', focus: 'Cardio', minutes: 25, level: 'intermediate', style: 'conditioning', exercises: [ex('tread-fast', 'Fast Run', 'full', 6, 60, true, 60), ex('tread-walk', 'Incline Walk', 'legs', 1, 300, true, 0)] },
    ],
    classes: [
      { title: 'Spin 45', coach: 'Luca', room: 'Cycle studio', durationMin: 45, intensity: 3, capacity: 30 },
      { title: 'Barbell Pump', coach: 'Marta', room: 'Studio 1', durationMin: 55, intensity: 2, capacity: 28 },
      { title: 'Core Express', coach: 'Sofia', room: 'Studio 2', durationMin: 20, intensity: 2, capacity: 25 },
      { title: 'Stretch & Release', coach: 'Sofia', room: 'Studio 2', durationMin: 30, intensity: 1, capacity: 25 },
    ],
    posts: [
      { author: 'Front desk', body: 'Quietest hours this week: 10:00 to 15:00.', cheers: 31 },
      { author: 'Sam', body: 'Three months in, first time on the leg press without the pin at the top.', cheers: 12 },
    ],
    announcements: [
      { title: 'New leg-press machines', body: 'Two new machines on the upper floor from Monday.', from: 'Front desk' },
      { title: 'Open on the holiday Monday', body: 'Doors 8:00 to 14:00.', from: 'Front desk' },
    ],
    challenge: { title: '12 visits in 30 days', targetSessions: 12, participants: 412 },
    coach: { name: 'Luca', role: 'Floor trainer' },
    products: [
      { name: 'Guest pass', price: 10, tag: 'pass' },
      { name: 'Personal training intro', price: 45, tag: 'pass' },
      { name: 'Protein shake', price: 4, tag: 'fuel' },
      { name: 'Padlock', price: 8, tag: 'gear' },
    ],
  },
  boutique: {
    ...DEFAULT,
    workouts: ['w-metcon', 'w-full-body', 'w-core-balance', 'w-press-day'],
    classes: [
      { title: 'Tread 50', coach: 'Nadia', room: 'Red room', durationMin: 50, intensity: 3, capacity: 24 },
      { title: 'Ride 45', coach: 'Leo', room: 'Ride room', durationMin: 45, intensity: 3, capacity: 32 },
      { title: 'Sculpt 30', coach: 'Nadia', room: 'Floor', durationMin: 30, intensity: 2, capacity: 20 },
      { title: 'Low Impact 45', coach: 'Leo', room: 'Floor', durationMin: 45, intensity: 1, capacity: 20 },
    ],
    posts: [
      { author: 'Nadia', body: 'Tread 50 at 7:00 is full, 3 on the waitlist. Join it, spots open up.', cheers: 19 },
      { author: 'Jo', body: 'Class 50 today. Thank you Leo for every playlist.', cheers: 27 },
    ],
    announcements: [
      { title: 'New 20-class pack', body: 'Best price per class, valid 4 months.', from: 'Studio team' },
    ],
    challenge: { title: '10 classes in 30 days', targetSessions: 10, participants: 140 },
    coach: { name: 'Nadia', role: 'Lead instructor' },
    products: [
      { name: '5-class pack', price: 95, tag: 'pass' },
      { name: '20-class pack', price: 320, tag: 'pass' },
      { name: 'Grip socks', price: 12, tag: 'gear' },
      { name: 'Studio tee', price: 28, tag: 'merch' },
    ],
  },
  crossfit: {
    ...DEFAULT,
    workouts: ['w-wod-chipper', 'w-metcon', 'w-heavy-pull', 'w-leg-engine', 'w-press-day', 'w-oly-skill'],
    extraWorkouts: [
      { id: 'w-wod-chipper', title: 'WOD: The Chipper', focus: 'For time, 21-15-9', minutes: 25, level: 'advanced', style: 'conditioning', exercises: [ex('thruster', 'Thrusters', 'full', 3, 15, false, 0), ex('c2b', 'Chest-to-bar Pull-ups', 'back', 3, 15, false, 0), ex('boxjump', 'Box Jumps', 'legs', 3, 15, false, 0)] },
      { id: 'w-oly-skill', title: 'Snatch Skill', focus: 'Olympic lifting', minutes: 45, level: 'intermediate', style: 'strength', exercises: [ex('hangsnatch', 'Hang Power Snatch', 'full', 6, 2, false, 90), ex('ohs', 'Overhead Squat', 'legs', 4, 3, false, 90)] },
    ],
    classes: [
      { title: 'WOD', coach: 'Dario', room: 'Main floor', durationMin: 60, intensity: 3, capacity: 16 },
      { title: 'Olympic Lifting', coach: 'Marta', room: 'Platforms', durationMin: 60, intensity: 2, capacity: 8 },
      { title: 'Gymnastics Skills', coach: 'Kai', room: 'Rig', durationMin: 45, intensity: 2, capacity: 12 },
      { title: 'Open Gym', coach: 'Kai', room: 'Main floor', durationMin: 90, intensity: 1, capacity: 20 },
    ],
    posts: [
      { author: 'Marta', body: 'New squat PR at 140 kg. Two years of showing up.', cheers: 24 },
      { author: 'Kai', body: 'Sub-10 on the chipper. Whiteboard is getting spicy.', cheers: 18 },
      { author: 'Dario', body: 'Saturday partner WOD, bring a friend.', cheers: 15 },
    ],
    announcements: [
      { title: 'Partner WOD on Saturday', body: '10:00, all levels, bring a friend for free.', from: 'Dario' },
      { title: 'New bars on the platforms', body: 'Two women\'s bars added for Olympic Lifting.', from: 'Marta' },
    ],
    challenge: { title: '20 WODs this month', targetSessions: 20, participants: 64 },
    coach: { name: 'Dario', role: 'Head coach' },
    products: [
      { name: 'Chalk Block', price: 6, tag: 'gear' },
      { name: 'Jump rope', price: 22, tag: 'gear' },
      { name: 'Box tee', price: 25, tag: 'merch' },
      { name: 'Drop-in WOD', price: 20, tag: 'pass' },
    ],
  },
  pt: {
    ...DEFAULT,
    workouts: ['w-upper-a', 'w-lower-a', 'w-full-body', 'w-core-balance', 'w-metcon'],
    extraWorkouts: [
      { id: 'w-upper-a', title: 'Upper A (week 3)', focus: 'Programmed by Dario', minutes: 50, level: 'intermediate', style: 'strength', exercises: [ex('incdb', 'Incline DB Press', 'chest', 4, 8, false, 90), ex('csrow', 'Chest-supported Row', 'back', 4, 10, false, 90), ex('arnold', 'Arnold Press', 'shoulders', 3, 10, false, 75), ex('facepull', 'Face Pull', 'shoulders', 3, 15, false, 45)] },
      { id: 'w-lower-a', title: 'Lower A (week 3)', focus: 'Programmed by Dario', minutes: 55, level: 'intermediate', style: 'strength', exercises: [ex('hbsquat', 'High-bar Squat', 'legs', 4, 6, false, 150), ex('stepup', 'Step-up', 'legs', 3, 10, false, 60), ex('hamcurl', 'Hamstring Curl', 'legs', 3, 12, false, 60)] },
    ],
    classes: [
      { title: '1:1 with Dario', coach: 'Dario', room: 'Suite 1', durationMin: 60, intensity: 2, capacity: 1 },
      { title: 'Small-group Strength', coach: 'Dario', room: 'Floor', durationMin: 45, intensity: 2, capacity: 4 },
      { title: 'Body check-in', coach: 'Dario', room: 'Suite 1', durationMin: 20, intensity: 1, capacity: 1 },
    ],
    posts: [
      { author: 'Dario', body: 'Reminder: log your sleep, it changes what I give you next week.', cheers: 9 },
    ],
    announcements: [
      { title: 'Check-ins move to Fridays', body: 'Body check-ins now Friday mornings.', from: 'Dario' },
    ],
    challenge: { title: 'Hit protein 6 days of 7', targetSessions: 6, participants: 18 },
    coach: { name: 'Dario', role: 'Your coach' },
    products: [
      { name: '10-session block', price: 600, tag: 'pass' },
      { name: 'Nutrition plan', price: 80, tag: 'pass' },
      { name: 'Whey 1 kg', price: 34, tag: 'fuel' },
    ],
  },
  yoga: {
    ...DEFAULT,
    workouts: ['w-evening-unwind', 'w-morning-flow', 'w-core-balance', 'w-yin-hips'],
    extraWorkouts: [
      { id: 'w-yin-hips', title: 'Yin for Hips', focus: 'Long holds, slow', minutes: 35, level: 'beginner', style: 'flow', exercises: [ex('butterfly', 'Butterfly', 'legs', 1, 180, true, 10), ex('dragon', 'Dragon', 'legs', 2, 120, true, 10), ex('savasana', 'Savasana', 'full', 1, 300, true, 0)] },
    ],
    classes: [
      { title: 'Slow Flow', coach: 'Ines', room: 'Studio', durationMin: 60, intensity: 1, capacity: 20 },
      { title: 'Vinyasa 60', coach: 'Maya', room: 'Studio', durationMin: 60, intensity: 2, capacity: 22 },
      { title: 'Yin & Restore', coach: 'Ines', room: 'Small room', durationMin: 75, intensity: 1, capacity: 12 },
      { title: 'Breathwork', coach: 'Maya', room: 'Small room', durationMin: 30, intensity: 1, capacity: 12 },
    ],
    posts: [
      { author: 'Ines', body: 'Saturday slow flow is open to beginners, bring a friend.', cheers: 8 },
      { author: 'Lena', body: 'First time I touched my toes in ten years.', cheers: 21 },
    ],
    announcements: [
      { title: 'New mats in the small room', body: 'Cork mats for Yin & Restore, bring your own towel.', from: 'Front desk' },
      { title: 'Full moon breathwork', body: 'Friday 20:00, 30 minutes, free for members.', from: 'Maya' },
    ],
    challenge: { title: '21 days of practice', targetSessions: 21, participants: 57 },
    coach: { name: 'Ines', role: 'Lead teacher' },
    products: [
      { name: '10-class card', price: 140, tag: 'pass' },
      { name: 'Cork mat', price: 69, tag: 'gear' },
      { name: 'Studio tote', price: 18, tag: 'merch' },
    ],
  },
};

export { MUSCLE_CUES };

export const demoFor = (profile: string | null | undefined): DemoGym => (profile ? DEMO[profile] : undefined) ?? DEFAULT;
