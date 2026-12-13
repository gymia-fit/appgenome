/**
 * The landing page's broken theme: the hero's screen drawn with these values
 * instead of the generated ones. Every value breaks a design rule on purpose. Kept apart from the site's
 * .tsx files, which may pick no colour of their own (tests/site.test.ts).
 */
export const BROKEN = {
  bg: '#fffdf0',
  surface: '#fff6b8',
  surfaceAlt: '#ffe98a',
  /** Grey on cream: under 2:1, far from the 4.5:1 body text needs. */
  text: '#bdbdbd',
  muted: '#d4d4d4',
  border: '#ff2bd6',
  borderWidth: 2,
  /** Five accents, one per control. */
  accent: { progress: '#ff2bd6', chip: '#7cff3a', button: '#ff7a00', switch: '#18e0ff', badge: '#9b4dff' },
  onAccent: '#ffffff',
  /** Font sizes in px: two of them under the 12 px floor, five sizes on one small screen. */
  size: { label: 9, number: 23, headline: 10, body: 10, caption: 8, micro: 7, title: 11, display: 26, stat: 21 },
  /** Three typefaces on one screen. */
  serif: 'Georgia, serif',
  comic: 'Comic Sans MS, cursive',
  typewriter: 'Courier New, monospace',
  /** Touch targets in px, all under 44. */
  hit: { button: 22, chip: 18, row: 26, input: 24 },
  /** Spacing off any grid. */
  space: { hairline: 1, tight: 3, inline: 1, stack: 13, inset: 3, gutter: 22, section: 17, pageEnd: 9 },
  /** Four unrelated corners. */
  radius: { surface: 0, chip: 3, tile: 14, button: 22, badge: 0, switchTrack: 0 },
} as const;
