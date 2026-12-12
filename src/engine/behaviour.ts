import type { DesignIntent } from './design-rules';
import type { ComponentDef, Genome, GenomeRule } from './components';

/**
 * Behaviour genes: how an app asks things and how it moves.
 *
 * Fields. A business asks questions ("remind me before class?", "which
 * level?", "how many guests?"), not for a switch or a checkbox. The same
 * question can be asked with several controls; the genome says which one this
 * brand prefers, and the question's own shape (does it act at once, how many
 * options, how long are they, how wide is the range) rules out the ones that
 * would be wrong. So two gyms ask the same thing differently, and neither asks
 * it badly.
 *
 * Motion. Every moving part has a catalogue of animations (rise, drop, scale,
 * fade, unfold; shrink, dim, sink; settle, pop, lift). Rules pick the ones the
 * brand allows: bounce only on round brands, straight lines on sharp ones, no
 * sinking without shadows, one axis for everything that arrives. The genome
 * then picks among what is left, like any other gene.
 *
 * Icons. The set of meanings stays (a house is home in every app), but how
 * it is drawn is the brand's: stroke weight, round or square line ends, and
 * for the few glyphs with a framed form (profile, people, messages, more) a
 * plain, round or square family that agrees with the avatars.
 */

/* -------------------------------- Fields -------------------------------- */

export const FIELD_CONTROLS = {
  /** A yes or no. */
  toggle: ['switch', 'checkbox', 'chip'],
  /** One of several. */
  pick: ['segmented', 'radio', 'chips', 'select'],
  /** Any of several. */
  multi: ['chips', 'checks'],
  /** A number in a range. */
  amount: ['stepper', 'slider'],
} as const;

export type FieldKind = keyof typeof FIELD_CONTROLS;
export type ControlOf<K extends FieldKind> = (typeof FIELD_CONTROLS)[K][number];

/** What a field asks, as far as choosing its control goes. */
export type FieldAsk =
  | {
      kind: 'toggle';
      applies: 'now' | 'on-save';
      /** `setting` (default): a preference that stays on. `filter`: narrows what is shown, so a chip fits. */
      use?: 'setting' | 'filter';
    }
  | { kind: 'pick'; options: readonly string[] }
  | { kind: 'multi'; options: readonly string[] }
  | {
      kind: 'amount';
      min: number;
      max: number;
      step: number;
      /** `measure` (default): a value on a scale (effort, volume). `count`: whole things (items, guests), always stepped. */
      use?: 'count' | 'measure';
    };

/** Apple HIG: a segmented control holds about five segments. */
export const MAX_SEGMENTS = 5;
/** Segment labels stay a word or two, or they truncate on a phone. */
export const MAX_SEGMENT_LABEL = 12;
/** Past seven options a visible list gets long; a menu holds them. */
export const MAX_INLINE_OPTIONS = 7;
/** Up to three options are shown, not hidden in a menu. */
export const MIN_MENU_OPTIONS = 4;
/** Past eight chips the wall is hard to scan; a list of checks reads in order. */
export const MAX_CHIPS = 8;
/** Nobody taps + more than twenty times. */
export const MAX_STEPPER_TAPS = 20;
/** Small exact counts are stepped, not dragged. */
export const MIN_SLIDER_STEPS = 6;
/** Labels this short (XS, 42, 10:30) sit side by side as chips instead of a tall list of rows. */
export const MAX_CHIP_LABEL = 4;

export type FieldRule = {
  id: string;
  title: string;
  source: string;
  /** Why this control is wrong for this question, or null when it is fine. `tuning`: the app's limits. */
  rejects: (ask: FieldAsk, control: string, tuning?: FieldTuning) => string | null;
};

/**
 * An app's field rules (from its resolved rules, rules/config.ts fieldTuning):
 * rules switched off, and limits moved within their bounds. Absent: the library's.
 */
export type FieldTuning = { off?: ReadonlySet<string>; params?: Readonly<Record<string, Readonly<Record<string, unknown>>>> };

