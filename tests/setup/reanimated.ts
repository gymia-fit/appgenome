import { vi } from 'vitest';

/**
 * Reanimated's web path loads react-native-web's style compiler with a
 * CommonJS `require` (js-reanimated/webUtils.web). Under Vitest that require
 * reaches react-native-web's ESM build, which Node cannot load, so animated
 * styles never reached the DOM and the first one threw. Hand Reanimated the
 * same three functions through a normal import instead.
 */
vi.mock('react-native-reanimated/lib/module/ReanimatedModule/js-reanimated/webUtils.web.js', async () => {
  // @ts-expect-error react-native-web ships no types for its internals
  const dom = await import('react-native-web/dist/exports/StyleSheet/compiler/createReactDOMStyle');
  // @ts-expect-error react-native-web ships no types for its internals
  const pre = await import('react-native-web/dist/exports/StyleSheet/preprocess');
  return { createReactDOMStyle: dom.default, createTransformValue: pre.createTransformValue, createTextShadowValue: pre.createTextShadowValue };
});
