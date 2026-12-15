import { profileFor } from './platform-profile';
import type { DesignIntent } from './design-rules';

/**
 * Motion, derived like every other token. Nothing here is a fixed number per
 * component: an animation's duration comes from how far its part travels
 * (Material 3: duration grows with distance and size), the distance comes from
 * the spacing and size tokens, and the brand's motion intent sets the tempo.
 * So a denser brand (smaller gaps) gets quicker entrances, a larger spacing
 * scale slower ones, a rounder shape a little spring, a still brand (or a
 * member with reduce motion on) no movement at all, and every component that
 * shares a role moves the same way.
 *
 * Roles are what a movement is for; every component declares the roles it uses
 * (COMPONENT_MOTION), so every entity in the genome has its animation.
 */

export type MotionRole =
  | 'press' // touch feedback
  | 'toggle' // a switch, a check
  | 'select' // a tab, segment or chip becoming the chosen one
  | 'enter' // content arriving on a screen
  | 'exit' // content leaving
  | 'expand' // accordion, details opening in place
  | 'fill' // progress, rings, bars reaching their value
  | 'overlayIn' // sheet, dialog, snackbar arriving
  | 'overlayOut'
  | 'push' // a screen pushed on top
  | 'fade' // switching between top-level screens
  | 'pulse'; // skeleton loading, half a cycle

/** Material 3 easing: standard for small changes, decelerate for things arriving, accelerate for leaving. */
export type Curve = 'standard' | 'decelerate' | 'accelerate' | 'linear';
export const CURVES: Readonly<Record<Curve, readonly [number, number, number, number]>> = {
  standard: [0.2, 0, 0, 1],
  decelerate: [0.05, 0.7, 0.1, 1],
  accelerate: [0.3, 0, 0.8, 0.15],
  linear: [0, 0, 1, 1],
};

export type Motion = { duration: number; curve: Curve; distance: number };

export type MotionSystem = {
  roles: Readonly<Record<MotionRole, Motion>>;
  /** Delay between items entering one after another. */
  stagger: number;
  /** Press: how much a pressed control shrinks (sharper shapes move less). */
  pressScale: number;
  /** Spring for press and selection; bounciness only on round brands. */
  spring: { speed: number; bounciness: number };
  /** A small travel for selection and press styles (lift, sink): a quarter of the gutter. */
  nudge: number;
  /** How faint a pressed or not-yet-chosen part gets in the dim and fade styles. */
  pressDim: number;
};

/** Sizes the motion reads from the design system: the parts that move. */
export type MotionGeometry = {
  stack: number;
  gutter: number;
  button: number;
  row2: number;
  tabIndicator: number;
  switchTravel: number;
  trackWidth: number;
  sheetTravel: number;
};

const TEMPO: Readonly<Record<DesignIntent['motion'], number>> = { snappy: 0.8, gentle: 1.25, still: 0 };
/** Duration grows with the square root of travel: twice as far is not twice as long. */
const PER_SQRT_PX = 14;
const STEP_MS = 10;
/** The shortest screen push (rule transition-by-depth: 200 to 400 ms). */
const PUSH_MIN_MS = 200;
/** A stagger never makes the last of eight items wait longer than this. */
export const STAGGER_BUDGET = 360;
export const STAGGER_ITEMS = 8;
/** Leaving is quicker than arriving (attention has moved on). */
const EXIT_SHARE = 0.7;
/** A fade between sections is shorter than a push into depth. */
const FADE_SHARE = 0.6;
/** Pressed and dimmed: still readable (iOS system buttons fade about this much). */
const PRESS_DIM = 0.7;
const NUDGE_SHARE = 0.25;

/** Base time per role before travel: small feedback starts low, things that cover the screen start higher. */
const BASE: Readonly<Record<Exclude<MotionRole, 'exit' | 'overlayOut' | 'fade'>, number>> = {
  press: 40,
  toggle: 80,
  select: 80,
  enter: 120,
  expand: 120,
  fill: 200,
  overlayIn: 100,
  push: 180,
  pulse: 500,
};

