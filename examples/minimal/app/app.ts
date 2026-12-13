import { defineApp } from '../../../src/app-dir';

export default defineApp({
  home: 'menu',
  primaryAction: 'order',
  navs: [
    { id: 'tabs', label: 'Bottom tabs', style: { energy: 0.7, density: 0.7 }, minDestinations: 2, maxDestinations: 4, supportsPrimaryAction: true },
    { id: 'scroll', label: 'One long page', style: { calm: 0.9, minimalism: 0.9 }, minDestinations: 1, maxDestinations: 3, supportsPrimaryAction: false },
  ],
  fonts: [
    { id: 'round', label: 'Rounded', style: { playfulness: 0.9, warmth: 0.8 }, display: { family: 'rounded', weight: '800', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' } },
    { id: 'serif', label: 'Serif', style: { calm: 0.8, premium: 0.8 }, display: { family: 'serif', weight: '600', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' } },
  ],
  tones: [
    { id: 'cheerful', label: 'Cheerful', style: { playfulness: 0.9, energy: 0.7 } },
    { id: 'quiet', label: 'Quiet', style: { calm: 0.9 } },
  ],
});
