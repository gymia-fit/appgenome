import { PLATFORMS, type DesignPlatform } from '../engine/platform';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import { measureProportions, PROPORTIONS } from '../engine/anatomy';
import { typeFitFor } from '../engine/catalog';
import { COMPONENTS, completeGenome, GENOME_RULES, sampleGenome, type Genome } from '../engine/components';
import { RULES, systemFor, type DesignIntent, type DesignSystem } from '../engine/design-rules';
import { generateSpec } from '../engine/generate';
import { systemForSpec } from '../engine/platform-spec';
import { COMPONENT_MOTION, MOTION_RULES } from '../engine/motion';
import { phenotypeDistance } from '../engine/phenotype';
import type { AppSpec } from '../engine/spec';
import { hashString, seededRandom, STYLE_DIMS, type StyleVector } from '../engine/vector';

/**
 * The UI library view of the engine: one editable "library" (an AppSpec seen
 * only through its tokens and components), a shuffle that recreates all of it,
 * and experiments that find how everything is connected by changing one input
 * and watching what moves (instead of a hand-written dependency list).
 */

/** The inputs an owner can turn. Every token is derived from these. */
export type Knob = 'platform' | 'primary' | 'accent' | 'scheme' | 'contrast' | 'minText' | 'direction' | 'font' | 'density' | 'shape' | 'elevation' | 'typeRatio' | 'motion' | 'proportion';
/** Platform first: it sets the ground every other input builds on (body size, touch, heights, tempo, depth). */
export const KNOBS: readonly Knob[] = ['platform', 'primary', 'accent', 'scheme', 'contrast', 'minText', 'direction', 'font', 'density', 'shape', 'elevation', 'typeRatio', 'motion', 'proportion'];

export const KNOB_OPTIONS: Readonly<Record<Exclude<Knob, 'primary' | 'accent' | 'proportion' | 'font'>, readonly (string | number)[]>> = {
  platform: PLATFORMS,
  contrast: ['AA', 'AAA'],
  minText: [12, 13, 14],
  direction: ['ltr', 'rtl'],
  scheme: ['light', 'dark'],
  density: ['compact', 'regular', 'airy'],
  shape: ['sharp', 'soft', 'round'],
  elevation: ['border', 'tone', 'shadow'],
  typeRatio: [1.125, 1.2, 1.25, 1.333],
  motion: ['snappy', 'gentle', 'still'],
};
export const FONT_OPTIONS = DESIGN_CATALOG.fonts.map((f) => f.id);
export const PROPORTION_STEPS = [0.9, 0.95, 1, 1.05, 1.12] as const;

const PRIMARIES = ['#e4572e', '#2563eb', '#0f8b8d', '#7c3aed', '#c9a227', '#e11d48', '#16a34a', '#1c1c1c', '#db2777', '#0891b2', '#65a30d', '#9333ea'] as const;

export const systemOf = (spec: AppSpec): DesignSystem => systemForSpec(spec, typeFitFor(DESIGN_CATALOG, spec.tokens.font));

/**
 * Every rule this library breaks, as readable lines: design system, proportions,
 * motion and genome. Rules whose id is in `off` are skipped (the library page
 * lets you switch rules off to see what they were preventing). Empty = publishable.
 */
export const libraryIssues = (spec: AppSpec, off: ReadonlySet<string> = new Set()): string[] => {
  const system = systemOf(spec);
  const genome = completeGenome(spec.components, spec.tokens);
  const out: string[] = [];
  for (const r of RULES) {
    if (off.has(r.id) || (r.level ?? 'error') !== 'error') continue;
    const m = r.check(system, spec.brand.scheme);
    if (m) out.push(`${r.title}: ${m}`);
  }
  for (const p of measureProportions(system)) if (!p.ok && !off.has(p.id)) out.push(`${PROPORTIONS.find((x) => x.id === p.id)!.title}: ${p.value.toFixed(2)}`);
  for (const r of MOTION_RULES) {
    if (off.has(r.id)) continue;
    const m = r.check(system.ui.motion);
    if (m) out.push(`${r.title}: ${m}`);
  }
  for (const r of GENOME_RULES) {
    if (off.has(r.id)) continue;
    const m = r.check(genome, spec.tokens);
    if (m) out.push(`${r.title}: ${m}`);
  }
  return out;
};