export const motionSystem = (intent: DesignIntent, g: MotionGeometry): MotionSystem => {
  // The brand's tempo, run at the platform's pace (iOS springs a little longer, the web shorter).
  const tempo = TEMPO[intent.motion] * profileFor(intent.platform).tempo;
  const ms = (base: number, distance: number) => Math.round((tempo * (base + PER_SQRT_PX * Math.sqrt(distance))) / STEP_MS) * STEP_MS;
  const pressScale = profileFor(intent.platform).pressScale ?? (intent.shape === 'sharp' ? 0.98 : intent.shape === 'round' ? 0.96 : 0.97);
  const travel: Readonly<Record<keyof typeof BASE, number>> = {
    press: g.button * (1 - pressScale),
    toggle: g.switchTravel,
    select: g.tabIndicator,
    enter: g.stack,
    expand: g.row2,
    fill: g.trackWidth,
    overlayIn: g.sheetTravel,
    push: g.gutter * 2,
    pulse: 0,
  };
  const role = (r: keyof typeof BASE, curve: Curve): Motion => ({ duration: ms(BASE[r], travel[r]), curve, distance: travel[r] });
  const enter = role('enter', 'decelerate');
  const overlayIn = role('overlayIn', 'decelerate');
  // A screen push never drops under the floor of rule transition-by-depth, whatever tempo the brand and platform give it.
  const pushed = role('push', 'standard');
  const push = tempo === 0 ? pushed : { ...pushed, duration: Math.max(PUSH_MIN_MS, pushed.duration) };
  const stagger = Math.min(
    Math.round((tempo * (intent.density === 'compact' ? 20 : intent.density === 'airy' ? 40 : 30)) / STEP_MS) * STEP_MS,
    Math.floor(STAGGER_BUDGET / STAGGER_ITEMS),
  );
  return {
    roles: {
      press: role('press', 'standard'),
      toggle: role('toggle', 'standard'),
      select: role('select', 'standard'),
      enter,
      exit: { ...enter, duration: Math.round((enter.duration * EXIT_SHARE) / STEP_MS) * STEP_MS, curve: 'accelerate' },
      expand: role('expand', 'standard'),
      fill: role('fill', 'decelerate'),
      overlayIn,
      overlayOut: { ...overlayIn, duration: Math.round((overlayIn.duration * EXIT_SHARE) / STEP_MS) * STEP_MS, curve: 'accelerate' },
      push,
      fade: { duration: Math.round((push.duration * FADE_SHARE) / STEP_MS) * STEP_MS, curve: 'standard', distance: 0 },
      pulse: role('pulse', 'linear'),
    },
    stagger,
    pressScale,
    nudge: Math.max(1, Math.round(g.gutter * NUDGE_SHARE)),
    pressDim: intent.motion === 'still' ? 1 : PRESS_DIM,
    spring:
      intent.motion === 'still'
        ? { speed: 0, bounciness: 0 }
        : { speed: intent.motion === 'snappy' ? 40 : 20, bounciness: intent.shape === 'round' ? (intent.motion === 'snappy' ? 6 : 3) : intent.shape === 'soft' ? 2 : 0 },
  };
};

