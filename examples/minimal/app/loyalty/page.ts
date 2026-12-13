import { definePage } from '../../../../src/app-dir';

export default definePage({ label: 'Stamps', priority: 6, style: { playfulness: 0.8, community: 0.6 }, aliases: ['stamps', 'loyalty'], actions: [{ id: 'show-card', rank: 'high' }] });
