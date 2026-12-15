import { PROPORTIONS } from './anatomy';
import { MOTION_RULES, motionSystem, type MotionSystem } from './motion';
import { actionFeedback, FEEDBACK_RULES, type ActionFeedback } from './feedback';
import { TRANSITION_RULES } from './transitions';
import { gestures, GESTURE_RULES, type Gestures } from './gesture';
import { apcaContrast, contrastRatio, ensureContrast, hexToOklch, MIN_STATUS_DISTANCE, oklabDistance, oklchToHex, textContrastFor, TONE_STEP, type ColorTokens, type Hex } from './color';
import type { StyleVector } from './vector';
import type { DesignPlatform } from './platform';
import { profileFor } from './platform-profile';
import { findFace, fitSize, FIT } from './fonts';

/**
 * Design rules: published, numeric guidance from design systems and
 * accessibility standards, applied in two directions.
 *
 *  - derive:  the generator never picks a raw size. It picks a few intents
 *             (density, shape personality, elevation style, type ratio) and
 *             `designSystem()` turns them into every concrete value so the
 *             rules hold by construction.
 *  - check:   `checkDesignRules()` re-verifies each rule on the result, so an
 *             owner edit or a hand-written spec that breaks one is reported
 *             with the rule id and its source.
 *
 * Every rule carries an id and a source; RULES at the bottom is the index.
 */

/* ------------------------------------------------------------------ */
/* Intents: the few choices a spec stores. Everything else is derived. */
/* ------------------------------------------------------------------ */

export type Density = 'compact' | 'regular' | 'airy';
export type ShapeStyle = 'sharp' | 'soft' | 'round';
export type Elevation = 'border' | 'tone' | 'shadow';
export type Motion = 'snappy' | 'gentle' | 'still';

export const TYPE_RATIOS = [1.125, 1.2, 1.25, 1.333] as const;
export type TypeRatio = (typeof TYPE_RATIOS)[number];

export type DesignIntent = {
  density: Density;
  shape: ShapeStyle;
  elevation: Elevation;
  typeRatio: TypeRatio;
  motion: Motion;
  /**
   * The platform a genome is made for (engine/platform.ts). Absent: no
   * platform, so no platform rule applies and no platform-only option is used.
   */
  platform?: DesignPlatform;
  /** WCAG level the brand commits to (brand.json accessibility). Absent = AA. */
  contrast?: 'AA' | 'AAA';
  /** The smallest text the brand shows (brand.json accessibility). Absent = MIN_TEXT. */
  minText?: number;
  /** Reading direction (from brand.json locale). Absent = left to right. */
  direction?: 'ltr' | 'rtl';
};

/**
 * Brand vector -> intents. Each mapping follows the personality guidance in
 * the sources: sharp corners read technical/serious, round friendly/playful;
 * larger type ratios give more contrast between levels (expressive brands),
 * small ratios suit dense or calm UIs; flat borders suit minimal/technical
 * brands, tonal surfaces calm ones, shadows warm/playful ones.
 */
/** Weighted, centred sum: 0.5 = neutral; each dimension pushes by its distance from 0.5. */
const lean = (v: StyleVector, weights: Partial<Record<keyof StyleVector, number>>): number =>
  0.5 + Object.entries(weights).reduce((sum, [dim, w]) => sum + (v[dim as keyof StyleVector] - 0.5) * (w ?? 0), 0);

export const intentFrom = (v: StyleVector): DesignIntent => {
  // Round reads friendly and playful; sharp reads technical, premium, intense.
  const roundness = lean(v, { warmth: 0.6, playfulness: 0.6, calm: 0.25, premium: -0.3, energy: -0.25, density: -0.15 });
  const shape: ShapeStyle = roundness > 0.55 ? 'round' : roundness < 0.2 ? 'sharp' : 'soft';
  // Very minimal + calm: no lines at all, layers by tone. Warm, social, playful: soft shadows. Otherwise hairlines.
  const elevation: Elevation =
    v.minimalism > 0.88 && v.calm > 0.9 ? 'tone' : v.warmth + v.community + v.playfulness > 1.05 ? 'shadow' : 'border';
  // Bigger steps between type levels for expressive brands; dense UIs keep levels closer.
  const expressive = v.energy * 0.6 + v.premium * 0.25 + v.playfulness * 0.15 - v.density * 0.2;
  const typeRatio: TypeRatio = expressive > 0.4 ? 1.333 : expressive > 0.3 ? 1.25 : expressive > 0.1 ? 1.2 : 1.125;
  return {
    density: v.density > 0.62 ? 'compact' : v.density < 0.38 ? 'airy' : 'regular',
    shape,
    elevation,
    typeRatio,
    motion: v.energy > 0.62 ? 'snappy' : v.calm > 0.55 ? 'gentle' : 'still',
  };
};

/* ------------------------------------------------------------------ */
/* Derived system                                                      */
/* ------------------------------------------------------------------ */

export type TypeRole = { size: number; lineHeight: number; letterSpacing: number };

export type DesignSystem = {
  intent: DesignIntent;
  /** Spacing steps, all on the 4 pt grid. space[1] = 4 … space[8] = 32+. */
  space: readonly number[];
  /** Corner radii by component size; `full` means pill (height / 2). */
  radius: { sm: number; md: number; lg: number; xl: number; full: number };
  border: { width: number; subtle: Hex; strong: Hex };
  type: { display: TypeRole; title: TypeRole; body: TypeRole; label: TypeRole; caption: TypeRole; number: TypeRole };
  size: { touch: number; button: number; chip: number; input: number; row: number; row2: number; tabBar: number; icon: number };
  motion: { short: number; medium: number; long: number };
  /** M3 state-layer opacities (content colour over its container). */
  state: { hover: number; focus: number; pressed: number; dragged: number; disabledContent: number; disabledContainer: number };
  /** Card / container internal padding. */
  inset: number;
  /** Line-icon stroke at 24 px: heavier for sharp brands, lighter for round ones (one family, one weight). */
  iconStroke: number;
  /** The display face's measured width per character (em, tracking included), when a real face is known. */
  typeface?: { id: string; caps: boolean; perChar: number };
  /** Every value a component may use. Archetypes read only these (tests/no-literals.test.ts). */
  ui: UiTokens;
  colors: ColorTokens;
};

