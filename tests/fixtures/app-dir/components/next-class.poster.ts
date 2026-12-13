import { defineVariant } from '../../../../src/app-dir';

export default defineVariant({
  author: 'ai',
  reviewed: false,
  describe: 'A large poster card with the class name as a headline.',
  style: { premium: 0.95, density: 0.1 },
  prompt: 'A premium, airy version for boutique studios',
  model: 'claude',
});