const lim = (t: FieldTuning | undefined, id: string, name: string, fallback: number): number => {
  const v = t?.params?.[id]?.[name];
  return typeof v === 'number' ? v : fallback;
};

const stepsOf = (a: { min: number; max: number; step: number }) => Math.round((a.max - a.min) / a.step);
const isCount = (ask: FieldAsk): boolean => ask.kind === 'amount' && ask.use === 'count';

export const FIELD_RULES: readonly FieldRule[] = [
  {
    id: 'toggle-acts-now',
    title: 'A switch acts at once; a checkbox waits for Save',
    source: 'https://www.nngroup.com/articles/toggle-switch-guidelines/',
    rejects: (ask, c) =>
      ask.kind !== 'toggle' ? null : ask.applies === 'now' && c === 'checkbox' ? 'acts at once, so not a checkbox' : ask.applies === 'on-save' && c === 'switch' ? 'waits for Save, so not a switch' : null,
  },
  {
    id: 'segments-few-and-short',
    title: 'A segmented control holds at most five short options',
    source: 'https://developer.apple.com/design/human-interface-guidelines/segmented-controls',
    rejects: (ask, c, t) => {
      if (ask.kind !== 'pick' || c !== 'segmented') return null;
      if (ask.options.length > lim(t, 'segments-few-and-short', 'maxSegments', MAX_SEGMENTS)) return `${ask.options.length} options, too many segments`;
      return ask.options.some((o) => o.length > lim(t, 'segments-few-and-short', 'maxLabel', MAX_SEGMENT_LABEL)) ? 'labels too long for segments' : null;
    },
  },
  {
    id: 'short-labels-chip',
    title: 'Many short options (sizes, times) sit side by side as chips, not a tall list of rows',
    source: 'https://m3.material.io/components/chips/guidelines',
    rejects: (ask, c, t) => {
      if (ask.kind !== 'pick' || c !== 'radio' || ask.options.length <= lim(t, 'segments-few-and-short', 'maxSegments', MAX_SEGMENTS)) return null;
      return ask.options.every((o) => o.length <= lim(t, 'short-labels-chip', 'maxLabel', MAX_CHIP_LABEL)) ? `${ask.options.length} short options, chips fit` : null;
    },
  },
  {
    id: 'many-options-menu',
    title: 'More than seven options go in a menu',
    source: 'https://www.nngroup.com/articles/drop-down-menus/',
    rejects: (ask, c, t) => (ask.kind === 'pick' && (c === 'radio' || c === 'chips') && ask.options.length > lim(t, 'many-options-menu', 'maxInline', MAX_INLINE_OPTIONS) ? `${ask.options.length} options, too many to show` : null),
  },
  {
    id: 'few-options-visible',
    title: 'Two or three options stay visible, not behind a menu',
    source: 'https://www.nngroup.com/articles/drop-down-menus/',
    rejects: (ask, c, t) => (ask.kind === 'pick' && c === 'select' && ask.options.length < lim(t, 'few-options-visible', 'minMenu', MIN_MENU_OPTIONS) ? `only ${ask.options.length} options, show them` : null),
  },
  {
    id: 'chip-wall',
    title: 'More than eight choices are a list of checks, not a wall of chips',
    source: 'https://m3.material.io/components/chips/guidelines',
    rejects: (ask, c, t) => (ask.kind === 'multi' && c === 'chips' && ask.options.length > lim(t, 'chip-wall', 'maxChips', MAX_CHIPS) ? `${ask.options.length} choices, too many chips` : null),
  },
  {
    id: 'wide-range-slides',
    title: 'Wide ranges slide: nobody taps + twenty times',
    source: 'https://www.nngroup.com/articles/gui-slider-controls/',
    rejects: (ask, c, t) => (ask.kind === 'amount' && !isCount(ask) && c === 'stepper' && stepsOf(ask) > lim(t, 'wide-range-slides', 'maxTaps', MAX_STEPPER_TAPS) ? `${stepsOf(ask)} steps, too many taps` : null),
  },
  {
    id: 'small-counts-step',
    title: 'Small exact counts are stepped, not dragged',
    source: 'https://www.nngroup.com/articles/gui-slider-controls/',
    rejects: (ask, c, t) => (ask.kind === 'amount' && c === 'slider' && stepsOf(ask) < lim(t, 'small-counts-step', 'minSteps', MIN_SLIDER_STEPS) ? `only ${stepsOf(ask) + 1} values, step them` : null),
  },
  {
    id: 'counts-step',
    title: 'A count of things (items, guests) is stepped, never dragged',
    source: 'https://www.nngroup.com/articles/gui-slider-controls/',
    rejects: (ask, c) => (isCount(ask) && c === 'slider' ? 'a count, so a stepper' : null),
  },
  {
    id: 'settings-switch',
    title: 'A setting is a switch or a checkbox; a chip is for filters',
    source: 'https://m3.material.io/components/chips/guidelines',
    rejects: (ask, c) => (ask.kind === 'toggle' && (ask.use ?? 'setting') === 'setting' && c === 'chip' ? 'a setting, so not a chip' : null),
  },
];

