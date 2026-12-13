import { brandPalette } from './brand-palette';
import type { AppSpec } from './spec';

/**
 * The member's own display choices on top of the brand's spec: light or dark
 * (both palettes come from the same brand colour, and the tests run every
 * design rule on both), and reduced motion (the system setting turns every
 * animation into a cut, the same as a still brand).
 */
export const personalise = (spec: AppSpec, choice: { appearance?: 'brand' | 'light' | 'dark'; reduceMotion?: boolean }): AppSpec => {
  let next = spec;
  const scheme = choice.appearance && choice.appearance !== 'brand' ? choice.appearance : spec.brand.scheme;
  if (scheme !== spec.brand.scheme) {
    next = {
      ...next,
      brand: { ...next.brand, scheme },
      tokens: { ...next.tokens, colors: brandPalette(spec, { scheme }) },
    };
  }
  if (choice.reduceMotion && next.tokens.motion !== 'still') next = { ...next, tokens: { ...next.tokens, motion: 'still' } };
  return next;
};