export type Shadow = { color: Hex; opacity: number; radius: number; offsetY: number; android: number };

/**
 * Component-level tokens, all derived from the intents and the palette. Names are
 * roles (what the value is for), never sizes, so a denser or rounder brand changes
 * the value and every component follows.
 */
export type UiTokens = {
  /** Spacing roles, smallest to largest (rule spacing-hierarchy keeps the order). */
  space: { hairline: number; tight: number; inline: number; stack: number; inset: number; gutter: number; section: number; pageEnd: number };
  icon: { xs: number; sm: number; md: number; lg: number; xl: number; hero: number };
  /** One size for every leading visual in a row: icon tile, avatar, date tile. */
  leading: number;
  /**
   * The smallest touch area of any control, as real layout around what it shows.
   * Not hitSlop: react-native-web ignores it, and a slop can overlap the neighbour.
   */
  hit: number;
  avatar: { sm: number; md: number; lg: number };
  fab: number;
  /** How far the centre action rises above the tab bar (negative margin). */
  fabLift: number;
  tabIndicator: { width: number; height: number };
  topBar: number;
  brandmark: number;
  /** Progress tracks and rules: thin bar, thick bar, timeline line. */
  track: { thin: number; thick: number; line: number };
  /** Ring and gauge diameters, and their stroke. */
  ring: { sm: number; md: number; lg: number; xl: number; stroke: number };
  /** Check-in code square. */
  qr: number;
  /** Fixed label columns in timelines and tables (time, metric name). */
  column: { narrow: number; wide: number };
  /**
   * App-level widths, for laying out a whole app rather than a component:
   * `phone` (the app column on a wide window, a large phone's width), `readable`
   * (the longest comfortable line of body text), `maxContent` (the widest a page
   * gets on a big screen), and `sheet` (the share of the frame a sheet may fill).
   */
  /**
   * `column`: the narrowest a table column may be and still read (DataTable stacks or scrolls below it).
   * `sidebar`: a side column beside a page (PageIndex's index and "On this page").
   */
  layout: { phone: number; readable: number; maxContent: number; sheet: number; column: number; sidebar: number; direction: 'ltr' | 'rtl' };
  /** Letter spacing for a code shown to staff (pass ids). */
  codeTracking: number;
  dot: number;
  sheetHandle: { width: number; height: number };
  /** The one big round start button (home.focus) and its two halo rings. */
  orb: { core: number; ring: number; halo: number };
  /** The accent at low strength, for the ring between the orb and its halo. */
  accentRing: Hex;
  /** Media blocks as width / height. */
  heroAspect: { wide: number; tall: number };
  chart: { sm: number; md: number };
  /** Elevation levels 0–3; level n is lifted 2n px with a brand-tinted shadow. Border brands get none. */
  elevation: readonly [Shadow, Shadow, Shadow, Shadow];
  /** Coloured lift reserved for the single primary action. */
  glow: Shadow;
  media: { onMedia: Hex; onMediaMuted: Hex; chip: Hex; scrim: Hex; scrimStrength: number; codeBg: Hex; codeFg: Hex };
  /** Dimming behind sheets and menus. */
  overlay: Hex;
  overlayAlpha: number;
  pressedScale: number;
  pressedOpacity: number;
  skeleton: { min: number; max: number; pulse: number };
  /** The weights a screen uses; the theme may fold them together (at most four, rule font-weights). */
  weight: Record<'regular' | 'medium' | 'strong' | 'bold' | 'heavy', FontWeight>;
  spring: { speed: number; bounciness: number };
  z: { base: number; bar: number; overlay: number; sheet: number };
  type: { micro: TypeRole; stat: TypeRole; timer: TypeRole; timerSub: TypeRole; initials: TypeRole };
  /** Horizontal shelves: how much of the next card shows, and card shapes (width / height). */
  shelf: { peek: number; wideAspect: number; tallAspect: number };
  /** One day in a month calendar (square, gap between). */
  calendar: { gap: number };
  /** Largest Dynamic Type multiplier per text role: body text scales fully, big display text less (it already is big). */
  textScale: { body: number; display: number };
  /** Screen transitions: duration comes from motion; how far a pushed screen slides in. */
  transition: { push: number; fade: number; distance: number };
  /** Haptic strength for confirmations (set logged, booking); none for still brands. */
  haptic: 'none' | 'light' | 'medium';
  /** Every animation, by role, derived from the sizes that move (engine/motion.ts). */
  motion: MotionSystem;
  /** How an action looks and feels while it runs, when it is done and when it fails (engine/feedback.ts). */
  feedback: ActionFeedback;
  /** How touch is read on this platform: drag slop, swipe commit, long press, how a dismissed item leaves. */
  gesture: Gestures;
};

/** Concentric corners: a child inside padding keeps the parent's curve (outer radius minus the gap). */
export const nestedRadius = (s: DesignSystem, outer: number, padding: number): number =>
  outer === 0 ? 0 : Math.max(s.radius.sm, outer - padding);

/** A role's radius, capped at a pill for this height. */
export const radiusFor = (role: number, height: number): number => Math.min(role, height / 2);

