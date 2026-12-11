/**
 * Style vectors: the "every component is a number" layer.
 *
 * Brands, navigation archetypes, screen archetypes, blocks and font pairings
 * all carry a vector over the same named dimensions (each 0..1). Generation is
 * nearest-neighbour matching between the brand vector and the catalog, so
 * "make it bolder" is a nudge on the brand vector followed by a re-match.
 */

export const STYLE_DIMS = [
  'energy',
  'calm',
  'warmth',
  'minimalism',
  'density',
  'community',
  'premium',
  'playfulness',
] as const;

export type StyleDim = (typeof STYLE_DIMS)[number];
export type StyleVector = Record<StyleDim, number>;

export const NEUTRAL_VECTOR: StyleVector = Object.freeze(
  Object.fromEntries(STYLE_DIMS.map((dim) => [dim, 0.5])) as StyleVector,
);

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Builds a vector from a partial one; missing dimensions stay neutral. */
export const vec = (partial: Partial<StyleVector>): StyleVector => {
  const out = { ...NEUTRAL_VECTOR };
  for (const dim of STYLE_DIMS) {
    const value = partial[dim];
    if (value !== undefined) out[dim] = clamp01(value);
  }
  return out;
};

/** Centred dot product: dimensions at 0.5 carry no opinion either way. */
export const affinity = (a: StyleVector, b: StyleVector): number =>
  STYLE_DIMS.reduce((sum, dim) => sum + (a[dim] - 0.5) * (b[dim] - 0.5), 0);

export const distance = (a: StyleVector, b: StyleVector): number =>
  Math.sqrt(STYLE_DIMS.reduce((sum, dim) => sum + (a[dim] - b[dim]) ** 2, 0));

/** 1 = identical, 0 = as far apart as two vectors can be. */
export const similarity = (a: StyleVector, b: StyleVector): number =>
  1 - distance(a, b) / Math.sqrt(STYLE_DIMS.length);

export const nudge = (v: StyleVector, dim: StyleDim, delta: number): StyleVector => ({
  ...v,
  [dim]: clamp01(v[dim] + delta),
});

export const mix = (a: StyleVector, b: StyleVector, t: number): StyleVector =>
  Object.fromEntries(STYLE_DIMS.map((dim) => [dim, a[dim] + (b[dim] - a[dim]) * t])) as StyleVector;

/** Deterministic PRNG (mulberry32) so a brand seed always yields the same app. */
export const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Stable 32-bit FNV-1a hash, used for seeds and layout fingerprints. */
export const hashString = (input: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};
