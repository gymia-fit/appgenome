import { z } from 'zod';
import { checkGenome, GENE_GROUPS, completeGenome, componentDef, type Genome } from './components';
import { checkDesignRules, type DesignIntent, type DesignSystem } from './design-rules';
import { PLATFORMS, type DesignPlatform } from './platform';
import { hashString } from './vector';

/**
 * Tuning: changes a person (in dev mode) or an AI (through `npm run tune`) made
 * by eye, on top of what the engine drew. Two kinds:
 *
 *  - setGene pins one gene of one component (`page-index.pager = links`).
 *    A pin never breaks a rule: the inspector only offers options that keep
 *    every genome rule, and a pin that would break one for a brand (a pill
 *    library default on a sharp brand) is skipped for that brand.
 *  - tuneToken moves one derived size a few grid steps (`ui.layout.sidebar +2`).
 *    Only lengths move, on the 4 pt grid, and a step that breaks a design rule
 *    (touch area, proportions, spacing order) is refused.
 *
 * Each change has a scope: `all`, or one platform (iOS, Android, web), and
 * platform changes win over `all`. A tuning is a list of changes, so it is
 * readable, diffable and easy for a model to write; the last change to a gene
 * or token wins. Changes an AI wrote stay `reviewed: false`, and are drawn only
 * in dev mode until a person approves them (`npm run tune -- review`).
 *
 * Trends lean the genome toward what a domain's apps commonly do (engine
 * trends: a share per option); the brand's colours, font and intents never
 * move, the rules still decide, and pins win over trends.
 */

export const TUNE_SCOPES = ['all', ...PLATFORMS] as const;
export type TuneScope = (typeof TUNE_SCOPES)[number];

/** Grid a token step moves on. Wide layout widths move four grid steps at a time. */
export const TUNE_GRID = 4;
const WIDE = 160;
/** At most this many steps either way: tuning polishes a design, it does not replace the rules. */
export const MAX_STEPS = 6;

/** The derived lengths tuning may move. Type sizes, colours, motion and opacities are the rules' alone. */
export const TUNABLE_PREFIXES = [
  'ui.space.',
  'ui.layout.phone',
  'ui.layout.readable',
  'ui.layout.maxContent',
  'ui.layout.column',
  'ui.layout.sidebar',
  'ui.column.',
  'ui.icon.',
  'ui.avatar.',
  'ui.leading',
  'ui.hit',
  'ui.fab',
  'ui.topBar',
  'ui.track.',
  'ui.dot',
  'ui.shelf.peek',
  'size.',
  'radius.sm',
  'radius.md',
  'radius.lg',
  'radius.xl',
  'inset',
] as const;

const scope = z.enum(TUNE_SCOPES).default('all');
const author = z.enum(['person', 'ai']).default('person');
const note = z.string().max(200).optional();

export const TuneChangeSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('setGene'), scope, component: z.string(), gene: z.string(), option: z.string(), by: author, reviewed: z.boolean().optional(), note }),
  z.object({ op: z.literal('tuneToken'), scope, path: z.string(), steps: z.number().int().min(-MAX_STEPS).max(MAX_STEPS), by: author, reviewed: z.boolean().optional(), note }),
]);
export type TuneChange = z.infer<typeof TuneChangeSchema>;
export type TuneChangeInput = z.input<typeof TuneChangeSchema>;

/** A domain's trends: for a component gene, the share of reference apps using each option. */
export const TrendsSchema = z.object({
  domain: z.string(),
  /** 0 to 1: how hard the genome leans. 0 = off; 1 = every gene not already on trend moves when the rules allow. */
  strength: z.number().min(0).max(1).default(0.5),
  /** scope -> `component.gene` -> option -> share (0 to 1). Built from `references` by `npm run tune -- trends build`. */
  genes: z.record(z.enum(TUNE_SCOPES), z.record(z.string(), z.record(z.string(), z.number().min(0).max(1)))).default({}),
});
export type Trends = z.infer<typeof TrendsSchema>;

export const TuningSchema = z.object({
  version: z.literal(1).default(1),
  changes: z.array(TuneChangeSchema).default([]),
  trends: TrendsSchema.optional(),
});
export type Tuning = z.infer<typeof TuningSchema>;

export const EMPTY_TUNING: Tuning = { version: 1, changes: [] };

/** Reads a tuning file; throws with the first problem. */
export const parseTuning = (raw: unknown): Tuning => TuningSchema.parse(raw ?? {});