export type ControlChoice = {
  /** The control the field is shown with. */
  control: string;
  /** The control the brand's genome prefers for this kind of question. */
  preferred: string;
  /** Every control this question allows, in the genome's option order. */
  allowed: readonly string[];
  /** Why the preferred control was ruled out (empty when it is used). */
  because: readonly string[];
};

const rejections = (ask: FieldAsk, control: string, tuning?: FieldTuning): string[] =>
  FIELD_RULES.filter((r) => !tuning?.off?.has(r.id))
    .map((r) => r.rejects(ask, control, tuning))
    .filter((m): m is string => m !== null);

/**
 * The control for one field: the genome's preference when the question allows
 * it, otherwise the first control that the question allows. Every question
 * allows at least one control, so this always answers.
 */
export const controlFor = (genome: Genome, ask: FieldAsk, tuning?: FieldTuning): ControlChoice => {
  const options: readonly string[] = FIELD_CONTROLS[ask.kind];
  const preferred = genome.field?.[ask.kind] ?? options[0]!;
  const allowed = options.filter((c) => rejections(ask, c, tuning).length === 0);
  const because = rejections(ask, preferred, tuning);
  const control = because.length === 0 ? preferred : (allowed[0] ?? preferred);
  return { control, preferred, allowed, because };
};

/* -------------------------------- Motion -------------------------------- */

export const MOTION_STYLES = {
  /** Content arriving on a screen. */
  enter: ['rise', 'fade', 'scale', 'drop'],
  /** Touch feedback. */
  press: ['shrink', 'dim', 'sink', 'shrink-dim', 'ripple'],
  /** Something becoming the chosen one. */
  select: ['settle', 'pop', 'lift', 'fade'],
  /** Details opening in place. */
  expand: ['rise', 'fade', 'unfold'],
  /** Snackbars and other things that float in. */
  overlay: ['rise', 'fade', 'scale'],
  /** A list arriving one item after another, or all at once. */
  stagger: ['cascade', 'together'],
} as const;

export type MotionPart = Exclude<keyof typeof MOTION_STYLES, 'stagger'>;

/* -------------------------------- Icons --------------------------------- */

export const ICON_STYLES = {
  /** Stroke weight, around the design system's icon stroke. */
  weight: ['regular', 'light', 'bold'],
  /** Line ends and corners. */
  ends: ['round', 'square'],
  /** Which form the framed glyphs take: plain, in a circle, in a square. */
  family: ['plain', 'round', 'square'],
} as const;

/**
 * How each meaning is drawn. A meaning keeps its idea in every brand (chat is
 * a speech bubble, home a house), but the bubble can be round, square, typing,
 * lined or a pair. Every option is a gene: the genome picks one per brand, the
 * rules keep it in the brand's shape, and a designer can pin any of them in the
 * spec (`components.glyph.chat: 'pair'`) like any other gene.
 */