/** Hex + alpha (0–1) as #rrggbbaa. */
const withAlpha = (hex: Hex, alpha: number): Hex =>
  `${hex.slice(0, 7)}${Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')}` as Hex;

/** What the type scale needs to know about the brand's display face to size headlines that fit. */
export type TypeFit = { face: string; uppercase: boolean };
export type FontWeight = '400' | '500' | '600' | '700' | '800' | '900';

const GRID = 4;
/** How far a sheet travels in: about half a phone screen. */
const SHEET_TRAVEL = 420;
/** The app column on a wide window is this many leading visuals wide: 432 pt on regular density (a large phone), 360 on compact. */
const PHONE_LEADINGS = 9;
/** A comfortable line of body text: about 66 characters, at half an em each (Bringhurst's 45 to 75). */
const READABLE_EMS = 33;
/** A table column narrower than this many body-text widths wraps every word (DataTable `narrow` gene). */
const TABLE_COLUMN_EMS = 7;
/**
 * A side column (a docs index, "On this page") holds labels of about 28 characters
 * at half an em each: 14 body-text widths, 224 pt at 16 (shadcn's docs sidebar is 220 to 240 px).
 */
const SIDEBAR_EMS = 14;
/** A sheet may fill this share of its frame's height; the rest stays visible above it, so it reads as a layer. */
const SHEET_SHARE = 0.85;
const onGrid = (v: number) => Math.max(0, Math.round(v / GRID) * GRID);

/** Base spacing unit per density; Material density steps remove 4 dp per level. */
const SPACING: Record<Density, readonly number[]> = {
  compact: [0, 4, 8, 8, 12, 16, 20, 24, 32],
  regular: [0, 4, 8, 12, 16, 20, 24, 32, 40],
  airy: [0, 4, 8, 12, 16, 24, 32, 40, 48],
};

/** M3 shape scale (dp): none 0, xs 4, s 8, m 12, l 16, xl 28, full. */
const SHAPES: Record<ShapeStyle, { sm: number; md: number; lg: number; xl: number }> = {
  sharp: { sm: 0, md: 4, lg: 4, xl: 8 },
  soft: { sm: 4, md: 8, lg: 12, xl: 16 },
  round: { sm: 8, md: 12, lg: 16, xl: 28 },
};

/** Line height that shrinks as size grows, rounded to the 4 pt grid. */
const lineHeightFor = (size: number): number => {
  const ratio = size <= 14 ? 1.45 : size <= 18 ? 1.5 : size <= 24 ? 1.3 : size <= 32 ? 1.2 : 1.12;
  return Math.max(onGrid(size * ratio), size + 4);
};

/** Tracking in px: tighter on large display text, neutral at body size. */
const trackingFor = (size: number): number => (size >= 32 ? -0.02 * size : size >= 24 ? -0.01 * size : 0);

const role = (size: number, letterSpacing?: number): TypeRole => ({
  size: Math.round(size),
  lineHeight: lineHeightFor(Math.round(size)),
  letterSpacing: Math.round((letterSpacing ?? trackingFor(size)) * 100) / 100,
});

export const BODY_SIZE = 16;
export const MIN_TEXT = 12;
export const MIN_TOUCH = 44;
export const MAX_DISPLAY = 40;
/** Letterspacing for all-caps text, as a fraction of size (Butterick: 5–12%). */
export const CAPS_TRACKING = 0.06;
export const MAX_TITLE = 28;
export const MAX_NUMBER = 48;

/** Code passes stay dark-on-white whatever the brand: scanners need it. */
const CODE_BG = '#ffffff' as Hex;
const CODE_FG = '#111111' as Hex;

/** The small-text size shared by label, caption and micro: the platform's (HIG footnote, M3 label), else one step below body; never under MIN_TEXT. */
const labelSize = (step: (n: number) => number, platformSmall: number | null = null, floor = MIN_TEXT): number => Math.max(MIN_TEXT, floor, platformSmall ?? Math.round(step(-1)));