/**
 * Shuffle: a whole new library. Brand vector, colour, intents and every
 * component gene are drawn from the seed (genes uniformly, not by brand fit, so
 * libraries differ as much as the rules allow); then every rule is checked and
 * the next seed is tried until one passes. Different, never broken.
 */
const drawLibrary = (seed: number, off: ReadonlySet<string>): AppSpec => {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    // Hash the seed: consecutive raw seeds give correlated first draws (same colour, same scheme).
    const random = seededRandom(hashString(`library:${seed}:${attempt}`));
    const vector = Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as StyleVector;
    const primary = PRIMARIES[Math.floor(random() * PRIMARIES.length)]!;
    const base = generateSpec({ id: `lib-${seed}`, name: 'Library', primary, vector, seed: (seed + attempt) >>> 0 }, DESIGN_CATALOG, { explore: 0.3 });
    const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(random() * xs.length)]!;
    const intent: DesignIntent = {
      density: pick(KNOB_OPTIONS.density) as DesignIntent['density'],
      shape: pick(KNOB_OPTIONS.shape) as DesignIntent['shape'],
      elevation: pick(KNOB_OPTIONS.elevation) as DesignIntent['elevation'],
      typeRatio: pick(KNOB_OPTIONS.typeRatio) as DesignIntent['typeRatio'],
      motion: pick(['snappy', 'gentle'] as const),
    };
    const scheme = pick(['light', 'dark'] as const);
    const spec = withKnobs(base, { ...intent, scheme, font: pick(FONT_OPTIONS), proportion: pick(PROPORTION_STEPS) });
    const next = { ...spec, components: sampleGenome(spec.tokens, random) };
    if (libraryIssues(next, off).length === 0) return next;
  }
  throw new Error(`no valid library for seed ${seed}`);
};

/** Candidates drawn per shuffle; the one furthest from the library on screen wins. */
export const SHUFFLE_CANDIDATES = 4;

/**
 * Shuffle: a whole new library, as different as the rules allow from `away`
 * (the one you are looking at, or the others in a set). Same seed, same result.
 */
export const shuffleLibrary = (seed: number, off: ReadonlySet<string> = new Set(), away: readonly AppSpec[] = []): AppSpec => {
  const candidates = Array.from({ length: away.length > 0 ? SHUFFLE_CANDIDATES : 1 }, (_, i) => drawLibrary(seed * SHUFFLE_CANDIDATES + i, off));
  const nearest = (c: AppSpec) => Math.min(...away.map((a) => libraryDistance(a, c)));
  return away.length === 0 ? candidates[0]! : candidates.reduce((best, c) => (nearest(c) > nearest(best) ? c : best));
};

/** A set of libraries, each drawn away from the ones before it. */
export const shuffleSet = (seed: number, count: number, off: ReadonlySet<string> = new Set()): AppSpec[] => {
  const out: AppSpec[] = [];
  for (let i = 0; i < count; i += 1) out.push(shuffleLibrary(seed * count + i, off, out));
  return out;
};