export const GLYPH_STYLES = {
  /** Chat and coach messages. */
  chat: ['bubble', 'square', 'dots', 'text', 'pair'],
  /** The member's own profile. */
  profile: ['plain', 'soft', 'circle', 'square'],
  /** People, community. */
  people: ['plain', 'soft'],
  /** The "more" entry. */
  more: ['dots', 'vertical', 'circle', 'grid'],
  home: ['house', 'dashboard'],
  progress: ['trend', 'line', 'bars'],
  shop: ['bag', 'store', 'cart'],
  /** Classes and the calendar. */
  classes: ['days', 'check', 'plain'],
  /** Back and next. */
  arrows: ['chevron', 'arrow'],
  /** Start a session. */
  play: ['plain', 'circle'],
  close: ['plain', 'circle'],
  /** Notifications. */
  alerts: ['bell', 'ring'],
  settings: ['gear', 'cog', 'sliders'],
  /** Delete and trash. */
  delete: ['lid', 'plain'],
  news: ['megaphone', 'paper'],
  nutrition: ['fork', 'crossed'],
} as const;

export type GlyphMeaning = keyof typeof GLYPH_STYLES;

/**
 * The outline each option has: `round` and `square` draw a circle or a square
 * around (or as) the glyph, `soft` rounds its parts; the rest are open shapes
 * that fit any brand.
 */
export const GLYPH_SHAPE: { readonly [M in GlyphMeaning]: Readonly<Partial<Record<(typeof GLYPH_STYLES)[M][number], 'round' | 'square' | 'soft'>>> } = {
  chat: { bubble: 'round', dots: 'round', square: 'square', text: 'square', pair: 'square' },
  profile: { soft: 'soft', circle: 'round', square: 'square' },
  people: { soft: 'soft' },
  more: { circle: 'round', grid: 'square' },
  home: { dashboard: 'square' },
  progress: {},
  shop: {},
  classes: {},
  arrows: {},
  play: { circle: 'round' },
  close: { circle: 'round' },
  alerts: {},
  settings: {},
  delete: {},
  news: {},
  nutrition: {},
};

/** Which form a framed meaning takes in each icon family (the family gene is the designer's one switch for all of them). */
const FAMILY_FORM: Readonly<Record<'plain' | 'round' | 'square', Readonly<Partial<Record<GlyphMeaning, readonly string[]>>>>> = {
  plain: { profile: ['plain', 'soft'], more: ['dots', 'vertical'] },
  round: { profile: ['circle'], people: ['soft'], more: ['circle'] },
  square: { profile: ['square'], people: ['plain'], more: ['grid'] },
};

const glyphShapeOf = (meaning: GlyphMeaning, option: string | undefined): 'round' | 'square' | 'soft' | undefined =>
  option === undefined ? undefined : (GLYPH_SHAPE[meaning] as Readonly<Record<string, 'round' | 'square' | 'soft'>>)[option];

const WEIGHT_SHARE: Readonly<Record<string, number>> = { light: 0.8, regular: 1, bold: 1.2 };
/** The icon-stroke design rule's range: thinner disappears, thicker clogs small glyphs. */
export const ICON_STROKE_RANGE = [1.5, 2.5] as const;

/** The stroke an icon draws with: the system stroke scaled by the weight gene, kept inside the rule's range. */
export const iconStrokeOf = (base: number, weight: string | undefined): number =>
  Math.min(ICON_STROKE_RANGE[1], Math.max(ICON_STROKE_RANGE[0], base * (WEIGHT_SHARE[weight ?? 'regular'] ?? 1)));

/** Which way a style moves, for the one-axis rule. */
const AXIS: Readonly<Record<string, 'up' | 'down' | 'scale' | 'none'>> = {
  rise: 'up',
  drop: 'down',
  scale: 'scale',
  unfold: 'scale',
  fade: 'none',
};

