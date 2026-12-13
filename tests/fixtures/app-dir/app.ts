import { defineApp } from '../../../src/app-dir';

export default defineApp({
  home: 'home',
  navs: [{ id: 'tabs', label: 'Tabs', minDestinations: 1, maxDestinations: 5, supportsPrimaryAction: false }],
  fonts: [{ id: 'sans', label: 'Sans', display: { family: 'sans', weight: '600', uppercase: false, letterSpacing: 0 }, body: { family: 'sans' } }],
  tones: [{ id: 'plain', label: 'Plain' }],
});