/** Library defaults first, then the app's own changes (they win), then trends (the app's over the library's). */
export const mergeTuning = (...parts: readonly (Tuning | undefined | null)[]): Tuning => {
  const given = parts.filter((p): p is Tuning => !!p);
  const trends = [...given].reverse().find((p) => p.trends)?.trends;
  return { version: 1, changes: given.flatMap((p) => p.changes), ...(trends ? { trends } : {}) };
};

/** Whether a change is drawn: a person's always, an AI's once reviewed (or in dev mode, to preview it). */
export const isLive = (c: TuneChange, unreviewed = false): boolean => unreviewed || c.by === 'person' || c.reviewed === true;

const inScope = (c: TuneChange, platform: DesignPlatform | undefined) => c.scope === 'all' || c.scope === platform;
/** `all` first, the platform's own after it, so they win. */
const ordered = (changes: readonly TuneChange[], platform: DesignPlatform | undefined) => [
  ...changes.filter((c) => c.scope === 'all'),
  ...changes.filter((c) => c.scope !== 'all' && c.scope === platform),
];

export type Resolved = { pins: Genome; steps: Record<string, number> };

/** The pins and token steps a tuning holds for one platform (last change wins). */
export const resolveTuning = (tuning: Tuning | undefined, platform: DesignPlatform | undefined, unreviewed = false): Resolved => {
  const pins: Genome = {};
  const steps: Record<string, number> = {};
  for (const c of ordered((tuning?.changes ?? []).filter((x) => inScope(x, platform) && isLive(x, unreviewed)), platform)) {
    if (c.op === 'setGene') pins[c.component] = { ...(pins[c.component] ?? {}), [c.gene]: c.option };
    else if (c.steps === 0) delete steps[c.path];
    else steps[c.path] = c.steps;
  }
  return { pins, steps };
};

/* ------------------------------ Genes ------------------------------ */

const isOption = (component: string, gene: string, option: string) => componentDef(component)?.genes[gene]?.includes(option) ?? false;

const withGene = (g: Genome, component: string, gene: string, option: string): Genome => ({ ...g, [component]: { ...(g[component] ?? {}), [gene]: option } });

/** A gene set without breaking a rule: directly, or by regrowing one other component around it. Null when neither holds. */
export const pinGene = (g: Genome, component: string, gene: string, option: string, intent: DesignIntent, held: Genome = {}): Genome | null => {
  if (!isOption(component, gene, option)) return null;
  const direct = withGene(g, component, gene, option);
  if (checkGenome(direct, intent).length === 0) return direct;
  // A link rule ties it to another component: let that one (never a pinned one) regrow.
  for (const def of GENE_GROUPS) {
    if (def.id === component || held[def.id]) continue;
    const kept: Genome = { ...direct };
    delete kept[def.id];
    const grown = completeGenome(kept, intent);
    if (grown[component]?.[gene] === option && checkGenome(grown, intent).length === 0) return grown;
  }
  return null;
};

export type PinOutcome = { genome: Genome; skipped: { component: string; gene: string; option: string }[] };

/** Applies pins in order; a pin that cannot hold on this brand is skipped (and reported). */
export const applyPins = (g: Genome, pins: Genome, intent: DesignIntent): PinOutcome => {
  let genome = g;
  const held: Genome = {};
  const skipped: PinOutcome['skipped'] = [];
  for (const [component, genes] of Object.entries(pins)) {
    for (const [gene, option] of Object.entries(genes)) {
      if (genome[component]?.[gene] === option) {
        held[component] = { ...(held[component] ?? {}), [gene]: option };
        continue;
      }
      const next = pinGene(genome, component, gene, option, intent, held);
      if (next) {
        genome = next;
        held[component] = { ...(held[component] ?? {}), [gene]: option };
      } else skipped.push({ component, gene, option });
    }
  }
  return { genome, skipped };
};

