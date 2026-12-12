/**
 * Colour arithmetic for the product drawings only: shades and tints of a
 * product's own colourway, so every drawing gets depth from one palette.
 */

const parse = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (rgb: readonly number[]): string =>
  `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

/** Towards black by `t` (0..1). */
export const shade = (hex: string, t: number): string => toHex(parse(hex).map((v) => v * (1 - t)));

/** Towards white by `t` (0..1). */
export const tint = (hex: string, t: number): string => toHex(parse(hex).map((v) => v + (255 - v) * t));

/** Relative luminance 0..1, to choose highlights that read on light and dark bodies. */
export const lightness = (hex: string): number => {
  const [r, g, b] = parse(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

/** A highlight or a crease line that shows on this body colour. */
export const edge = (hex: string): string => (lightness(hex) > 0.55 ? shade(hex, 0.18) : tint(hex, 0.22));
