/**
 * The hand-made screen on the landing page, before App Genome touches it:
 * every value here breaks a design rule on purpose. Kept apart from the site's
 * .tsx files, which may pick no colour of their own (tests/site.test.ts).
 */
export const BROKEN = {
  bg: '#fffdf0',
  surface: '#fff6b8',
  /** Grey on cream: under 2:1, far from the 4.5:1 body text needs. */
  text: '#bdbdbd',
  muted: '#d4d4d4',
  border: '#ff2bd6',
  borderWidth: 2,
  /** Five accents, one per control. */
  accent: { progress: '#ff2bd6', chip: '#7cff3a', button: '#ff7a00', switch: '#18e0ff', badge: '#9b4dff' },
  onAccent: '#ffffff',
  /** Font sizes in px: two of them under the 12 px floor, five sizes on one small screen. */
  size: { label: 9, number: 23, headline: 10, caption: 8, button: 11 },
  /** Three typefaces on one screen. */
  family: { label: 'Comic Sans MS, cursive', number: 'Georgia, serif', headline: 'Courier New, monospace', caption: 'Courier New, monospace', button: 'Comic Sans MS, cursive' },
  weight: { label: '300', number: '900', headline: '500', caption: '200', button: '800' },
  /** Touch targets in px, all under 44. */
  hit: { button: 22, chip: 18, row: 26, switchH: 12, switchW: 22 },
  /** Spacing off any grid. */
  space: { card: 3, cardAlt: 17, gap: 1, row: 9, page: 22, between: 13 },
  /** Four unrelated corners. */
  radius: { card: 0, chip: 3, list: 14, button: 22 },
} as const;