/** mulberry32, seeded per gene, so a brand's lean toward a trend is stable. */
const draw = (seed: number): number => {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The trend shares for one platform: the platform's own over `all`. */
export const trendShares = (trends: Trends | undefined, platform: DesignPlatform | undefined): Record<string, Record<string, number>> => ({
  ...(trends?.genes.all ?? {}),
  ...(platform ? (trends?.genes[platform] ?? {}) : {}),
});

/** The option most reference apps use for a gene, with its share. */
export const topOption = (shares: Readonly<Record<string, number>>): [string, number] | null =>
  Object.entries(shares).reduce<[string, number] | null>((best, [o, s]) => (!best || s > best[1] ? [o, s] : best), null);

/**
 * Leans a genome toward a domain's trends. For each gene the trends know, the
 * more the top option leads the brand's own (share difference x strength), the
 * likelier the gene moves to it; a move that breaks a rule is not made. Seeded
 * by the brand, so the same brand always lands on the same genome.
 */
export const leanToTrends = (g: Genome, trends: Trends | undefined, intent: DesignIntent, platform: DesignPlatform | undefined, seed: number): Genome => {
  if (!trends || trends.strength <= 0) return g;
  let genome = g;
  for (const [key, shares] of Object.entries(trendShares(trends, platform))) {
    const [component, gene] = key.split('.') as [string, string];
    const top = topOption(shares);
    const own = genome[component]?.[gene];
    if (!top || own === undefined || own === top[0] || !isOption(component, gene, top[0])) continue;
    const lead = top[1] - (shares[own] ?? 0);
    if (draw((seed ^ hashString(key)) >>> 0) >= trends.strength * lead) continue;
    const next = withGene(genome, component, gene, top[0]);
    if (checkGenome(next, intent).length === 0) genome = next;
  }
  return genome;
};

/** How far a genome sits from its domain's trends, per gene: the share of reference apps doing something else (0 = on trend). */
export const trendDistance = (g: Genome, trends: Trends | undefined, platform: DesignPlatform | undefined): Record<string, number> =>
  Object.fromEntries(
    Object.entries(trendShares(trends, platform)).map(([key, shares]) => {
      const [component, gene] = key.split('.') as [string, string];
      const top = topOption(shares);
      const own = g[component]?.[gene];
      return [key, top ? Math.max(0, top[1] - (own !== undefined ? (shares[own] ?? 0) : 0)) : 0];
    }),
  );

/* ------------------------------ Tokens ------------------------------ */

const segments = (path: string) => path.split('.');

export const tokenAt = (system: DesignSystem, path: string): unknown =>
  segments(path).reduce<unknown>((at, k) => (at && typeof at === 'object' ? (at as Record<string, unknown>)[k] : undefined), system);

const setAt = <T,>(root: T, keys: readonly string[], value: number): T => {
  if (keys.length === 0) return value as unknown as T;
  const [k, ...rest] = keys as [string, ...string[]];
  const node = root as unknown as Record<string, unknown>;
  const copy = Array.isArray(node) ? [...node] : { ...node };
  (copy as Record<string, unknown>)[k] = setAt(node[k], rest, value);
  return copy as unknown as T;
};

export const isTunable = (path: string): boolean => TUNABLE_PREFIXES.some((p) => (p.endsWith('.') ? path.startsWith(p) : path === p));

/** The size of one step for a token: one grid step, four for a wide layout width. */
export const stepSize = (base: number): number => (base >= WIDE ? TUNE_GRID * 4 : TUNE_GRID);

/** A design system with token steps applied (each on the grid, never below zero). Unknown or untunable paths are left alone. */
export const tuneSystem = (system: DesignSystem, steps: Readonly<Record<string, number>>): DesignSystem => {
  let out = system;
  for (const [path, n] of Object.entries(steps)) {
    const base = tokenAt(system, path);
    if (!isTunable(path) || typeof base !== 'number' || n === 0) continue;
    out = setAt(out, segments(path), Math.max(0, base + n * stepSize(base)));
  }
  return out;
};

/** The design rules a set of steps would newly break (empty = the steps are allowed). */
export const stepProblems = (system: DesignSystem, steps: Readonly<Record<string, number>>, scheme: 'light' | 'dark'): string[] => {
  const before = new Set(checkDesignRules(system, scheme).filter((v) => v.level === 'error').map((v) => v.rule));
  for (const [path, n] of Object.entries(steps)) {
    if (!isTunable(path)) return [`${path} cannot be tuned: only lengths (${TUNABLE_PREFIXES.join(', ')}) move`];
    if (Math.abs(n) > MAX_STEPS) return [`${path}: at most ${MAX_STEPS} steps either way`];
    if (typeof tokenAt(system, path) !== 'number') return [`${path} is not a size in this design system`];
  }
  return checkDesignRules(tuneSystem(system, steps), scheme)
    .filter((v) => v.level === 'error' && !before.has(v.rule))
    .map((v) => v.message);
};

/** Every tunable token in a system, with its value: what the inspector and `npm run tune -- describe` list. */
export const tunableTokens = (system: DesignSystem): [string, number][] => {
  const out: [string, number][] = [];
  const walk = (node: unknown, path: string) => {
    if (typeof node === 'number') {
      if (isTunable(path)) out.push([path, node]);
    } else if (node && typeof node === 'object' && !Array.isArray(node)) {
      for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
    }
  };
  walk(system, '');
  return out;
};