export const BEHAVIOURS: readonly ComponentDef[] = [
  {
    id: 'field',
    code: 'FD',
    label: 'Field controls',
    level: 'molecule',
    uses: ['switch', 'checkbox', 'chip-group', 'segmented', 'radio', 'select', 'number-stepper', 'slider'],
    genes: FIELD_CONTROLS,
  },
  { id: 'motion', code: 'MO', label: 'Motion styles', level: 'atom', uses: [], genes: MOTION_STYLES },
  { id: 'icon', code: 'IC', label: 'Icon style', level: 'atom', uses: [], genes: ICON_STYLES },
  { id: 'glyph', code: 'GL', label: 'Icon glyphs', level: 'atom', uses: ['icon'], genes: GLYPH_STYLES },
];

const m = (g: Genome) => g.motion ?? {};

export const BEHAVIOUR_RULES: readonly GenomeRule[] = [
  {
    id: 'motion-bounce-round',
    title: 'Only round brands bounce: a pop needs a springy brand',
    source: 'https://m3.material.io/styles/motion/overview/how-it-works',
    check: (g, intent) => (m(g).select === 'pop' && intent.shape !== 'round' ? `pop on a ${intent.shape} brand` : null),
  },
  {
    id: 'motion-sharp-straight',
    title: 'Sharp brands move in straight lines: no growing or unfolding',
    source: 'https://m3.material.io/styles/motion/overview/how-it-works',
    check: (g, intent) => {
      if (intent.shape !== 'sharp') return null;
      const grows = (['enter', 'expand', 'overlay'] as const).filter((p) => AXIS[m(g)[p] ?? 'fade'] === 'scale');
      return grows.length > 0 ? `${grows.join(', ')} grow on a sharp brand` : null;
    },
  },
  {
    id: 'motion-calm-no-drop',
    title: 'Gentle brands never drop things in from above',
    source: 'https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (g, intent) => (intent.motion === 'gentle' && m(g).enter === 'drop' ? 'drop on a gentle brand' : null),
  },
  {
    id: 'motion-one-axis',
    title: 'Everything that arrives moves on one axis: content and overlays agree',
    source: 'https://m3.material.io/styles/motion/transitions/transition-patterns',
    check: (g) => {
      const a = AXIS[m(g).enter ?? 'fade'];
      const b = AXIS[m(g).overlay ?? 'fade'];
      return a === 'none' || b === 'none' || a === b ? null : `content ${m(g).enter}, overlays ${m(g).overlay}`;
    },
  },
  {
    id: 'motion-expand-like-enter',
    title: 'Opening in place moves like arriving, or only fades',
    source: 'https://m3.material.io/styles/motion/transitions/transition-patterns',
    check: (g) => {
      const e = AXIS[m(g).expand ?? 'fade'];
      const a = AXIS[m(g).enter ?? 'fade'];
      return e === 'none' || a === 'none' || e === a ? null : `expand ${m(g).expand}, enter ${m(g).enter}`;
    },
  },
  {
    id: 'motion-sink-needs-depth',
    title: 'Controls sink when pressed only on brands with shadows to sink from',
    source: 'https://m3.material.io/styles/elevation/applying-elevation',
    check: (g, intent) => (m(g).press === 'sink' && intent.elevation !== 'shadow' ? `sink on a ${intent.elevation} brand` : null),
  },
  {
    id: 'motion-dense-together',
    title: 'Dense lists arrive together: a cascade through many rows only makes people wait',
    source: 'https://www.nngroup.com/articles/animation-duration/',
    check: (g, intent) => (intent.density === 'compact' && m(g).stagger === 'cascade' ? 'cascade on a compact brand' : null),
  },
  {
    id: 'icon-ends-fit-shape',
    title: 'Square line ends only on sharp brands',
    source: 'https://m3.material.io/styles/icons/designing-icons',
    check: (g, intent) => (g.icon?.ends === 'square' && intent.shape !== 'sharp' ? `square ends on a ${intent.shape} brand` : null),
  },
  {
    id: 'icon-family-fits-shape',
    title: 'Framed icons follow the brand shape: no circles on sharp brands, no squares on round ones',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => {
      const f = g.icon?.family;
      if (f === 'round' && intent.shape === 'sharp') return 'round icons on a sharp brand';
      return f === 'square' && intent.shape === 'round' ? 'square icons on a round brand' : null;
    },
  },
  {
    id: 'icon-family-fits-avatar',
    title: 'The profile icon has the avatars’ shape',
    source: 'https://developer.apple.com/design/human-interface-guidelines/consistency',
    check: (g) => {
      const f = g.icon?.family;
      const a = g.avatar?.shape;
      if (f === 'round' && a === 'square') return 'round profile icon, square avatars';
      return f === 'square' && a === 'circle' ? 'square profile icon, round avatars' : null;
    },
  },
  {
    id: 'icon-weight-fits-brand',
    title: 'Dense screens keep icons sturdy; calm brands never draw them heavy',
    source: 'https://developer.apple.com/design/human-interface-guidelines/sf-symbols',
    check: (g, intent) => {
      const w = g.icon?.weight;
      if (w === 'light' && intent.density === 'compact') return 'light icons on a compact brand';
      return w === 'bold' && intent.motion === 'gentle' ? 'bold icons on a gentle brand' : null;
    },
  },
  {
    id: 'glyph-fits-shape',
    title: 'Glyph outlines follow the brand shape: no circles on sharp brands, no squares on round ones',
    source: 'https://m3.material.io/styles/icons/designing-icons',
    check: (g, intent) => {
      const off = (Object.keys(GLYPH_STYLES) as GlyphMeaning[]).filter((k) => {
        const s = glyphShapeOf(k, g.glyph?.[k]);
        return (s === 'round' && intent.shape === 'sharp') || (s === 'square' && intent.shape === 'round');
      });
      return off.length > 0 ? `${off.map((k) => `${g.glyph?.[k]} ${k}`).join(', ')} on a ${intent.shape} brand` : null;
    },
  },
  {
    id: 'glyph-fits-family',
    title: 'One icon family: framed glyphs take its frame, and nothing round sits in a square family or square in a round one',
    source: 'https://developer.apple.com/design/human-interface-guidelines/icons',
    check: (g) => {
      const f = (g.icon?.family ?? 'plain') as keyof typeof FAMILY_FORM;
      const off = (Object.keys(GLYPH_STYLES) as GlyphMeaning[]).filter((k) => {
        const v = g.glyph?.[k];
        if (v === undefined) return false;
        const form = FAMILY_FORM[f]?.[k];
        if (form && !form.includes(v)) return true;
        const s = glyphShapeOf(k, v);
        return (f === 'round' && s === 'square') || (f === 'square' && (s === 'round' || s === 'soft'));
      });
      return off.length > 0 ? `${off.map((k) => `${g.glyph?.[k]} ${k}`).join(', ')} in a ${f} family` : null;
    },
  },
  {
    id: 'glyph-one-frame',
    title: 'Play and close share one form: both circled or both bare',
    source: 'https://developer.apple.com/design/human-interface-guidelines/consistency',
    check: (g) => {
      const p = g.glyph?.play;
      const c = g.glyph?.close;
      return p !== undefined && c !== undefined && p !== c ? `${p} play beside ${c} close` : null;
    },
  },
  {
    id: 'field-one-language',
    title: 'One way of choosing: chips with chips, rows with rows',
    source: 'https://developer.apple.com/design/human-interface-guidelines/consistency',
    check: (g) => {
      const f = g.field ?? {};
      if (f.pick === 'chips' && f.multi === 'checks') return 'chips for one, checks for many';
      if (f.pick === 'radio' && f.multi === 'chips') return 'radio rows for one, chips for many';
      return null;
    },
  },
];