/** Which roles each genome component moves with: every entity has its animation. */
export const COMPONENT_MOTION: Readonly<Record<string, readonly MotionRole[]>> = {
  surface: ['enter'],
  button: ['press'],
  'icon-tile': ['press'],
  chip: ['press', 'select'],
  text: ['enter'],
  switch: ['toggle'],
  checkbox: ['toggle'],
  radio: ['toggle'],
  slider: ['press'],
  progress: ['fill'],
  spinner: ['pulse'],
  'text-field': ['select'],
  badge: ['enter'],
  avatar: ['enter'],
  divider: ['enter'],
  scrollbar: ['fade'],
  'step-indicator': ['select', 'fill'],
  card: ['press', 'enter'],
  'list-row': ['press', 'enter'],
  'date-tile': ['press'],
  'section-header': ['enter'],
  segmented: ['select'],
  search: ['select'],
  tabs: ['select'],
  banner: ['enter', 'exit'],
  snackbar: ['overlayIn', 'overlayOut'],
  'toggle': ['select'],
  'button-group': ['press'],
  'fab-menu': ['press'],
  'menu': ['overlayIn'],
  'chat': ['enter'],
  'carousel': ['select'],
  'command': ['overlayIn', 'overlayOut'],
  'nav-rail': ['select'],
  'swipe-row': ['press'],
  skeleton: ['pulse'],
  tooltip: ['fade'],
  breadcrumb: ['press'],
  refresh: ['pulse'],
  pagination: ['select'],
  'time-picker': ['select'],
  combobox: ['press'],
  table: ['enter'],
  chart: ['fill'],
  accordion: ['expand'],
  'stat-tile': ['enter', 'fill'],
  'week-strip': ['select'],
  timeline: ['enter'],
  'empty-state': ['enter'],
  'photo-hero': ['press', 'enter'],
  'tab-bar': ['select', 'fade'],
  'side-nav': ['press', 'select'],
  'page-index': ['press', 'select', 'overlayIn', 'overlayOut'],
  'top-bar': ['push'],
  shelf: ['press', 'enter'],
  sheet: ['overlayIn', 'overlayOut'],
  dialog: ['overlayIn', 'overlayOut'],
  fab: ['press', 'enter'],
  link: ['press'],
  rating: ['select'],
  'number-ticker': ['fill', 'fade'],
  'number-stepper': ['press'],
  'otp-input': ['select'],
  select: ['press', 'overlayIn', 'overlayOut'],
  'chip-group': ['select'],
  meter: ['fill'],
  breakdown: ['enter'],
  'filter-bar': ['select'],
  'avatar-group': ['enter'],
  calendar: ['select'],
  'action-sheet': ['overlayIn', 'overlayOut'],
};

/** Rules a motion system keeps, checked with the design rules. */
export const MOTION_RULES: readonly { id: string; title: string; source: string; check: (m: MotionSystem) => string | null }[] = [
  {
    id: 'motion-further-longer',
    title: 'Things that travel further take longer: press < toggle < enter < expand < overlay',
    source: 'https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration',
    check: (m) => {
      const r = m.roles;
      if (r.press.duration === 0) return null;
      const seq = [r.press, r.toggle, r.expand, r.overlayIn].map((x) => x.duration);
      return seq.every((d, i) => i === 0 || d > seq[i - 1]!) ? null : `durations ${seq.join(' / ')}`;
    },
  },
  {
    id: 'motion-exit-quicker',
    title: 'Leaving is quicker than arriving',
    source: 'https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration',
    check: (m) => (m.roles.exit.duration <= m.roles.enter.duration && m.roles.overlayOut.duration <= m.roles.overlayIn.duration ? null : 'exit slower than enter'),
  },
  {
    id: 'motion-press-instant',
    title: 'Touch feedback starts within 100 ms',
    source: 'https://www.nngroup.com/articles/response-times-3-important-limits/',
    check: (m) => (m.roles.press.duration <= 100 ? null : `press ${m.roles.press.duration} ms`),
  },
  {
    id: 'motion-caps',
    title: 'Nothing but a fill or a loading pulse runs longer than 500 ms',
    source: 'https://www.nngroup.com/articles/animation-duration/',
    check: (m) => {
      const long = (Object.entries(m.roles) as [MotionRole, Motion][]).filter(([r, x]) => r !== 'fill' && r !== 'pulse' && x.duration > 500);
      return long.length === 0 ? null : long.map(([r, x]) => `${r} ${x.duration} ms`).join(', ');
    },
  },
  {
    id: 'motion-stagger-budget',
    title: 'A list finishes arriving within a moment',
    source: 'https://m3.material.io/styles/motion/transitions/transition-patterns',
    check: (m) => (m.stagger * STAGGER_ITEMS <= STAGGER_BUDGET ? null : `stagger ${m.stagger} ms`),
  },
  {
    id: 'motion-still',
    title: 'A still brand does not move (also used for reduce motion)',
    source: 'https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (m) => {
      const anyMove = Object.values(m.roles).some((x) => x.duration > 0);
      const stillSpring = m.spring.speed === 0;
      return anyMove === !stillSpring ? null : 'still brand moves, or a moving brand has no spring';
    },
  },
];
