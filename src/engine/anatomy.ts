import type { DesignSystem } from './design-rules';

/**
 * What makes one component look good, the way a hand looks good: the right
 * parts (five fingers, a nail on each), each part in proportion to the one it
 * sits on (a nail neither too big nor too small for its finger), and definition
 * (a trained arm reads clearly, a slack one does not). Whole-system rules (grid,
 * contrast, type scale) live in design-rules.ts; these are per component.
 *
 *  - anatomy: the parts a component has, with how many of each (a button has
 *    one label and at most one icon; a list row one title, at most one
 *    supporting line and one trailing part). Renderers' props keep the counts;
 *    screen QA checks them on the rendered page.
 *  - proportion: a ratio between two parts, with a range from the design
 *    systems that publish it (Material 3, Apple HIG). Out of range is an error.
 *  - beauty: how close each ratio sits to the centre of its range, 0..1. Two
 *    passing components can still differ in how well proportioned they are.
 */

export type Part = { id: string; min: number; max: number };
export type Proportion = {
  id: string;
  component: string;
  title: string;
  measure: (s: DesignSystem) => number;
  range: readonly [number, number];
  source: string;
};

const M3 = 'https://m3.material.io/components';
const HIG = 'https://developer.apple.com/design/human-interface-guidelines';

/** The fingers: parts per component (counts the renderers' props allow, checked by screen QA). */
export const ANATOMY: Readonly<Record<string, readonly Part[]>> = {
  button: [{ id: 'label', min: 1, max: 1 }, { id: 'icon', min: 0, max: 1 }],
  chip: [{ id: 'label', min: 1, max: 1 }],
  'icon-tile': [{ id: 'icon', min: 1, max: 1 }],
  avatar: [{ id: 'initials-or-icon', min: 1, max: 1 }],
  badge: [{ id: 'count-or-dot', min: 1, max: 1 }],
  checkbox: [{ id: 'box', min: 1, max: 1 }, { id: 'label', min: 1, max: 1 }],
  switch: [{ id: 'track', min: 1, max: 1 }, { id: 'thumb', min: 1, max: 1 }, { id: 'label', min: 1, max: 1 }],
  'list-row': [{ id: 'leading', min: 0, max: 1 }, { id: 'title', min: 1, max: 1 }, { id: 'supporting', min: 0, max: 1 }, { id: 'trailing', min: 0, max: 1 }],
  card: [{ id: 'content', min: 1, max: 6 }, { id: 'primary-action', min: 0, max: 1 }],
  'stat-tile': [{ id: 'label', min: 1, max: 1 }, { id: 'value', min: 1, max: 1 }, { id: 'trend', min: 0, max: 1 }],
  'tab-bar': [{ id: 'tab', min: 3, max: 5 }],
};

