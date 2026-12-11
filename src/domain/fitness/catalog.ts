import type { Catalog } from '../../engine/catalog';
import { vec } from '../../engine/vector';

/**
 * What the fitness runtime can render, described for the engine.
 * Vectors are the archetypes' "numbers": the generator matches them against
 * the brand vector. Adding an archetype here + a renderer in
 * src/archetypes/registry.tsx makes it available to every future app.
 */
export const fitnessCatalog: Catalog = {
  homeIntent: 'home',
  primaryActionIntent: 'session',
  intents: [
    { id: 'home', label: 'Home', kind: 'destination', priority: 10, required: true, vector: vec({}), aliases: ['home', 'today', 'dashboard'] },
    { id: 'train', label: 'Train', kind: 'destination', priority: 9, vector: vec({ energy: 0.7, density: 0.6 }), aliases: ['train', 'workouts', 'library', 'practice'] },
    { id: 'progress', label: 'Progress', kind: 'destination', priority: 7, vector: vec({ density: 0.8, premium: 0.6, energy: 0.6 }), aliases: ['progress', 'stats', 'journal', 'history'] },
    { id: 'community', label: 'Community', kind: 'destination', priority: 6, requiresFeature: 'community', vector: vec({ community: 0.95, warmth: 0.6 }), aliases: ['community', 'social', 'feed', 'circle', 'leaderboard'] },
    { id: 'shop', label: 'Shop', kind: 'destination', priority: 3, requiresFeature: 'shop', vector: vec({ premium: 0.7, density: 0.6 }), aliases: ['shop', 'store', 'merch'] },
    { id: 'profile', label: 'Profile', kind: 'destination', priority: 4, required: true, reachableVia: ['home'], vector: vec({ minimalism: 0.6 }), aliases: ['profile', 'me', 'account', 'settings'] },
    { id: 'session', label: 'Workout session', kind: 'flow', reachableVia: ['home', 'train'], priority: 0, vector: vec({}), aliases: ['session', 'player', 'workout screen'] },
    { id: 'legal', label: 'Privacy & terms', kind: 'detail', required: true, reachableVia: ['profile'], priority: 0, vector: vec({}) },
  ],
  navs: [
    {
      id: 'tabs.bottom',
      label: 'Bottom tabs with centre action',
      vector: vec({ energy: 0.75, density: 0.75, minimalism: 0.35, calm: 0.25, premium: 0.6 }),
      minDestinations: 3,
      maxDestinations: 5,
      supportsPrimaryAction: true,
      aliases: ['tabs', 'tab bar', 'bottom tabs', 'bottom bar'],
    },
    {
      id: 'hub.home',
      label: 'Home hub with pages',
      vector: vec({ calm: 0.9, minimalism: 0.85, warmth: 0.7, density: 0.15, energy: 0.2 }),
      minDestinations: 2,
      maxDestinations: 6,
      supportsPrimaryAction: false,
      aliases: ['hub', 'menu', 'no tabs', 'cards'],
    },
    {
      id: 'rail.top',
      label: 'Top chip rail',
      vector: vec({ community: 0.85, playfulness: 0.8, energy: 0.6, minimalism: 0.4 }),
      minDestinations: 3,
      maxDestinations: 6,
      supportsPrimaryAction: false,
      aliases: ['rail', 'top tabs', 'chips', 'top bar'],
    },
  ],
  screens: [
    {
      id: 'home.dashboard',
      intent: 'home',
      label: 'Dashboard',
      vector: vec({ energy: 0.8, density: 0.85, premium: 0.6, calm: 0.2, minimalism: 0.3 }),
      minBlocks: 3,
      aliases: ['dashboard', 'stats home'],
      blocks: [
        { id: 'start-cta', label: 'Start today', pinned: true, vector: vec({}) },
        { id: 'streak', label: 'Streak counter', vector: vec({ energy: 0.9, playfulness: 0.6 }), aliases: ['streak'] },
        { id: 'week-bars', label: 'Week bars', vector: vec({ density: 0.85, premium: 0.6 }), aliases: ['week', 'bars', 'chart'] },
        { id: 'stats-row', label: 'Stats row', vector: vec({ density: 0.9, energy: 0.6 }), aliases: ['stats', 'numbers'] },
        { id: 'next-class', label: 'Next class', vector: vec({ community: 0.6, density: 0.6 }), aliases: ['class', 'classes', 'schedule'] },
        { id: 'top-post', label: 'Top post', requiresFeature: 'community', vector: vec({ community: 0.9, energy: 0.6 }), aliases: ['post', 'highlight', 'community'] },
        { id: 'programs-strip', label: 'Programs strip', vector: vec({ density: 0.7, premium: 0.7 }), aliases: ['programs'] },
      ],
    },
    {
      id: 'home.sanctuary',
      intent: 'home',
      label: 'Sanctuary',
      vector: vec({ calm: 0.9, minimalism: 0.85, warmth: 0.75, density: 0.15, energy: 0.2 }),
      minBlocks: 2,
      aliases: ['sanctuary', 'calm home', 'story'],
      blocks: [
        { id: 'greeting-hero', label: 'Greeting with photo', pinned: true, vector: vec({}) },
        { id: 'practice-card', label: "Today's practice", pinned: true, vector: vec({ calm: 0.8, warmth: 0.6 }), aliases: ['practice', 'today'] },
        { id: 'week-dots', label: 'Week dots', vector: vec({ minimalism: 0.8, calm: 0.6 }), aliases: ['week', 'dots'] },
        { id: 'classes-list', label: 'Upcoming classes', vector: vec({ community: 0.7, warmth: 0.7 }), aliases: ['class', 'classes', 'schedule'] },
        { id: 'intention', label: 'Daily intention', vector: vec({ calm: 0.95, warmth: 0.8, minimalism: 0.7 }), aliases: ['intention', 'quote'] },
        { id: 'circle-note', label: 'From the circle', requiresFeature: 'community', vector: vec({ community: 0.85, warmth: 0.8 }), aliases: ['post', 'highlight', 'community', 'circle'] },
      ],
    },
    { id: 'train.list', intent: 'train', label: 'Filterable list', vector: vec({ density: 0.85, energy: 0.65, minimalism: 0.4 }), aliases: ['list'] },
    { id: 'train.collections', intent: 'train', label: 'Collections', vector: vec({ calm: 0.7, minimalism: 0.7, warmth: 0.65, density: 0.3 }), aliases: ['collections', 'cards'] },
    { id: 'session.hud', intent: 'session', label: 'Strength HUD', vector: vec({ energy: 0.85, density: 0.8, calm: 0.2 }), aliases: ['hud'] },
    { id: 'session.flow', intent: 'session', label: 'Guided flow', vector: vec({ calm: 0.9, minimalism: 0.8, density: 0.2 }), aliases: ['flow', 'guided'] },
    { id: 'progress.charts', intent: 'progress', label: 'Charts', vector: vec({ density: 0.85, premium: 0.6, energy: 0.6 }), aliases: ['charts'] },
    { id: 'progress.journal', intent: 'progress', label: 'Journal', vector: vec({ warmth: 0.75, calm: 0.8, minimalism: 0.6, density: 0.3 }), aliases: ['journal', 'timeline'] },
    { id: 'community.leaderboard', intent: 'community', label: 'Leaderboard', vector: vec({ energy: 0.85, community: 0.7, density: 0.7 }), aliases: ['leaderboard', 'ranking'] },
    { id: 'community.circle', intent: 'community', label: 'Circle', vector: vec({ warmth: 0.85, community: 0.9, calm: 0.7 }), aliases: ['circle', 'feed'] },
    { id: 'shop.grid', intent: 'shop', label: 'Product grid', vector: vec({}) },
    { id: 'profile.settings', intent: 'profile', label: 'Profile & settings', vector: vec({}) },
    { id: 'legal.basic', intent: 'legal', label: 'Legal', vector: vec({}) },
  ],
  fonts: [
    { id: 'forge', label: 'Condensed heavy', vector: vec({ energy: 0.9, premium: 0.6, density: 0.7, calm: 0.15 }), display: { family: 'condensed', weight: '900', uppercase: true, letterSpacing: 0.5 }, body: { family: 'sans' }, aliases: ['bold', 'heavy', 'condensed', 'strong'] },
    { id: 'editorial', label: 'Editorial serif', vector: vec({ calm: 0.85, warmth: 0.7, minimalism: 0.75, premium: 0.55, energy: 0.2 }), display: { family: 'serif', weight: '500', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' }, aliases: ['serif', 'elegant', 'editorial'] },
    { id: 'rounded', label: 'Rounded friendly', vector: vec({ playfulness: 0.9, community: 0.7, warmth: 0.6 }), display: { family: 'rounded', weight: '800', uppercase: false, letterSpacing: 0 }, body: { family: 'rounded' }, aliases: ['rounded', 'friendly', 'playful'] },
    { id: 'technical', label: 'Technical mono', vector: vec({ density: 0.85, minimalism: 0.7, premium: 0.5, warmth: 0.15 }), display: { family: 'mono', weight: '700', uppercase: true, letterSpacing: 1 }, body: { family: 'sans' }, aliases: ['mono', 'technical', 'code'] },
  ],
  tones: [
    { id: 'hype', label: 'Hype', vector: vec({ energy: 0.95, playfulness: 0.6, calm: 0.1 }) },
    { id: 'calm', label: 'Calm', vector: vec({ calm: 0.95, warmth: 0.75, energy: 0.15 }) },
    { id: 'coach', label: 'Coach', vector: vec({ density: 0.7, premium: 0.65, minimalism: 0.6 }) },
    { id: 'friendly', label: 'Friendly', vector: vec({ community: 0.9, playfulness: 0.8, warmth: 0.7 }) },
  ],
};
