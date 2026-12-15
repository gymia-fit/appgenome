import type { Catalog } from '../../src/engine/catalog';
import { vec } from '../../src/engine/vector';

/** A coffee shop: three screens, two navigation models, two home layouts. */
export const coffee: Catalog = {
  homeIntent: 'menu',
  primaryActionIntent: 'order',
  intents: [
    { id: 'menu', label: 'Menu', kind: 'destination', priority: 10, required: true, vector: vec({}) },
    { id: 'loyalty', label: 'Stamps', kind: 'destination', priority: 6, vector: vec({ playfulness: 0.8, community: 0.6 }), aliases: ['stamps', 'loyalty'] },
    { id: 'about', label: 'About', kind: 'destination', priority: 4, required: true, vector: vec({ calm: 0.7 }) },
    { id: 'order', label: 'Order', kind: 'flow', priority: 0, vector: vec({}), reachableVia: ['menu'] },
  ],
  navs: [
    { id: 'tabs', label: 'Bottom tabs', vector: vec({ energy: 0.7, density: 0.7 }), minDestinations: 2, maxDestinations: 4, supportsPrimaryAction: true },
    { id: 'scroll', label: 'One long page', vector: vec({ calm: 0.9, minimalism: 0.9 }), minDestinations: 1, maxDestinations: 3, supportsPrimaryAction: false },
  ],
  screens: [
    {
      id: 'menu.grid',
      intent: 'menu',
      label: 'Photo grid',
      vector: vec({ energy: 0.7, density: 0.8, playfulness: 0.6 }),
      minBlocks: 1,
      blocks: [
        { id: 'specials', label: 'Specials', pinned: true, vector: vec({}), actions: [{ id: 'try-special', rank: 'high' }] },
        { id: 'photos', label: 'Photo grid', vector: vec({ density: 0.8 }) },
        { id: 'reorder', label: 'Order again', vector: vec({ energy: 0.7 }), actions: [{ id: 'order-again', rank: 'high' }] },
      ],
    },
    {
      id: 'menu.list',
      intent: 'menu',
      label: 'Quiet list',
      vector: vec({ calm: 0.9, minimalism: 0.9, density: 0.2 }),
      minBlocks: 1,
      blocks: [
        { id: 'list', label: 'Plain list', pinned: true, vector: vec({}) },
        { id: 'origin', label: 'Bean origin', vector: vec({ premium: 0.8 }) },
      ],
    },
    { id: 'loyalty.card', intent: 'loyalty', label: 'Stamp card', vector: vec({}), actions: [{ id: 'show-card', rank: 'high' }] },
    { id: 'about.page', intent: 'about', label: 'About page', vector: vec({}) },
    {
      id: 'order.sheet',
      intent: 'order',
      label: 'Order sheet',
      vector: vec({}),
      actions: [
        { id: 'place-order', rank: 'high' },
        { id: 'cancel-order', rank: 'low', tone: 'neutral' },
      ],
    },
  ],
  fonts: [
    { id: 'round', label: 'Rounded', vector: vec({ playfulness: 0.9, warmth: 0.8 }), display: { family: 'rounded', weight: '800', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' } },
    { id: 'serif', label: 'Serif', vector: vec({ calm: 0.8, premium: 0.8 }), display: { family: 'serif', weight: '600', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' } },
  ],
  tones: [
    { id: 'cheerful', label: 'Cheerful', vector: vec({ playfulness: 0.9, energy: 0.7 }) },
    { id: 'quiet', label: 'Quiet', vector: vec({ calm: 0.9 }) },
  ],
};