/** Apply owner edits to the inputs; colours are re-derived the same way the generator does. */
export const withKnobs = (spec: AppSpec, change: Partial<Record<Knob, string | number>>): AppSpec => {
  const brand = {
    ...spec.brand,
    ...(change.primary ? { primary: change.primary as `#${string}` } : {}),
    ...(change.accent ? { accent: change.accent as `#${string}`, secondary: undefined } : {}),
    ...(change.scheme ? { scheme: change.scheme as 'light' | 'dark' } : {}),
  };
  const tokens = {
    ...spec.tokens,
    ...(change.font ? { font: String(change.font) } : {}),
    ...(change.density ? { density: change.density as DesignIntent['density'] } : {}),
    ...(change.shape ? { shape: change.shape as DesignIntent['shape'] } : {}),
    ...(change.elevation ? { elevation: change.elevation as DesignIntent['elevation'] } : {}),
    ...(change.typeRatio ? { typeRatio: Number(change.typeRatio) as DesignIntent['typeRatio'] } : {}),
    ...(change.motion ? { motion: change.motion as DesignIntent['motion'] } : {}),
    ...(change.proportion ? { proportion: Number(change.proportion) } : {}),
  };
  // The brand facts beyond the look: their default value removes the key, so a spec reads as if never set.
  if (change.contrast) tokens.contrast = change.contrast === 'AAA' ? 'AAA' : undefined;
  if (change.minText) tokens.minText = Number(change.minText) > 12 ? Number(change.minText) : undefined;
  if (change.direction) tokens.direction = change.direction === 'rtl' ? 'rtl' : undefined;
  for (const k of ['contrast', 'minText', 'direction'] as const) if (tokens[k] === undefined) delete tokens[k];
  // Rebuild through the generator with everything locked except colours, so the palette follows the inputs.
  // Only the colours are read back, and they come from the brand's look: the spec's domain (profile, features) stays out.
  const rebuilt = generateSpec(
    { ...brand, seed: brand.seed, profile: null, features: {} },
    DESIGN_CATALOG,
    { previous: { ...spec, brand, tokens, locks: ['navigation', 'destinations', 'font', 'tone', 'design'] } },
  );
  const platform = change.platform ? (change.platform as DesignPlatform) : spec.platform;
  return { ...spec, brand: { ...spec.brand, ...brand }, tokens: { ...tokens, colors: rebuilt.tokens.colors }, components: spec.components, ...(platform ? { platform } : {}) };
};

/* ------------------------------ Tokens ------------------------------ */

export type TokenValue = string | number | boolean;

