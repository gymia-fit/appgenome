import { definePage } from '../../../../../src/app-dir';

export default definePage({
  kind: 'flow',
  actions: [
    { id: 'place-order', rank: 'high' },
    { id: 'cancel-order', rank: 'low', tone: 'neutral' },
  ],
});
