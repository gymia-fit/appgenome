/**
 * What a brand's locale changes in the design: reading direction (and so the
 * order of everything in a row) and how numbers, prices and dates are written.
 */

/** Languages written right to left (their primary subtag). */
const RTL = new Set(['ar', 'arc', 'ckb', 'dv', 'fa', 'he', 'ks', 'ku', 'ps', 'sd', 'ug', 'ur', 'yi']);

/** Reading direction of a BCP 47 tag ("ar-EG" → rtl). Absent = ltr. */
export const directionOf = (locale: string | undefined): 'ltr' | 'rtl' =>
  locale && RTL.has(locale.split('-')[0]!.toLowerCase()) ? 'rtl' : 'ltr';

/** The library's own locale when a brand names none. */
export const DEFAULT_LOCALE = 'en';