const uiTokens = (
  intent: DesignIntent,
  colors: ColorTokens,
  base: { inset: number; button: number; row2: number; tabBar: number; step: (n: number) => number; space: readonly number[] },
): UiTokens => {
  const d = intent.density;
  const pf = profileFor(intent.platform);
  const pick = <T,>(compact: T, regular: T, airy: T): T => (d === 'compact' ? compact : d === 'airy' ? airy : regular);
  // From the scaled spacing (allometry): the spacing scale moves these with everything else.
  const stack = Math.min(pick(base.space[3]!, base.space[3]!, base.space[4]!), base.inset - 4);
  // The platform's margin, never under the card inset and always a step under the section gap (rule spacing-hierarchy).
  const gutter = Math.min(Math.max(pf.gutter, base.inset), base.space[7]! - GRID);
  const section = base.space[7]!;
  const leading = pick(40, 48, 48);
  const fab = base.button + 4;
  const topBar = pf.topBar[d];
  const bg = hexToOklch(colors.bg);
  const dark = bg.l < 0.5;
  // Shadows are a darker, slightly brand-tinted version of the background, never pure black.
  const shadowColor = oklchToHex({ l: 0.1, c: Math.min(bg.c, 0.03), h: bg.h });
  const lift = (level: number): Shadow =>
    intent.elevation !== 'shadow' || level === 0
      ? { color: shadowColor, opacity: 0, radius: 0, offsetY: 0, android: 0 }
      : { color: shadowColor, opacity: Math.round(((dark ? 0.4 : 0.08) + 0.04 * (level - 1)) * pf.shadow * 100) / 100, radius: Math.round((4 * level + 4) * pf.shadow), offsetY: Math.round(2 * level * pf.shadow), android: Math.round(level * 2 * pf.shadow) };
  const onMedia = oklchToHex({ l: 0.98, c: 0.01, h: bg.h });
  const overlayAlpha = 0.6;
  const core = pick(168, 200, 216);
  const tabIndicator = { width: 56, height: 32 };
  const motion = motionSystem(intent, {
    stack,
    gutter,
    button: base.button,
    row2: base.row2,
    tabIndicator: tabIndicator.width,
    // A switch thumb travels the track minus itself: about one leading icon.
    switchTravel: leading / 2,
    trackWidth: FIT.width,
    sheetTravel: SHEET_TRAVEL,
  });
  return {
    space: { hairline: 2, tight: 4, inline: 8, stack, inset: base.inset, gutter, section, pageEnd: base.tabBar + section },
    // hero: the icon in a large tile, half its size like the small tile's (anatomy tile-icon-share).
    // The inline icon grows with large small-text so a badge still hugs its count (anatomy badge-label).
    icon: { xs: 12, sm: 16, md: Math.max(20, Math.ceil(labelSize(base.step, pf.small, intent.minText) / 0.75 / 2) * 2), lg: 24, xl: 32, hero: leading },
    hit: Math.max(MIN_TOUCH, pf.hit),
    leading,
    avatar: { sm: 32, md: leading, lg: leading * 2 },
    fab,
    fabLift: -onGrid((fab - base.tabBar / 2) / 2),
    tabIndicator,
    topBar,
    brandmark: onGrid(topBar * 0.55),
    track: { thin: 4, thick: 8, line: 2 },
    ring: { sm: leading + 16, md: 2 * leading + 24, lg: 3 * leading + 8, xl: core + 2 * stack, stroke: 8 },
    qr: core - 16,
    column: { narrow: 2 * leading - 8, wide: 2 * leading + 8 },
    // Two readable columns and a gutter between them: wider than that, lines and cards drift apart.
    layout: { phone: onGrid(leading * PHONE_LEADINGS), readable: onGrid(pf.body * READABLE_EMS), maxContent: onGrid(2 * onGrid(pf.body * READABLE_EMS) + gutter), sheet: SHEET_SHARE, column: onGrid(pf.body * TABLE_COLUMN_EMS), sidebar: onGrid(pf.body * SIDEBAR_EMS), direction: intent.direction ?? 'ltr' },
    codeTracking: 4,
    dot: 8,
    sheetHandle: { width: 36, height: 4 },
    orb: { core, ring: core + 2 * stack, halo: core + 2 * (stack + gutter) },
    accentRing: withAlpha(colors.brand, 0.2),
    heroAspect: { wide: 4 / 3, tall: 8 / 7 },
    chart: { sm: leading + 8, md: leading * 2 + 16 },
    elevation: [lift(0), lift(1), lift(2), lift(3)],
    glow: { color: colors.brand, opacity: intent.elevation === 'border' ? 0 : 0.35, radius: 16, offsetY: 6, android: 6 },
    media: { onMedia, onMediaMuted: withAlpha(onMedia, 0.85), chip: withAlpha(onMedia, 0.16), scrim: shadowColor, scrimStrength: 0.75, codeBg: CODE_BG, codeFg: CODE_FG },
    overlay: withAlpha(shadowColor, overlayAlpha),
    overlayAlpha,
    pressedScale: motion.pressScale,
    pressedOpacity: 0.88,
    skeleton: { min: 0.5, max: 1, pulse: motion.roles.pulse.duration },
    weight: { regular: '400', medium: '500', strong: '600', bold: '700', heavy: '800' },
    spring: motion.spring,
    z: { base: 0, bar: 20, overlay: 30, sheet: 40 },
    // Micro shares the label size (never under MIN_TEXT); it differs by weight and case, not by another size.
    type: { micro: role(labelSize(base.step, pf.small, intent.minText), 0), stat: role(Math.min(Math.max(base.step(3), 2 * labelSize(base.step, pf.small, intent.minText)), 32)), timer: role(pick(72, 88, 96), 0), timerSub: role(pick(36, 44, 48), 0), initials: role(onGrid(leading * 0.8)) },
    // NN/g carousels: a visible slice of the next item is what tells people a row scrolls.
    shelf: { peek: pick(32, 40, 48), wideAspect: 16 / 10, tallAspect: 3 / 4 },
    calendar: { gap: pick(2, 4, 4) },
    // Apple HIG typography: support the largest sizes; very large titles may cap earlier so lines still fit.
    textScale: { body: 2, display: 1.3 },
    transition: { push: motion.roles.push.duration, fade: motion.roles.fade.duration, distance: motion.roles.push.distance },
    motion,
    haptic: !pf.haptics || intent.motion === 'still' ? 'none' : intent.motion === 'gentle' ? 'light' : 'medium',
    gesture: gestures(intent.platform, motion),
    feedback: actionFeedback(intent.platform, motion, pf.haptics && intent.motion !== 'still'),
  };
};

/** Allometry bounds: a brand's spacing may grow or shrink this much around its density's scale. */
export const PROPORTION = { min: 0.9, max: 1.12 } as const;

/**
 * Proportion scales every gap together (allometry: one size variable, all parts
 * in step), snapped to the 4 pt grid. Touch targets and type sizes are not
 * scaled: they have floors of their own.
 */
const scaledSpacing = (density: Density, proportion: number): readonly number[] => {
  const p = Math.min(PROPORTION.max, Math.max(PROPORTION.min, proportion));
  return SPACING[density].map((x) => (x === 0 ? 0 : Math.max(4, Math.round((x * p) / 4) * 4)));
};

