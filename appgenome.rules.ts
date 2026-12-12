import { defineRules } from './src/rules/config';

/**
 * The example apps' design rules: the top level, read by AppgenomeProvider
 * (`rules`), the dev overlay, and `npm run shots` / `design-check` / `design-lint`.
 * Start from the library's recommended set and change only what this app decides
 * differently, each with its reason. An accessibility rule loosened needs one.
 */
export default defineRules({
  extends: 'recommended',
  rules: {
    // One main action per screen is the house rule: lock it so no scope can silence it.
    'one-primary': { level: 'error', lock: true },
  },
});