/** The nails: one part measured against the part it sits on. */
export const PROPORTIONS: readonly Proportion[] = [
  {
    id: 'button-height-to-label',
    component: 'button',
    title: 'A button is about three times its label size tall',
    measure: (s) => s.size.button / s.type.body.size,
    range: [2.5, 3.5],
    source: `${M3}/buttons/specs (40 dp for a 14 sp label); ${HIG}/buttons`,
  },
  {
    id: 'button-side-padding',
    component: 'button',
    title: 'A button is wider around its label than it is tall',
    measure: (s) => s.ui.space.gutter / ((s.size.button - s.type.body.lineHeight) / 2),
    range: [1.25, 3],
    source: `${M3}/buttons/specs (24 dp sides, 10 dp top and bottom)`,
  },
  {
    id: 'chip-height-to-label',
    component: 'chip',
    title: 'A chip is a little over twice its label size tall',
    measure: (s) => s.size.chip / s.type.label.size,
    range: [2.1, 3],
    source: `${M3}/chips/specs (32 dp for a 14 sp label)`,
  },
  {
    id: 'tile-icon-share',
    component: 'icon-tile',
    title: 'An icon fills about half of its tile',
    measure: (s) => s.ui.icon.md / s.ui.leading,
    range: [0.4, 0.6],
    source: `${HIG}/app-icons (glyph inside the grid); ${M3}/lists/specs (24 dp icon in a 40 dp container)`,
  },
  {
    id: 'hero-tile-icon-share',
    component: 'icon-tile',
    title: 'A large tile keeps the same icon share as a small one',
    measure: (s) => s.ui.icon.hero / s.ui.avatar.lg,
    range: [0.4, 0.6],
    source: `${M3}/lists/specs`,
  },
  {
    id: 'avatar-initials',
    component: 'avatar',
    title: 'Initials take about two fifths of the avatar',
    measure: (s) => s.type.body.size / s.ui.avatar.md,
    range: [0.3, 0.5],
    source: `${M3}/lists/specs (40 dp avatar, 16 sp initial)`,
  },
  {
    id: 'large-avatar-initials',
    component: 'avatar',
    title: 'A large avatar keeps the same initials share',
    measure: (s) => s.ui.type.initials.size / s.ui.avatar.lg,
    range: [0.3, 0.5],
    source: `${M3}/lists/specs`,
  },
  {
    id: 'badge-label',
    component: 'badge',
    title: 'A badge hugs its count',
    measure: (s) => s.ui.type.micro.size / s.ui.icon.md,
    range: [0.5, 0.75],
    source: `${M3}/badges/specs (16 dp large badge, 11 sp label)`,
  },
  {
    id: 'dot-to-label',
    component: 'badge',
    title: 'A dot is about half the height of small text',
    measure: (s) => s.ui.dot / s.type.label.size,
    range: [0.4, 0.75],
    source: `${M3}/badges/specs (6 dp small badge)`,
  },
  {
    id: 'checkbox-to-text',
    component: 'checkbox',
    title: 'A checkbox is a bit larger than the text it labels',
    measure: (s) => s.ui.icon.md / s.type.body.size,
    range: [1.1, 1.5],
    source: `${M3}/checkbox/specs (18 dp box for 14 sp text)`,
  },
  {
    id: 'row-leading-share',
    component: 'list-row',
    title: 'The leading visual fills a little over half the row height',
    measure: (s) => s.ui.leading / s.size.row2,
    range: [0.5, 0.75],
    source: `${M3}/lists/specs (40 dp avatar in a 72 dp two-line item)`,
  },
  {
    id: 'tab-icon-share',
    component: 'tab-bar',
    title: 'Tab icons sit between a third and a half of the bar height',
    measure: (s) => s.ui.icon.lg / s.size.tabBar,
    range: [0.3, 0.55],
    source: `${M3}/navigation-bar/specs (24 dp icon, 80 dp bar); ${HIG}/tab-bars`,
  },
  {
    id: 'brandmark-share',
    component: 'top-bar',
    title: 'The logo fills about half the top bar',
    measure: (s) => s.ui.brandmark / s.ui.topBar,
    range: [0.45, 0.65],
    source: `${HIG}/navigation-bars`,
  },
  {
    id: 'card-corner-to-padding',
    component: 'card',
    title: 'A card corner is never much larger than its padding',
    measure: (s) => s.radius.lg / s.inset,
    range: [0, 1.5],
    source: 'https://www.refactoringui.com/ (radius follows padding); concentric corners',
  },
  {
    id: 'stat-dominance',
    component: 'stat-tile',
    title: 'The number dominates its label',
    measure: (s) => s.ui.type.stat.size / s.type.label.size,
    range: [1.8, 3],
    source: 'https://www.refactoringui.com/ (emphasise by de-emphasising)',
  },
  {
    id: 'ring-stroke',
    component: 'progress',
    title: 'A ring stroke is a slim share of its diameter',
    measure: (s) => s.ui.ring.stroke / s.ui.ring.md,
    range: [0.05, 0.12],
    source: `${M3}/progress-indicators/specs`,
  },
  {
    id: 'fab-to-button',
    component: 'tab-bar',
    title: 'The centre action is a little larger than a button, not a ball',
    measure: (s) => s.ui.fab / s.size.button,
    range: [1, 1.3],
    source: `${M3}/floating-action-button/specs (56 dp beside 40 dp buttons)`,
  },
];

export type ProportionResult = { id: string; component: string; value: number; ok: boolean; beauty: number };

/** 1 at the centre of the range, falling to 0.5 at its edges, 0 outside. */
const beautyOf = (value: number, [min, max]: readonly [number, number]): number => {
  if (value < min || value > max) return 0;
  const centre = (min + max) / 2;
  return 1 - (Math.abs(value - centre) / ((max - min) / 2)) * 0.5;
};

export const measureProportions = (s: DesignSystem): ProportionResult[] =>
  PROPORTIONS.map((p) => {
    const value = p.measure(s);
    const ok = value >= p.range[0] && value <= p.range[1];
    return { id: p.id, component: p.component, value, ok, beauty: beautyOf(value, p.range) };
  });

/** Per component: the mean beauty of its proportions (0 if any is out of range). */
export const componentBeauty = (s: DesignSystem): Record<string, number> => {
  const by: Record<string, number[]> = {};
  for (const r of measureProportions(s)) (by[r.component] ??= []).push(r.beauty);
  return Object.fromEntries(Object.entries(by).map(([c, xs]) => [c, xs.includes(0) ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length]));
};
