/**
 * Real typefaces, all SIL Open Font License (Google Fonts), bundled with the
 * app rather than left to whatever the device has. Pure data: which weights
 * exist, a fallback stack, and measured width metrics so the design system
 * can size headlines that fit instead of wrapping.
 *
 * Metrics are average advance widths as a fraction of the font size, measured
 * in a browser (canvas measureText at 100 px, display weight) over seven real
 * headline strings (greetings, workout names, "1300 kcal left"): `caps` for
 * upper-case text, `mixed` for sentence case.
 */

export type Weight = 400 | 500 | 600 | 700 | 800 | 900;

export type FaceDef = {
  id: string;
  label: string;
  weights: readonly Weight[];
  /** CSS fallback stack after the bundled face (also what renders while it loads). */
  fallback: string;
  metrics: { caps: number; mixed: number };
};

export const FACES: Record<string, FaceDef> = {
  inter: { id: 'inter', label: 'Inter', weights: [400, 500, 600, 700, 800], fallback: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif', metrics: { caps: 0.633, mixed: 0.528 } },
  'barlow-condensed': { id: 'barlow-condensed', label: 'Barlow Condensed', weights: [600, 700, 800, 900], fallback: '"Arial Narrow", sans-serif', metrics: { caps: 0.438, mixed: 0.393 } },
  fraunces: { id: 'fraunces', label: 'Fraunces', weights: [400, 500, 600, 700], fallback: 'Georgia, serif', metrics: { caps: 0.652, mixed: 0.519 } },
  nunito: { id: 'nunito', label: 'Nunito', weights: [400, 600, 700, 800, 900], fallback: '"Trebuchet MS", sans-serif', metrics: { caps: 0.639, mixed: 0.519 } },
  'space-grotesk': { id: 'space-grotesk', label: 'Space Grotesk', weights: [400, 500, 600, 700], fallback: '"Segoe UI", sans-serif', metrics: { caps: 0.576, mixed: 0.518 } },
  sora: { id: 'sora', label: 'Sora', weights: [400, 600, 700, 800], fallback: '"Segoe UI", sans-serif', metrics: { caps: 0.661, mixed: 0.556 } },
  'dm-serif-display': { id: 'dm-serif-display', label: 'DM Serif Display', weights: [400], fallback: 'Georgia, serif', metrics: { caps: 0.557, mixed: 0.475 } },
  anton: { id: 'anton', label: 'Anton', weights: [400], fallback: 'Impact, sans-serif', metrics: { caps: 0.438, mixed: 0.427 } },
};

export const findFace = (id: string): FaceDef | undefined => FACES[id];

/** The closest weight a face actually has (CSS matching: nearest, heavier on ties). */
export const nearestWeight = (face: FaceDef, wanted: number): Weight =>
  face.weights.reduce((best, w) => (Math.abs(w - wanted) < Math.abs(best - wanted) || (Math.abs(w - wanted) === Math.abs(best - wanted) && w > best) ? w : best), face.weights[0]!);

/**
 * Largest size (≤ max) at which `chars` characters set in this face fit in
 * `lines` lines of `width` px, with `tracking` extra em per character.
 * Uses a 10% safety margin for word breaks.
 */
export const fitSize = (face: FaceDef | undefined, opts: { chars: number; width: number; lines: number; caps: boolean; tracking: number; max: number }): number => {
  if (!face) return opts.max;
  const perChar = (opts.caps ? face.metrics.caps : face.metrics.mixed) + opts.tracking;
  const size = (opts.width * opts.lines * 0.9) / (opts.chars * perChar);
  return Math.max(16, Math.min(opts.max, Math.floor(size)));
};

/** Design targets every headline must meet: a long greeting on the smallest phone. */
export const FIT = {
  /** Narrowest supported phone (320 pt) minus two 16 pt margins. */
  width: 288,
  /** "Welcome back, Alexandra": a long name in a typical greeting. */
  displayChars: 24,
  displayLines: 2,
  /** A card title or stat label like "1300 kcal left" in a half-width card. */
  titleChars: 16,
  titleWidth: 200,
  titleLines: 1,
} as const;