type Fit = (i: DesignIntent) => string;
const byShape = (sharp: string, soft: string, round: string): Fit => (i) => ({ sharp, soft, round })[i.shape];
const byDensity = (compact: string, regular: string, airy: string): Fit => (i) => ({ compact, regular, airy })[i.density];
const byElevation = (border: string, tone: string, shadow: string): Fit => (i) => ({ border, tone, shadow })[i.elevation];

/** The option each brand's intents point at; the rules still decide. */
export const BEHAVIOUR_FIT: Readonly<Record<string, Readonly<Record<string, Fit>>>> = {
  field: {
    toggle: byShape('checkbox', 'switch', 'chip'),
    pick: byElevation('radio', 'segmented', 'chips'),
    multi: byElevation('checks', 'chips', 'chips'),
    amount: byDensity('stepper', 'stepper', 'slider'),
  },
  motion: {
    enter: byShape('rise', 'rise', 'scale'),
    press: byElevation('dim', 'shrink', 'sink'),
    select: byShape('fade', 'settle', 'pop'),
    expand: byShape('fade', 'rise', 'unfold'),
    overlay: byShape('rise', 'rise', 'scale'),
    stagger: byDensity('together', 'cascade', 'cascade'),
  },
  icon: {
    weight: byDensity('bold', 'regular', 'light'),
    ends: byShape('square', 'round', 'round'),
    family: byShape('square', 'plain', 'round'),
  },
  glyph: {
    chat: byShape('square', 'bubble', 'bubble'),
    profile: byShape('square', 'plain', 'circle'),
    people: byShape('plain', 'plain', 'soft'),
    more: byShape('grid', 'dots', 'circle'),
    home: byDensity('dashboard', 'house', 'house'),
    progress: byDensity('bars', 'trend', 'line'),
    shop: byElevation('store', 'bag', 'bag'),
    classes: byDensity('days', 'days', 'check'),
    arrows: byShape('arrow', 'chevron', 'chevron'),
    play: byShape('plain', 'plain', 'circle'),
    close: byShape('plain', 'plain', 'circle'),
    alerts: byDensity('bell', 'bell', 'ring'),
    settings: byShape('sliders', 'gear', 'cog'),
    delete: byShape('plain', 'lid', 'lid'),
    news: byDensity('paper', 'megaphone', 'megaphone'),
    nutrition: byElevation('fork', 'fork', 'crossed'),
  },
};