export const designSystem = (intent: DesignIntent, colors: ColorTokens, fit?: TypeFit, proportion = 1): DesignSystem => {
  const space = scaledSpacing(intent.density, proportion);
  const shapes = SHAPES[intent.shape];
  const r = intent.typeRatio;
  // The platform sets the ground (body size, control heights); the brand's ratio builds the scale on it.
  const pf = profileFor(intent.platform);
  const d = intent.density;
  const bodySize = Math.max(pf.body, (intent.minText ?? 0) + 2);
  const step = (n: number) => bodySize * r ** n;

  // Component sizes: never under the touch minimum; density only trims visual height.
  // Larger text (brand.json accessibility minText) grows the controls around it, so they keep their proportions
  // (anatomy: button about 3x its label, chip a little over 2x). At the library's sizes nothing moves.
  const small = labelSize(step, pf.small, intent.minText);
  const button = Math.max(MIN_TOUCH, pf.button[d], onGrid(bodySize * 2.5 + GRID / 2));
  const chip = Math.max(32, onGrid(small * 2.25 + GRID / 2));
  const inset = space[intent.density === 'compact' ? 4 : 5]!;

  const strong = ensureContrast(colors.outline, colors.surface, 3);
  // Headlines are sized from the face's measured width, so a wide face gets a smaller
  // display size instead of wrapping (a 24-character greeting fits 2 lines at 320 pt).
  const face = fit ? findFace(fit.face) : undefined;
  const tracking = fit?.uppercase ? CAPS_TRACKING : 0;
  const displayMax = fitSize(face, { chars: FIT.displayChars, width: FIT.width, lines: FIT.displayLines, caps: !!fit?.uppercase, tracking, max: MAX_DISPLAY });
  const titleMax = fitSize(face, { chars: FIT.titleChars, width: FIT.titleWidth, lines: FIT.titleLines, caps: !!fit?.uppercase, tracking, max: MAX_TITLE });
  const ui = uiTokens(intent, colors, { inset, button, row2: pf.row2[d], tabBar: pf.tabBar[d], step, space });
  return {
    intent,
    space,
    radius: {
      sm: shapes.sm,
      md: shapes.md,
      // Nested rule: a container's radius is its child's radius plus the padding between them.
      lg: Math.max(shapes.lg, intent.shape === 'sharp' ? shapes.lg : Math.min(shapes.md + inset / 2, shapes.xl)),
      xl: shapes.xl,
      full: 999,
    },
    border: {
      width: intent.elevation === 'border' ? 1 : 0,
      subtle: colors.outline,
      strong,
    },
    type: {
      // Phone widths: display text capped (M3 mobile headline/display roles stay ≤ 36–40).
      display: role(Math.min(step(4), displayMax)),
      title: role(Math.min(step(2), titleMax)),
      // Body stays a clear step above the smallest text the brand allows.
      body: role(Math.max(pf.body, (intent.minText ?? 0) + 2)),
      label: role(labelSize(step, pf.small, intent.minText), CAPS_TRACKING * labelSize(step, pf.small, intent.minText)),
      caption: role(labelSize(step, pf.small, intent.minText)),
      number: role(Math.min(step(5), MAX_NUMBER)),
    },
    size: {
      touch: Math.max(48, pf.hit),
      button,
      chip,
      input: Math.max(MIN_TOUCH, pf.input[d]),
      row: pf.row[d],
      row2: pf.row2[d],
      tabBar: pf.tabBar[d],
      icon: 24,
    },
    motion: { short: ui.motion.roles.toggle.duration, medium: ui.motion.roles.expand.duration, long: ui.motion.roles.overlayIn.duration },
    state: { hover: pf.hover, focus: 0.1, pressed: 0.1, dragged: 0.16, disabledContent: 0.38, disabledContainer: 0.12 },
    inset,
    iconStroke: intent.shape === 'sharp' ? 2.25 : intent.shape === 'round' ? 1.75 : 2,
    ui,
    typeface: face ? { id: face.id, caps: !!fit?.uppercase, perChar: (fit?.uppercase ? face.metrics.caps : face.metrics.mixed) + tracking } : undefined,
    colors,
  };
};

/* ------------------------------------------------------------------ */
/* Rules                                                               */
/* ------------------------------------------------------------------ */

export type RuleViolation = { rule: string; message: string; level: 'error' | 'warn' };

export type DesignRule = {
  id: string;
  title: string;
  source: string;
  /** 'warn' for advisory rules (drafts, heuristics); errors block publishing. */
  level?: 'error' | 'warn';
  check: (system: DesignSystem, scheme: 'dark' | 'light') => string | null;
};

const l = (hex: Hex) => hexToOklch(hex).l;

