import { apcaContrast, contrastRatio, ensureContrast, hexToOklch, MIN_STATUS_DISTANCE, oklabDistance, TONE_STEP, type ColorTokens, type Hex } from './color';
import type { StyleVector } from './vector';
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
  colors: ColorTokens;
};

/** What the type scale needs to know about the brand's display face to size headlines that fit. */
export type TypeFit = { face: string; uppercase: boolean };

const GRID = 4;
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

export const designSystem = (intent: DesignIntent, colors: ColorTokens, fit?: TypeFit): DesignSystem => {
  const space = SPACING[intent.density];
  const shapes = SHAPES[intent.shape];
  const r = intent.typeRatio;
  const step = (n: number) => BODY_SIZE * r ** n;

  // Component sizes: never under the touch minimum; density only trims visual height.
  const button = intent.density === 'compact' ? 44 : intent.density === 'airy' ? 52 : 48;
  const chip = 32;
  const inset = space[intent.density === 'compact' ? 4 : 5]!;

  const strong = ensureContrast(colors.border, colors.surface, 3);
  // Headlines are sized from the face's measured width, so a wide face gets a smaller
  // display size instead of wrapping (a 24-character greeting fits 2 lines at 320 pt).
  const face = fit ? findFace(fit.face) : undefined;
  const tracking = fit?.uppercase ? CAPS_TRACKING : 0;
  const displayMax = fitSize(face, { chars: FIT.displayChars, width: FIT.width, lines: FIT.displayLines, caps: !!fit?.uppercase, tracking, max: MAX_DISPLAY });
  const titleMax = fitSize(face, { chars: FIT.titleChars, width: FIT.titleWidth, lines: FIT.titleLines, caps: !!fit?.uppercase, tracking, max: MAX_TITLE });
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
      subtle: colors.border,
      strong,
    },
    type: {
      // Phone widths: display text capped (M3 mobile headline/display roles stay ≤ 36–40).
      display: role(Math.min(step(4), displayMax)),
      title: role(Math.min(step(2), titleMax)),
      body: role(BODY_SIZE),
      label: role(Math.max(MIN_TEXT, Math.round(step(-1))), CAPS_TRACKING * Math.max(MIN_TEXT, step(-1))),
      caption: role(Math.max(MIN_TEXT, Math.round(step(-1)))),
      number: role(Math.min(step(5), MAX_NUMBER)),
    },
    size: {
      touch: 48,
      button,
      chip,
      input: button,
      row: intent.density === 'compact' ? 48 : 56,
      row2: intent.density === 'compact' ? 64 : 72,
      tabBar: intent.density === 'compact' ? 56 : 64,
      icon: 24,
    },
    motion: intent.motion === 'snappy' ? { short: 120, medium: 200, long: 300 } : intent.motion === 'gentle' ? { short: 200, medium: 300, long: 450 } : { short: 0, medium: 0, long: 0 },
    state: { hover: 0.08, focus: 0.1, pressed: 0.1, dragged: 0.16, disabledContent: 0.38, disabledContainer: 0.12 },
    inset,
    iconStroke: intent.shape === 'sharp' ? 2.25 : intent.shape === 'round' ? 1.75 : 2,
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
      return Math.min(...sizes) >= MIN_TEXT && s.type.body.size >= BODY_SIZE ? null : `smallest text ${Math.min(...sizes)} px, body ${s.type.body.size} px`;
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
      return s.colors.bg.toLowerCase() !== '#000000' && s.colors.text.toLowerCase() !== '#ffffff' ? null : 'pure black or pure white in a dark theme';
    },
  },
  {
    id: 'semantic-distinct',
    title: 'Danger and success are visibly different from the brand accent',
    source: 'https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/dynamic_scheme.ts',
    check: (s) => {
      const d = oklabDistance(s.colors.accent, s.colors.danger);
      const g = oklabDistance(s.colors.accent, s.colors.success);
      return Math.min(d, g) >= MIN_STATUS_DISTANCE - 0.005 ? null : `a status colour is only ${Math.min(d, g).toFixed(3)} (OKLab) from the accent`;
    },
  },
  {
    id: 'apca-body',
    title: 'Body text reaches APCA Lc 75, secondary text Lc 60 (WCAG 3 draft)',
    source: 'https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html',
    level: 'warn',
    check: (s) => {
      const body = Math.abs(apcaContrast(s.colors.text, s.colors.surface));
      const muted = Math.abs(apcaContrast(s.colors.textMuted, s.colors.surface));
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
];

export const checkDesignRules = (system: DesignSystem, scheme: 'dark' | 'light'): RuleViolation[] =>
  RULES.flatMap((rule) => {
    const message = rule.check(system, scheme);
    return message ? [{ rule: rule.id, message: `${rule.title}: ${message}`, level: rule.level ?? 'error' }] : [];
  });

/** The design system for stored spec tokens. */
export const systemFor = (tokens: DesignIntent & { colors: ColorTokens }, fit?: TypeFit): DesignSystem =>
  designSystem(
    { density: tokens.density, shape: tokens.shape, elevation: tokens.elevation, typeRatio: tokens.typeRatio, motion: tokens.motion },
    tokens.colors,
    fit,
  );