/** One animated value runs 0 → 1; each property maps it from → to. */
export type Frames = {
  opacity?: readonly [number, number];
  translateY?: readonly [number, number];
  scale?: readonly [number, number];
  scaleY?: readonly [number, number];
};

/** The sizes a style moves by, from the brand's motion system. */
export type MotionKnobs = {
  /** How far arriving content travels. */
  distance: number;
  /** A small travel for selection and press. */
  nudge: number;
  /** How much a pressed control shrinks to. */
  pressScale: number;
  /** How faint a pressed control gets. */
  pressDim: number;
};

/**
 * The frames of one style. Arrivals (enter, expand, overlay, select) run from
 * hidden at 0 to rest at 1; press runs from rest at 0 to pressed at 1. Only
 * transform and opacity, so every style runs on the UI thread.
 */
export const motionFrames = (part: MotionPart, style: string, k: MotionKnobs): Frames => {
  // Growing starts from twice the press shrink: visible, never a zoom.
  const grow = 1 - 2 * (1 - k.pressScale);
  if (part === 'press') {
    if (style === 'dim') return { opacity: [1, k.pressDim] };
    // A ripple is drawn by the platform (android_ripple); where it is not, a light state layer: half a dim.
    if (style === 'ripple') return { opacity: [1, (1 + k.pressDim) / 2] };
    if (style === 'sink') return { translateY: [0, k.nudge] };
    if (style === 'shrink-dim') return { scale: [1, k.pressScale], opacity: [1, k.pressDim] };
    return { scale: [1, k.pressScale] };
  }
  if (part === 'select') {
    if (style === 'pop') return { scale: [2 - k.pressScale, 1] };
    if (style === 'lift') return { translateY: [k.nudge, 0] };
    if (style === 'fade') return { opacity: [k.pressDim, 1] };
    return { scale: [k.pressScale, 1] };
  }
  const shown = [0, 1] as const;
  if (style === 'fade') return { opacity: shown };
  if (style === 'drop') return { opacity: shown, translateY: [-k.distance, 0] };
  if (style === 'scale') return { opacity: shown, scale: [grow, 1] };
  if (style === 'unfold') return { opacity: shown, scaleY: [grow, 1] };
  return { opacity: shown, translateY: [k.distance, 0] };
};