/** The design system as a flat list: `ui.motion.roles.enter.duration` -> 170. */
export const flattenTokens = (system: DesignSystem): Record<string, TokenValue> => {
  const out: Record<string, TokenValue> = {};
  const walk = (value: unknown, path: string) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      out[path] = typeof value === 'number' ? Math.round(value * 1000) / 1000 : value;
      return;
    }
    if (typeof value === 'function') return;
    if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}.${i}`));
    else for (const [k, v] of Object.entries(value as Record<string, unknown>)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(system, '');
  return out;
};

/** The tokens each component reads (prefixes of flattened paths). Checked against the real system by tests. */
export const COMPONENT_TOKENS: Readonly<Record<string, readonly string[]>> = {
  surface: ['radius', 'border', 'colors.surface', 'colors.surfaceSunken', 'ui.elevation'],
  button: ['size.button', 'type.body', 'ui.space.gutter', 'radius', 'colors.brand', 'colors.onBrand', 'ui.glow', 'ui.motion.roles.press', 'ui.pressedScale'],
  'icon-tile': ['ui.leading', 'ui.icon.md', 'ui.icon.hero', 'ui.avatar.lg', 'colors.brandContainer', 'colors.brandText', 'radius'],
  chip: ['size.chip', 'type.label', 'ui.space.stack', 'radius', 'colors.brand', 'colors.onBrand', 'ui.motion.roles.select'],
  text: ['type', 'colors.onSurface', 'colors.onSurfaceMuted', 'typeface', 'ui.textScale'],
  switch: ['ui.leading', 'ui.icon.md', 'colors.brand', 'border.strong', 'ui.motion.roles.toggle'],
  checkbox: ['ui.icon.md', 'ui.track.line', 'colors.brand', 'colors.onBrand', 'ui.motion.roles.toggle'],
  radio: ['ui.icon.md', 'ui.track.line', 'colors.brand', 'ui.motion.roles.toggle'],
  slider: ['ui.layout.direction', 'ui.track', 'ui.hit', 'colors.brand', 'colors.surfaceSunken', 'ui.motion.roles.press'],
  progress: ['ui.layout.direction', 'ui.track', 'ui.ring', 'colors.brand', 'colors.surfaceSunken', 'ui.motion.roles.fill'],
  'tooltip': ['radius.sm', 'ui.space.inline', 'colors.onSurface', 'ui.z.overlay', 'ui.motion.roles.fade'],
  'toggle': ['ui.hit', 'ui.icon.md', 'colors.brand', 'colors.brandContainer', 'ui.motion.roles.select'],
  'breadcrumb': ['ui.layout.direction', 'type.caption', 'ui.space.tight', 'colors.brandText', 'colors.onSurfaceMuted', 'ui.motion.roles.press'],
  'refresh': ['colors.brand', 'colors.onSurfaceMuted', 'ui.space.gutter', 'ui.motion.roles.pulse'],
  'button-group': ['ui.layout.direction', 'size.button', 'radius', 'border.strong', 'ui.space.inset', 'ui.motion.roles.press'],
  'pagination': ['ui.layout.direction', 'ui.hit', 'ui.track.line', 'radius', 'colors.brand', 'colors.brandContainer', 'ui.motion.roles.select'],
  'time-picker': ['size.row', 'size.input', 'radius', 'colors.surfaceSunken', 'type.title', 'ui.motion.roles.select'],
  'swipe-row': ['ui.layout.direction', 'size.row', 'ui.space.inset', 'colors.danger', 'colors.brand', 'ui.spring'],
  'combobox': ['size.row', 'size.input', 'radius', 'colors.surfaceSunken', 'colors.brandText', 'ui.motion.roles.press'],
  'fab-menu': ['ui.fab', 'ui.hit', 'radius', 'colors.brandContainer', 'ui.motion.roles.press'],
  'menu': ['size.row', 'radius', 'ui.layout.phone', 'ui.elevation', 'ui.z.overlay', 'ui.motion.roles.overlayIn'],
  'chat': ['radius.lg', 'radius.sm', 'ui.space.stack', 'colors.brand', 'colors.brandContainer', 'colors.surfaceSunken', 'ui.motion.roles.enter'],
  'carousel': ['ui.layout.direction', 'ui.space.section', 'ui.space.inline', 'ui.dot', 'ui.motion.roles.select'],
  'table': ['ui.space.inline', 'ui.space.stack', 'border.strong', 'colors.surfaceSunken', 'radius', 'ui.motion.roles.enter'],
  'command': ['ui.layout.readable', 'ui.layout.phone', 'radius.xl', 'size.row', 'ui.motion.roles.overlayIn'],
  'nav-rail': ['ui.icon.md', 'ui.space.stack', 'radius', 'colors.brandContainer', 'ui.motion.roles.select'],
  skeleton: ['ui.skeleton', 'ui.space.gutter', 'radius.sm', 'colors.surfaceSunken'],
  chart: ['ui.chart', 'ui.track', 'colors.brand', 'colors.accent', 'colors.outline', 'ui.ring', 'ui.motion.roles.fill'],
  spinner: ['ui.icon.lg', 'ui.space.tight', 'colors.brand', 'ui.motion.roles.pulse'],
  'text-field': ['ui.layout.direction', 'size.input', 'type.body', 'type.label', 'ui.space.inset', 'border', 'colors.danger', 'ui.motion.roles.select'],
  badge: ['ui.icon.md', 'ui.type.micro', 'ui.dot', 'ui.space.tight', 'colors.brand', 'colors.onBrand'],
  avatar: ['ui.avatar', 'ui.type.initials', 'type.body', 'colors.brandContainer', 'colors.brandText'],
  divider: ['border', 'colors.outline', 'ui.space'],
  scrollbar: ['ui.space.inline', 'ui.space.stack', 'border', 'colors.onSurfaceMuted', 'colors.onSurface', 'colors.brand', 'colors.brandText', 'colors.surfaceSunken'],
  'step-indicator': ['ui.layout.direction', 'ui.dot', 'ui.track', 'type.label', 'colors.brand', 'ui.motion.roles.select'],
  card: ['inset', 'radius.lg', 'ui.space.stack', 'colors.surface', 'ui.elevation', 'ui.motion.roles.enter', 'ui.motion.roles.press'],
  'list-row': ['ui.layout.direction', 'size.row', 'size.row2', 'ui.leading', 'type.body', 'type.caption', 'ui.space.inset', 'ui.motion.roles.press'],
  'date-tile': ['ui.leading', 'type.label', 'type.number', 'colors.brandContainer', 'radius'],
  'section-header': ['type.label', 'ui.space.section', 'colors.onSurfaceMuted'],
  segmented: ['ui.layout.direction', 'size.chip', 'ui.space.hairline', 'type.body', 'colors.surfaceSunken', 'ui.motion.roles.select'],
  search: ['ui.layout.direction', 'size.input', 'ui.icon.md', 'radius', 'colors.surfaceSunken'],
  tabs: ['ui.layout.direction', 'ui.tabIndicator', 'type.body', 'ui.track.line', 'colors.brand', 'ui.motion.roles.select'],
  banner: ['inset', 'radius.lg', 'colors.brandContainer', 'ui.motion.roles.enter', 'ui.motion.roles.exit'],
  snackbar: ['ui.layout.direction', 'ui.space.section', 'ui.z.overlay', 'colors.onSurface', 'ui.motion.roles.overlayIn', 'ui.motion.roles.overlayOut'],
  accordion: ['ui.space.inline', 'ui.space.inset', 'type.body', 'ui.motion.roles.expand'],
  'stat-tile': ['ui.type.stat', 'type.label', 'inset', 'colors.success', 'colors.danger', 'ui.motion.roles.enter'],
  'week-strip': ['ui.layout.direction', 'ui.leading', 'ui.dot', 'type.label', 'colors.brand', 'ui.motion.roles.select'],
  timeline: ['ui.layout.direction', 'ui.track.line', 'ui.dot', 'ui.column.narrow', 'type.caption', 'ui.motion.roles.enter'],
  'empty-state': ['ui.avatar.lg', 'ui.icon.hero', 'type.title', 'ui.space.section', 'ui.motion.roles.enter'],
  'photo-hero': ['ui.heroAspect', 'ui.media', 'type.display', 'radius.xl', 'ui.motion.roles.press'],
  'page-index': ['ui.hit', 'ui.layout', 'ui.space', 'type.label', 'type.caption', 'colors.brandText', 'colors.onSurfaceMuted', 'radius'],
  'side-nav': ['ui.hit', 'ui.track', 'type.label', 'type.body', 'radius', 'colors.brand', 'colors.brandContainer', 'colors.brandText', 'colors.outline', 'ui.motion.roles.select'],
  'tab-bar': ['ui.layout.direction', 'size.tabBar', 'ui.icon.lg', 'ui.tabIndicator', 'colors.accentContainer', 'colors.onAccentContainer', 'ui.fab', 'ui.fabLift', 'ui.motion.roles.fade'],
  'top-bar': ['ui.layout.direction', 'ui.topBar', 'ui.brandmark', 'type.title', 'ui.motion.roles.push'],
  shelf: ['ui.layout.direction', 'ui.shelf', 'ui.space.gutter', 'radius.lg', 'ui.motion.roles.press'],
  sheet: ['radius.xl', 'ui.sheetHandle', 'ui.layout', 'ui.overlay', 'ui.motion.roles.overlayIn', 'ui.motion.roles.overlayOut'],
  dialog: ['radius.xl', 'inset', 'ui.overlay', 'ui.motion.roles.overlayIn', 'ui.motion.roles.overlayOut'],
  fab: ['ui.fab', 'ui.icon.md', 'ui.glow', 'ui.space.inset', 'colors.brand', 'colors.onBrand', 'ui.pressedScale'],
  link: ['ui.hit', 'type.body', 'colors.brandText', 'ui.pressedOpacity'],
  rating: ['ui.icon.md', 'ui.hit', 'colors.brand', 'colors.surfaceSunken', 'border.strong'],
  'number-ticker': ['type.number', 'type.title', 'type.display'],
  'number-stepper': ['ui.layout.direction', 'size.button', 'ui.column.narrow', 'type.title', 'type.label', 'ui.space.hairline', 'colors.brandContainer', 'colors.surfaceSunken', 'radius'],
  'otp-input': ['size.input', 'ui.track.line', 'type.title', 'border.strong', 'colors.brand', 'colors.danger'],
  select: ['size.input', 'size.chip', 'size.row', 'type.body', 'type.label', 'border.strong', 'colors.brandContainer', 'radius'],
  'chip-group': ['ui.layout.direction', 'size.chip', 'ui.space.stack', 'ui.space.inline', 'type.label', 'colors.accentContainer', 'colors.onAccentContainer', 'colors.brand', 'radius'],
  meter: ['ui.track', 'type.body', 'type.caption', 'ui.space.inline', 'colors.brand', 'colors.warning', 'colors.danger', 'colors.success', 'ui.motion.roles.fill'],
  breakdown: ['ui.track', 'ui.icon.xs', 'type.body', 'type.caption', 'ui.space.inline', 'colors.brand', 'colors.surface'],
  'filter-bar': ['size.chip', 'ui.space.inline', 'type.label', 'colors.brand', 'colors.surfaceSunken', 'radius'],
  'avatar-group': ['ui.layout.direction', 'ui.avatar', 'ui.track.line', 'ui.space.stack', 'ui.type.micro', 'colors.surface', 'colors.surfaceSunken'],
  calendar: ['ui.layout.direction', 'ui.calendar', 'ui.dot', 'type.body', 'type.label', 'colors.brand', 'colors.onBrand', 'colors.brandText', 'ui.track.line'],
  'action-sheet': ['radius.xl', 'size.row', 'ui.icon.md', 'ui.leading', 'ui.overlay', 'colors.danger'],
};

/*
 * 'ui.layout.direction': every component whose parts sit in a row reads it (a right-to-left locale mirrors the row).
 */

/** Flattened tokens under the prefixes a component reads. */
export const tokensOf = (component: string, flat: Record<string, TokenValue>): [string, TokenValue][] => {
  // Motion tokens come from the roles the component declares, so the two lists cannot drift.
  const prefixes = [...(COMPONENT_TOKENS[component] ?? []), ...(COMPONENT_MOTION[component] ?? []).map((r) => `ui.motion.roles.${r}`)];
  return Object.entries(flat).filter(([path]) => prefixes.some((p) => path === p || path.startsWith(`${p}.`)));
};

/* ------------------------------ Experiments ------------------------------ */

/** An input's current value in a spec ('' for a platform the spec does not name). */
export const knobValue = (spec: AppSpec, knob: Knob): string | number =>
  knob === 'platform' ? spec.platform ?? ''
  : knob === 'primary' ? spec.brand.primary
  : knob === 'accent' ? spec.brand.accent ?? spec.brand.secondary ?? spec.brand.primary
  : knob === 'scheme' ? spec.brand.scheme
  : knob === 'proportion' ? spec.tokens.proportion ?? 1
  : knob === 'contrast' ? spec.tokens.contrast ?? 'AA'
  : knob === 'minText' ? spec.tokens.minText ?? 12
  : knob === 'direction' ? spec.tokens.direction ?? 'ltr'
  : spec.tokens[knob];

const alternative = (spec: AppSpec, knob: Knob): string | number => {
  const current = knobValue(spec, knob);
  const options: readonly (string | number)[] =
    knob === 'primary' || knob === 'accent' ? PRIMARIES : knob === 'font' ? FONT_OPTIONS : knob === 'proportion' ? PROPORTION_STEPS : KNOB_OPTIONS[knob];
  const i = options.indexOf(current as never);
  return options[(i + 1) % options.length]!;
};

export type Change = { path: string; before: TokenValue; after: TokenValue };

/** Turn one input to its next value and list every token that moved. */
export const experiment = (spec: AppSpec, knob: Knob, to: string | number = alternative(spec, knob)): { to: string | number; changes: Change[] } => {
  const before = flattenTokens(systemOf(spec));
  const after = flattenTokens(systemOf(withKnobs(spec, { [knob]: to })));
  const changes = Object.keys({ ...before, ...after })
    .filter((p) => before[p] !== after[p])
    .map((p) => ({ path: p, before: before[p] ?? '', after: after[p] ?? '' }));
  return { to, changes };
};

/** For each input: which components it reaches (through the tokens they read). Found by experiment, every option tried. */
export const knobReach = (spec: AppSpec): Record<Knob, string[]> => {
  const out = {} as Record<Knob, string[]>;
  for (const knob of KNOBS) {
    const moved = new Set<string>();
    const options: readonly (string | number)[] =
      knob === 'primary' || knob === 'accent' ? PRIMARIES.slice(0, 3) : knob === 'font' ? FONT_OPTIONS : knob === 'proportion' ? PROPORTION_STEPS : KNOB_OPTIONS[knob];
    for (const o of options) for (const c of experiment(spec, knob, o).changes) moved.add(c.path);
    out[knob] = COMPONENTS.filter((def) => tokensOf(def.id, Object.fromEntries([...moved].map((p) => [p, 0]))).length > 0).map((d) => d.id);
  }
  return out;
};

/**
 * Which genome rules a component's genes take part in, found by experiment:
 * try every option of every gene of the component in this genome and see
 * which rules change their verdict.
 */
export const rulesLinking = (genome: Genome, intent: DesignIntent, component: string): string[] => {
  const def = COMPONENTS.find((c) => c.id === component);
  if (!def) return [];
  const linked = new Set<string>();
  for (const [gene, options] of Object.entries(def.genes)) {
    const verdicts = options.map((o) => {
      const g = { ...genome, [component]: { ...genome[component], [gene]: o } };
      return GENOME_RULES.map((r) => r.check(g, intent) === null);
    });
    GENOME_RULES.forEach((r, i) => {
      if (new Set(verdicts.map((v) => v[i])).size > 1) linked.add(r.id);
    });
  }
  return [...linked];
};

/** For a gene: each option and the rules it would break with the rest of the genome as it is. */
export const geneOptions = (genome: Genome, intent: DesignIntent, component: string, gene: string): { option: string; breaks: string[] }[] => {
  const def = COMPONENTS.find((c) => c.id === component);
  return (def?.genes[gene] ?? []).map((option) => {
    const g = { ...genome, [component]: { ...genome[component], [gene]: option } };
    return { option, breaks: GENOME_RULES.filter((r) => r.check(g, intent) !== null).map((r) => r.id) };
  });
};

/** Everything about one component, for its library page. */
export const componentSheet = (spec: AppSpec, component: string) => {
  const system = systemOf(spec);
  const genome = completeGenome(spec.components, spec.tokens);
  return {
    def: COMPONENTS.find((c) => c.id === component)!,
    genes: genome[component] ?? {},
    tokens: tokensOf(component, flattenTokens(system)),
    proportions: measureProportions(system).filter((p) => p.component === component).map((p) => ({ ...p, def: PROPORTIONS.find((x) => x.id === p.id)! })),
    motion: (COMPONENT_MOTION[component] ?? []).map((role) => ({ role, ...system.ui.motion.roles[role] })),
    rules: rulesLinking(genome, spec.tokens, component),
  };
};

/** How different two libraries are (component genes, proportions, voice; navigation does not apply). */
export const libraryDistance = (a: AppSpec, b: AppSpec): number => {
  const p = phenotypeDistance(a, b, DESIGN_CATALOG);
  const intents = (['density', 'shape', 'elevation', 'typeRatio', 'motion', 'font'] as const).filter((k) => a.tokens[k] !== b.tokens[k]).length / 6;
  const colour = (a.brand.scheme !== b.brand.scheme ? 0.5 : 0) + (a.brand.primary !== b.brand.primary ? 0.5 : 0);
  return p.genome * 0.35 + p.proportions * 0.2 + intents * 0.25 + colour * 0.2;
};

export const seedFrom = (text: string): number => hashString(text);
