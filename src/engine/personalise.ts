import { derivePalette } from './color';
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
      tokens: { ...next.tokens, colors: derivePalette(spec.brand.primary, scheme, spec.brand.vector.warmth, { elevation: spec.tokens.elevation }) },
    };
  }
  if (choice.reduceMotion && next.tokens.motion !== 'still') next = { ...next, tokens: { ...next.tokens, motion: 'still' } };
  return next;
};
