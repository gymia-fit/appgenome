import type { DomainModel } from '../../engine/model';

/**
 * The fitness domain as the engine reads it: what there is (workouts, sessions,
 * classes...) and what people do with it, how often and how much it matters.
 * The engine designs the sitemap from this (engine/model.ts sitemapOf); every
 * page it makes is one of the catalog's intents (defineDomain checks), so the
 * hand-drawn screens and the designed structure agree.
 *
 * Sections keep the domain's own words: workouts and programs live in "Train",
 * finished sessions in "Progress".
 */
export const fitnessModel: DomainModel = {
  objects: [
    { id: 'workout', label: 'Workout', plural: 'Train', collection: 'train', fields: [{ id: 'name', kind: 'text' }, { id: 'duration', kind: 'duration' }] },
    { id: 'program', label: 'Program', plural: 'Train', collection: 'train', fields: [{ id: 'name', kind: 'text' }] },
    { id: 'exercise', label: 'Exercise', belongsTo: 'workout', fields: [{ id: 'name', kind: 'text' }, { id: 'demo', kind: 'image' }] },
    { id: 'log', label: 'Session', plural: 'Progress', collection: 'progress', fields: [{ id: 'date', kind: 'date' }, { id: 'volume', kind: 'number' }] },
    { id: 'class', label: 'Class', plural: 'Classes', collection: 'classes', fields: [{ id: 'time', kind: 'time' }, { id: 'coach', kind: 'person' }, { id: 'place', kind: 'place' }] },
    { id: 'post', label: 'Post', plural: 'Community', collection: 'community', fields: [{ id: 'author', kind: 'person' }] },
    { id: 'product', label: 'Product', plural: 'Shop', collection: 'shop', fields: [{ id: 'price', kind: 'money' }, { id: 'photo', kind: 'image' }] },
    { id: 'meal', label: 'Meal', plural: 'Nutrition', collection: 'nutrition', fields: [{ id: 'kcal', kind: 'number' }] },
    { id: 'measurement', label: 'Measurement', plural: 'Body', collection: 'body', fields: [{ id: 'weight', kind: 'number' }, { id: 'date', kind: 'date' }] },
    { id: 'message', label: 'Message', plural: 'Coach', collection: 'coach', fields: [{ id: 'from', kind: 'person' }] },
    { id: 'member', label: 'Member' },
  ],
  tasks: [
    { id: 'browse-workouts', label: 'Pick a workout', object: 'workout', verb: 'browse', frequency: 'daily', importance: 'critical' },
    { id: 'see-workout', label: 'See a workout before starting', object: 'workout', verb: 'view', frequency: 'daily', importance: 'core' },
    { id: 'session', label: 'Train: log sets as you go', object: 'workout', verb: 'run', frequency: 'daily', importance: 'critical' },
    { id: 'see-exercise', label: 'Check how an exercise is done', object: 'exercise', verb: 'view', frequency: 'weekly', importance: 'secondary' },
    { id: 'programs', label: 'Choose a program', object: 'program', verb: 'browse', frequency: 'monthly', importance: 'core' },
    { id: 'see-program', label: 'Follow a program', object: 'program', verb: 'view', frequency: 'weekly', importance: 'core' },
    { id: 'progress', label: 'See your progress', object: 'log', verb: 'browse', frequency: 'weekly', importance: 'core' },
    { id: 'see-log', label: 'Look back at a session', object: 'log', verb: 'view', frequency: 'weekly', importance: 'secondary' },
    { id: 'classes', label: 'Find a class', object: 'class', verb: 'browse', frequency: 'weekly', importance: 'core' },
    { id: 'see-class', label: 'See a class and book it', object: 'class', verb: 'view', frequency: 'weekly', importance: 'core' },
    { id: 'community', label: 'Cheer on friends', object: 'post', verb: 'browse', frequency: 'weekly', importance: 'secondary' },
    { id: 'shop', label: 'Buy gear', object: 'product', verb: 'browse', frequency: 'monthly', importance: 'occasional' },
    { id: 'nutrition', label: 'Log what you eat', object: 'meal', verb: 'browse', frequency: 'daily', importance: 'core' },
    { id: 'body', label: 'Track weight and measurements', object: 'measurement', verb: 'browse', frequency: 'weekly', importance: 'secondary' },
    { id: 'coach', label: 'Talk to your coach', object: 'message', verb: 'browse', frequency: 'weekly', importance: 'core' },
    { id: 'welcome', label: 'Set your goal and reminders', object: 'member', verb: 'manage', frequency: 'rare', importance: 'core' },
    { id: 'legal', label: 'Privacy & terms', object: 'member', verb: 'manage', frequency: 'rare', importance: 'occasional', required: true },
  ],
  account: { id: 'profile', label: 'Profile' },
};