export const RULES: readonly DesignRule[] = [
  {
    id: 'grid-4pt',
    title: 'Spacing sits on a 4 pt grid',
    source: 'https://m3.material.io/foundations/layout/understanding-layout/spacing',
    check: (s) => (s.space.every((v) => v % GRID === 0) && s.inset % GRID === 0 ? null : `spacing ${s.space.join(',')} leaves the 4 pt grid`),
  },
  {
    id: 'proximity',
    title: 'Space inside a group is smaller than space between groups',
    source: 'https://www.nngroup.com/articles/gestalt-proximity/',
    check: (s) => (s.space[2]! < s.inset ? null : `item gap ${s.space[2]} is not smaller than group padding ${s.inset}`),
  },
  {
    id: 'touch-target',
    title: 'Touch targets at least 44 pt (iOS) / 48 dp (Android); WCAG 2.5.8 floor is 24 px',
    source: 'https://developer.apple.com/design/human-interface-guidelines/accessibility#Buttons-and-controls',
    check: (s) => (s.size.button >= MIN_TOUCH && s.size.touch >= MIN_TOUCH && s.size.input >= MIN_TOUCH ? null : `button ${s.size.button}, touch ${s.size.touch}`),
  },
  {
    id: 'min-text',
    title: 'No text under 12 px; body at least 16 px',
    source: 'https://m3.material.io/styles/typography/type-scale-tokens',
    check: (s) => {
      const sizes = Object.values(s.type).map((t) => t.size);
      const floor = Math.max(MIN_TEXT, s.intent.minText ?? 0);
      return Math.min(...sizes) >= floor && s.type.body.size >= BODY_SIZE ? null : `smallest text ${Math.min(...sizes)} px (floor ${floor}), body ${s.type.body.size} px`;
    },
  },
  {
    id: 'contrast-level',
    title: 'Text meets the brand’s WCAG level on page and card: 4.5:1 (AA) or 7:1 (AAA)',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html',
    check: (s) => {
      const min = textContrastFor(s.intent.contrast);
      const pairs = (['onSurface', 'onSurfaceMuted', 'brandText'] as const).flatMap((fg) => (['bg', 'surface'] as const).map((bg) => ({ fg, bg, ratio: contrastRatio(s.colors[fg], s.colors[bg]) })));
      const low = pairs.filter((p) => p.ratio < min - 0.01);
      return low.length === 0 ? null : low.map((p) => `${p.fg} on ${p.bg} ${p.ratio.toFixed(2)}:1`).join(', ');
    },
  },
  {
    id: 'type-hierarchy',
    title: 'Each type level is clearly larger than the one below (modular scale)',
    source: 'https://spencermortensen.com/articles/typographic-scale/',
    check: (s) => {
      const t = s.type;
      return t.display.size > t.title.size && t.title.size > t.body.size && t.body.size > t.label.size - 0.5 ? null : 'type sizes do not step up';
    },
  },
  {
    id: 'line-height',
    title: 'Body line height 1.4–1.6; headings tighter',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html',
    check: (s) => {
      const body = s.type.body.lineHeight / s.type.body.size;
      const display = s.type.display.lineHeight / s.type.display.size;
      return body >= 1.4 && body <= 1.6 && display < body ? null : `body ${body.toFixed(2)}, display ${display.toFixed(2)}`;
    },
  },
  {
    id: 'nested-radius',
    title: 'Nested corners: inner = max(0, outer − padding − border), so radii only shrink inward',
    source: 'https://cloudfour.com/thinks/the-math-behind-nesting-rounded-corners/',
    check: (s) => (s.radius.sm <= s.radius.md && s.radius.md <= s.radius.lg && s.radius.lg <= s.radius.xl ? null : `radii ${JSON.stringify(s.radius)} are not ordered`),
  },
  {
    id: 'pill-limit',
    title: 'A corner radius never exceeds half the component height',
    source: 'https://m3.material.io/styles/shape/corner-radius-scale',
    check: (s) => (s.radius.md <= s.size.button / 2 && s.radius.sm <= s.size.chip / 2 ? null : 'radius larger than half the button height'),
  },
  {
    id: 'border-or-tone',
    title: 'Without borders, surfaces separate by tone (or a shadow on a lighter card)',
    source: 'https://m3.material.io/styles/elevation/applying-elevation',
    check: (s) => {
      if (s.border.width > 0) return null;
      const gap = l(s.colors.surface) - l(s.colors.bg);
      // Shadows separate layers on their own, but a raised card must not be darker than the page.
      if (s.intent.elevation === 'shadow') return gap >= 0 ? null : 'raised surface is darker than the background';
      return Math.abs(gap) >= TONE_STEP - 0.001 ? null : `surface and background differ by ${Math.abs(gap).toFixed(3)} lightness, need ${TONE_STEP}`;
    },
  },
  {
    id: 'non-text-contrast',
    title: 'Interactive boundaries (inputs, focus) reach 3:1',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html',
    check: (s) => {
      const ratio = contrastRatio(s.border.strong, s.colors.surface);
      return ratio >= 3 ? null : `strong border ${ratio.toFixed(2)}:1 on surface`;
    },
  },
  {
    id: 'no-pure-black-white',
    title: 'Dark themes avoid pure black backgrounds and pure white text',
    source: 'https://m3.material.io/styles/color/roles',
    check: (s, scheme) => {
      if (scheme !== 'dark') return null;
      return s.colors.bg.toLowerCase() !== '#000000' && s.colors.onSurface.toLowerCase() !== '#ffffff' ? null : 'pure black or pure white in a dark theme';
    },
  },
  {
    id: 'semantic-distinct',
    title: 'Danger and success are visibly different from the brand accent',
    source: 'https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/dynamic_scheme.ts',
    check: (s) => {
      const d = oklabDistance(s.colors.brand, s.colors.danger);
      const g = oklabDistance(s.colors.brand, s.colors.success);
      return Math.min(d, g) >= MIN_STATUS_DISTANCE - 0.005 ? null : `a status colour is only ${Math.min(d, g).toFixed(3)} (OKLab) from the accent`;
    },
  },
  {
    id: 'apca-body',
    title: 'Body text reaches APCA Lc 75, secondary text Lc 60 (WCAG 3 draft)',
    source: 'https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html',
    level: 'warn',
    check: (s) => {
      const body = Math.abs(apcaContrast(s.colors.onSurface, s.colors.surface));
      const muted = Math.abs(apcaContrast(s.colors.onSurfaceMuted, s.colors.surface));
      return body >= 75 && muted >= 60 ? null : `text Lc ${body.toFixed(0)}, muted Lc ${muted.toFixed(0)}`;
    },
  },
  {
    id: 'display-fit',
    title: 'Headlines fit: a 24-character greeting in 2 lines on a 320 pt phone, in the real face',
    source: 'https://developer.apple.com/design/human-interface-guidelines/typography',
    check: (s) => {
      if (!s.typeface) return null;
      const lines = (FIT.displayChars * s.typeface.perChar * s.type.display.size) / FIT.width;
      return lines <= FIT.displayLines ? null : `display ${s.type.display.size}px in ${s.typeface.id} needs ${lines.toFixed(1)} lines`;
    },
  },
  {
    id: 'icon-stroke',
    title: 'Line icons use one stroke weight, 1.5–2.5 px at 24 px',
    source: 'https://developer.apple.com/design/human-interface-guidelines/sf-symbols',
    check: (s) => (s.iconStroke >= 1.5 && s.iconStroke <= 2.5 ? null : `icon stroke ${s.iconStroke}px`),
  },
  {
    id: 'caps-tracking',
    title: 'All-caps labels are letterspaced 5–12% of their size',
    source: 'https://practicaltypography.com/letterspacing.html',
    check: (s) => {
      const r = s.type.label.letterSpacing / s.type.label.size;
      return r >= 0.05 && r <= 0.12 ? null : `label tracking is ${(r * 100).toFixed(1)}% of size`;
    },
  },
  {
    id: 'motion-range',
    title: 'Transitions 100–500 ms, shorter for small changes',
    source: 'https://m3.material.io/styles/motion/easing-and-duration/tokens-specs',
    check: (s) => {
      const m = s.motion;
      if (m.short === 0 && m.medium === 0) return null;
      return m.short >= 100 && m.long <= 500 && m.short < m.medium && m.medium < m.long ? null : `durations ${m.short}/${m.medium}/${m.long}`;
    },
  },
  {
    id: 'spacing-hierarchy',
    title: 'Spacing roles grow from inside out: hairline < tight < inline ≤ stack < inset ≤ gutter < section',
    source: 'https://www.refactoringui.com/ (start with too much white space); NN/g Gestalt proximity',
    check: (s) => {
      const v = s.ui.space;
      const rising = v.hairline < v.tight && v.tight < v.inline && v.inline <= v.stack && v.stack < v.inset;
      return rising && v.inset <= v.gutter && v.gutter < v.section && v.section >= 1.5 * v.stack
        ? null
        : `space ${v.hairline}/${v.tight}/${v.inline}/${v.stack}/${v.inset}/${v.gutter}/${v.section}`;
    },
  },
  {
    id: 'size-grid',
    title: 'Component sizes sit on the 4 pt grid (icons on 2)',
    source: 'https://m3.material.io/foundations/layout/understanding-layout/spacing',
    check: (s) => {
      const u = s.ui;
      const sizes = [u.leading, u.fab, u.topBar, u.brandmark, u.track.thin, u.track.thick, u.dot, u.avatar.sm, u.avatar.md, u.avatar.lg, u.orb.core, u.orb.ring, u.orb.halo, u.tabIndicator.width, u.tabIndicator.height];
      const off = sizes.filter((x) => x % GRID !== 0);
      const icons = Object.values(u.icon).filter((x) => x % 2 !== 0);
      return off.length === 0 && icons.length === 0 ? null : `off grid: ${[...off, ...icons].join(', ')}`;
    },
  },
  {
    id: 'leading-consistent',
    title: 'Every leading visual in a row (icon tile, avatar, date) has one size and fits the row',
    source: 'https://developer.apple.com/design/human-interface-guidelines/lists-and-tables',
    check: (s) => (s.ui.avatar.md === s.ui.leading && s.ui.leading <= s.size.row2 - 2 * s.ui.space.tight ? null : `leading ${s.ui.leading} in a ${s.size.row2} row`),
  },
  {
    id: 'icon-optical',
    title: 'Icons beside text match its line height; control icons leave 8 px each side',
    source: 'https://developer.apple.com/design/human-interface-guidelines/sf-symbols',
    check: (s) => {
      const inline = s.ui.icon.md / s.type.body.size;
      return inline >= 1 && inline <= 1.5 && s.ui.icon.lg <= s.size.touch - 16 ? null : `icon md ${s.ui.icon.md} vs body ${s.type.body.size}`;
    },
  },
  {
    id: 'concentric-radius',
    title: 'A card nested in padding keeps the outer curve (inner = outer − padding)',
    source: 'https://cloudfour.com/thinks/the-math-behind-nesting-rounded-corners/',
    check: (s) => {
      const inner = nestedRadius(s, s.radius.lg, s.ui.space.stack);
      return inner <= s.radius.lg ? null : `inner ${inner} > outer ${s.radius.lg}`;
    },
  },
  {
    id: 'elevation-monotonic',
    title: 'Higher surfaces cast larger, softer shadows; never shadow and border together',
    source: 'https://m3.material.io/styles/elevation/applying-elevation',
    check: (s) => {
      const e = s.ui.elevation;
      for (let i = 1; i < e.length; i++) if (e[i]!.radius < e[i - 1]!.radius || e[i]!.offsetY < e[i - 1]!.offsetY) return `level ${i} lower than level ${i - 1}`;
      if (s.intent.elevation === 'border' && e.some((x) => x.opacity > 0)) return 'border brand also casts shadows';
      return e.every((x) => x.opacity <= 0.6) ? null : 'shadow opacity above 0.6';
    },
  },
  {
    id: 'on-media-contrast',
    title: 'Text on photos stays readable over the darkest scrim stop (APCA Lc ≥ 75)',
    source: 'https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell',
    check: (s) => {
      const lc = Math.abs(apcaContrast(s.ui.media.onMedia, s.ui.media.scrim));
      return lc >= 75 ? null : `on-media Lc ${lc.toFixed(0)}`;
    },
  },
  {
    id: 'scrim-dim',
    title: 'Sheets dim what is behind them 40–70%',
    source: 'https://m3.material.io/components/bottom-sheets/specs',
    check: (s) => (s.ui.overlayAlpha >= 0.4 && s.ui.overlayAlpha <= 0.7 ? null : `overlay ${s.ui.overlayAlpha}`),
  },
  {
    id: 'fab-clearance',
    title: 'The centre action is at least 48 px and rises at most half its height',
    source: 'https://m3.material.io/components/floating-action-button/specs',
    check: (s) => (s.ui.fab >= 48 && -s.ui.fabLift <= s.ui.fab / 2 ? null : `fab ${s.ui.fab}, lift ${s.ui.fabLift}`),
  },
  {
    id: 'press-feedback',
    title: 'Pressed controls shrink 2–5%',
    source: 'https://m3.material.io/foundations/interaction/states/applying-states',
    check: (s) => (s.ui.pressedScale >= 0.95 && s.ui.pressedScale <= 0.98 ? null : `scale ${s.ui.pressedScale}`),
  },
  {
    id: 'shelf-peek',
    title: 'A shelf shows at least 24 px of the next card, and never more than a third of a 320 pt screen',
    source: 'https://www.nngroup.com/articles/mobile-carousels/',
    check: (s) => (s.ui.shelf.peek >= 24 && s.ui.shelf.peek <= 320 / 3 ? null : `peek ${s.ui.shelf.peek}`),
  },
  {
    id: 'transition-by-depth',
    title: 'Pushing a screen takes 200–400 ms and a fade is shorter; still brands cut',
    source: 'https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration',
    check: (s) => {
      const t = s.ui.transition;
      if (t.push === 0) return t.fade === 0 ? null : 'still brand fades';
      return t.push >= 200 && t.push <= 400 && t.fade < t.push ? null : `push ${t.push} ms, fade ${t.fade} ms`;
    },
  },
  {
    id: 'text-scales',
    title: 'Body text follows the system text size up to 200%; display text at least 130%',
    source: 'https://developer.apple.com/design/human-interface-guidelines/typography#Supporting-Dynamic-Type; https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html',
    check: (s) => (s.ui.textScale.body >= 2 && s.ui.textScale.display >= 1.3 ? null : `scale ${s.ui.textScale.body} / ${s.ui.textScale.display}`),
  },
  {
    id: 'type-role-count',
    title: 'One screen uses at most 6 text sizes; every role sits on one of them (timers excepted)',
    source: 'https://www.refactoringui.com/ (establish a type scale); https://m3.material.io/styles/typography/type-scale-tokens',
    check: (s) => {
      const sizes = new Set([s.type.display, s.type.title, s.type.body, s.type.label, s.type.caption, s.type.number, s.ui.type.micro, s.ui.type.stat].map((r) => r.size));
      const small = Math.min(s.ui.type.micro.size, s.type.caption.size, s.type.label.size);
      return sizes.size <= 6 && small >= MIN_TEXT ? null : `${sizes.size} sizes (${[...sizes].sort((a, b) => a - b).join(', ')}), smallest ${small}`;
    },
  },
  {
    id: 'hit-area',
    title: 'Every control has a 44 x 44 pt touch area, and the leading size can hold one',
    source: 'https://developer.apple.com/design/human-interface-guidelines/accessibility#Buttons-and-controls',
    check: (s) => (s.ui.hit >= MIN_TOUCH && s.size.chip <= s.ui.hit ? null : `hit ${s.ui.hit}, chip ${s.size.chip}`),
  },
];

export const checkDesignRules = (system: DesignSystem, scheme: 'dark' | 'light'): RuleViolation[] => [
  ...RULES.flatMap((rule) => {
    const message = rule.check(system, scheme);
    return message ? [{ rule: rule.id, message: `${rule.title}: ${message}`, level: rule.level ?? 'error' }] : [];
  }),
  ...MOTION_RULES.flatMap((r) => {
    const message = r.check(system.ui.motion);
    return message ? [{ rule: r.id, message: `${r.title}: ${message}`, level: 'error' as const }] : [];
  }),
  ...GESTURE_RULES.flatMap((r) => {
    const message = r.check(system.ui.gesture);
    return message ? [{ rule: r.id, message: `${r.title}: ${message}`, level: 'error' as const }] : [];
  }),
  ...TRANSITION_RULES.flatMap((r) => {
    const message = r.check(system.ui.motion);
    return message ? [{ rule: r.id, message: `${r.title}: ${message}`, level: 'error' as const }] : [];
  }),
  ...FEEDBACK_RULES.flatMap((r) => {
    const message = r.check(system.ui.feedback);
    return message ? [{ rule: r.id, message: `${r.title}: ${message}`, level: 'error' as const }] : [];
  }),
  // Per-component proportions (anatomy.ts): a nail too big for its finger is an error too.
  ...PROPORTIONS.flatMap((p) => {
    const v = p.measure(system);
    return v >= p.range[0] && v <= p.range[1]
      ? []
      : [{ rule: `anatomy.${p.id}`, message: `${p.title}: ${v.toFixed(2)}, wants ${p.range[0]}-${p.range[1]}`, level: 'error' as const }];
  }),
];

/** The design system for stored spec tokens. */
export const systemFor = (tokens: DesignIntent & { colors: ColorTokens; proportion?: number }, fit?: TypeFit, platform?: DesignPlatform): DesignSystem =>
  designSystem(
    {
      density: tokens.density,
      shape: tokens.shape,
      elevation: tokens.elevation,
      typeRatio: tokens.typeRatio,
      motion: tokens.motion,
      ...(platform ? { platform } : {}),
      ...(tokens.contrast ? { contrast: tokens.contrast } : {}),
      ...(tokens.minText ? { minText: tokens.minText } : {}),
      ...(tokens.direction ? { direction: tokens.direction } : {}),
    },
    tokens.colors,
    fit,
    tokens.proportion ?? 1,
  );
