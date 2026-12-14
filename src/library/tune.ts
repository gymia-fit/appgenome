import { z } from 'zod';
import { checkGenome, COMPONENTS, componentDef, GENOME_RULES, type Genome } from '../engine/components';
import { typeFitFor } from '../engine/catalog';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import { systemFor, type DesignIntent } from '../engine/design-rules';
import { PLATFORMS, type DesignPlatform } from '../engine/platform';
import { genomeFor, specFor, systemForSpec } from '../engine/platform-spec';
import type { AppSpec } from '../engine/spec';
import {
  EMPTY_TUNING,
  isTunable,
  MAX_STEPS,
  pinGene,
  resolveTuning,
  stepProblems,
  stepSize,
  tokenAt,
  topOption,
  trendShares,
  TuneChangeSchema,
  type TuneChange,
  type Trends,
  type TuneScope,
  type Tuning,
} from '../engine/tuning';
import { flattenTokens, tokensOf } from './engine';

/**
 * Tuning, seen from one component: what dev mode's inspector shows when you
 * hover it and what `npm run tune -- describe` prints for a model. Every
 * change goes through `applyTuneChanges`, so the mouse and an AI share one
 * path and one set of checks.
 */

/** The platforms a scope covers for a brand. */
export const platformsOf = (spec: AppSpec, scope: TuneScope): DesignPlatform[] => (scope === 'all' ? [...(spec.brand.platforms ?? PLATFORMS)] : [scope]);

const intentOf = (spec: AppSpec, platform: DesignPlatform): DesignIntent => ({ ...spec.tokens, platform });

/** The spec as it draws with a tuning on one platform (AI changes previewed). */
const drawnWith = (spec: AppSpec, tuning: Tuning, platform: DesignPlatform): AppSpec => ({ ...specFor(spec, platform), tuning, tuningPreview: true });

const sameTarget = (a: TuneChange, b: TuneChange) =>
  a.scope === b.scope && a.op === b.op && (a.op === 'setGene' ? b.op === 'setGene' && a.component === b.component && a.gene === b.gene : b.op === 'tuneToken' && a.path === b.path);

/** A tuning with one more change; an earlier change to the same gene or token in the same scope is dropped (the file stays short). */
export const withChange = (tuning: Tuning, change: TuneChange): Tuning => ({ ...tuning, changes: [...tuning.changes.filter((c) => !sameTarget(c, change)), change] });

/** A tuning without the changes that match (undo a component, reset a token). */
export const withoutChanges = (tuning: Tuning, drop: (c: TuneChange) => boolean): Tuning => ({ ...tuning, changes: tuning.changes.filter((c) => !drop(c)) });

/** Why a change cannot apply to a brand, or null when it can. */
export const changeProblem = (spec: AppSpec, tuning: Tuning, change: TuneChange): string | null => {
  if (change.op === 'setGene') {
    const def = componentDef(change.component);
    if (!def) return `unknown component "${change.component}"`;
    if (!def.genes[change.gene]) return `${change.component} has no gene "${change.gene}" (it has ${Object.keys(def.genes).join(', ')})`;
    if (!def.genes[change.gene]!.includes(change.option)) return `${change.component}.${change.gene} has no option "${change.option}" (options: ${def.genes[change.gene]!.join(', ')})`;
    for (const p of platformsOf(spec, change.scope)) {
      const sp = drawnWith(spec, tuning, p);
      const held = resolveTuning(tuning, p, true).pins;
      if (!pinGene(genomeFor(sp), change.component, change.gene, change.option, intentOf(spec, p), held)) {
        return `${change.component}.${change.gene} = ${change.option} breaks ${breaksOf(genomeFor(sp), change.component, change.gene, change.option, intentOf(spec, p)).join(', ') || 'a rule'} on ${p}, even with its neighbours redrawn`;
      }
    }
    return null;
  }
  if (!isTunable(change.path)) return `${change.path} cannot be tuned: only lengths move (spacing, sizes, corners, layout widths)`;
  for (const p of platformsOf(spec, change.scope)) {
    const base = systemFor(spec.tokens, typeFitFor(DESIGN_CATALOG, spec.tokens.font), p);
    const steps = { ...resolveTuning(tuning, p, true).steps, [change.path]: change.steps };
    const problems = stepProblems(base, steps, spec.brand.scheme);
    if (problems.length) return `${change.path} ${change.steps > 0 ? '+' : ''}${change.steps} on ${p}: ${problems.join('; ')}`;
  }
  return null;
};

export type TuneResult = { tuning: Tuning; applied: TuneChange[]; rejected: { change: unknown; reason: string }[] };

/**
 * Applies changes in order to a tuning, for one brand. Each is schema-checked
 * and must keep every rule on every platform its scope covers; one that does
 * not is rejected with the reason, and the rest still apply. An AI's change
 * is stored `reviewed: false`.
 */
export const applyTuneChanges = (spec: AppSpec, base: Tuning | undefined, raw: readonly unknown[]): TuneResult => {
  let tuning = base ?? EMPTY_TUNING;
  const applied: TuneChange[] = [];
  const rejected: TuneResult['rejected'] = [];
  for (const item of raw) {
    const parsed = TuneChangeSchema.safeParse(item);
    if (!parsed.success) {
      rejected.push({ change: item, reason: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
      continue;
    }
    const change: TuneChange = parsed.data.by === 'ai' ? { ...parsed.data, reviewed: parsed.data.reviewed ?? false } : parsed.data;
    const problem = changeProblem(spec, tuning, change);
    if (problem) {
      rejected.push({ change: item, reason: problem });
      continue;
    }
    tuning = withChange(tuning, change);
    applied.push(change);
  }
  return { tuning, applied, rejected };
};

/** Marks AI changes reviewed (all, or the ones `pick` keeps). */
export const reviewChanges = (tuning: Tuning, pick: (c: TuneChange) => boolean = () => true): Tuning => ({
  ...tuning,
  changes: tuning.changes.map((c) => (c.by === 'ai' && c.reviewed !== true && pick(c) ? { ...c, reviewed: true } : c)),
});

/** The genome rules an option would break with the rest of the genome as it is. */
const breaksOf = (g: Genome, component: string, gene: string, option: string, intent: DesignIntent): string[] => {
  const next = { ...g, [component]: { ...(g[component] ?? {}), [gene]: option } };
  return GENOME_RULES.filter((r) => r.check(next, intent) !== null).map((r) => r.id);
};

export type OptionState = {
  option: string;
  /** Drawn now. */
  current: boolean;
  /** Fits as is: no rule breaks. */
  ok: boolean;
  /** Fits once a neighbour is redrawn (a link rule ties them). */
  regrows: boolean;
  /** Rules it breaks as the genome stands. */
  breaks: string[];
  /** Share of the domain's reference apps that use it, when trends are known. */
  trend?: number;
  /** Other platforms of the brand where it cannot hold (pin it for this platform only there). */
  blockedOn: DesignPlatform[];
};

export type GeneState = { gene: string; options: OptionState[]; pinned?: { scope: TuneScope; option: string; by: 'person' | 'ai'; reviewed?: boolean } };

export type TokenState = {
  path: string;
  /** Value drawn now (with the tuning). */
  value: number;
  /** Value the rules derived. */
  base: number;
  steps: number;
  step: number;
  /** Components that also read it: moving it moves them too. */
  sharedBy: string[];
  /** What one more step either way would break (null = fine). */
  up: string | null;
  down: string | null;
};

export type ComponentState = {
  id: string;
  label: string;
  platform: DesignPlatform;
  genes: GeneState[];
  tokens: TokenState[];
  /** Genes where the domain's trend differs from what is drawn: gene -> trend option and its share. */
  offTrend: { gene: string; option: string; share: number }[];
  /** Pins that cannot hold on this brand (another rule wins), with the change. */
  skipped: TuneChange[];
};

/** Which components read a token (by COMPONENT_TOKENS prefixes). */
const readersOf = (path: string, flat: Record<string, unknown>): string[] => {
  const one = { [path]: flat[path] as number };
  return COMPONENTS.filter((c) => tokensOf(c.id, one).length > 0).map((c) => c.id);
};

/** Everything the inspector shows for one component of one brand on one platform. */
export const inspectComponent = (spec: AppSpec, tuning: Tuning, component: string, platform: DesignPlatform): ComponentState | null => {
  const def = componentDef(component);
  if (!def) return null;
  const sp = drawnWith(spec, tuning, platform);
  const intent = intentOf(spec, platform);
  const genome = genomeFor(sp);
  const shares = trendShares(tuning.trends, platform);
  const live = tuning.changes.filter((c) => c.scope === 'all' || c.scope === platform);
  const held = resolveTuning(tuning, platform, true).pins;
  // The brand's other platforms, each with its own genome: an option may fit here and not there.
  const elsewhere = platformsOf(spec, 'all')
    .filter((p) => p !== platform)
    .map((p) => ({ p, genome: genomeFor(drawnWith(spec, tuning, p)), intent: intentOf(spec, p), held: resolveTuning(tuning, p, true).pins }));
  const genes: GeneState[] = Object.entries(def.genes).map(([gene, options]) => {
    const pin = [...live].reverse().find((c): c is Extract<TuneChange, { op: 'setGene' }> => c.op === 'setGene' && c.component === component && c.gene === gene);
    const trend = shares[`${component}.${gene}`];
    return {
      gene,
      options: options.map((option) => {
        const breaks = breaksOf(genome, component, gene, option, intent);
        const current = genome[component]?.[gene] === option;
        const ok = breaks.length === 0;
        const regrows = !ok && !!pinGene(genome, component, gene, option, intent, held);
        const blockedOn = elsewhere.filter((o) => o.genome[component]?.[gene] !== option && !pinGene(o.genome, component, gene, option, o.intent, o.held)).map((o) => o.p);
        return { option, current, ok, regrows, breaks, blockedOn, ...(trend ? { trend: trend[option] ?? 0 } : {}) };
      }),
      ...(pin ? { pinned: { scope: pin.scope, option: pin.option, by: pin.by, ...(pin.reviewed !== undefined ? { reviewed: pin.reviewed } : {}) } } : {}),
    };
  });
  const base = systemFor(spec.tokens, typeFitFor(DESIGN_CATALOG, spec.tokens.font), platform);
  const drawn = systemForSpec(sp, typeFitFor(DESIGN_CATALOG, spec.tokens.font));
  const steps = resolveTuning(tuning, platform, true).steps;
  const flat = flattenTokens(base);
  const tokens: TokenState[] = tokensOf(component, flat)
    .filter(([path, v]) => typeof v === 'number' && isTunable(path))
    .map(([path]) => {
      const b = tokenAt(base, path) as number;
      const n = steps[path] ?? 0;
      const probe = (to: number) => (Math.abs(to) > MAX_STEPS ? `at most ${MAX_STEPS} steps` : stepProblems(base, { ...steps, [path]: to }, spec.brand.scheme)[0] ?? null);
      return { path, value: tokenAt(drawn, path) as number, base: b, steps: n, step: stepSize(b), sharedBy: readersOf(path, flat).filter((c) => c !== component), up: probe(n + 1), down: probe(n - 1) };
    });
  const offTrend = genes.flatMap((g) => {
    const t = shares[`${component}.${g.gene}`];
    const top = t ? topOption(t) : null;
    return top && genome[component]?.[g.gene] !== top[0] ? [{ gene: g.gene, option: top[0], share: top[1] }] : [];
  });
  const skipped = live.filter((c) => c.op === 'setGene' && c.component === component && genome[component]?.[c.gene] !== c.option);
  return { id: component, label: def.label, platform, genes, tokens, offTrend, skipped };
};

/** mulberry32 for shuffles. */
const rand = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Shuffle one component: another combination of its genes that keeps every
 * rule (neighbours may be redrawn), as setGene changes. Null when the
 * component has no other valid look on this brand.
 */
export const shuffleComponent = (spec: AppSpec, tuning: Tuning, component: string, scope: TuneScope, platform: DesignPlatform, seed: number, by: 'person' | 'ai' = 'person'): TuneChange[] | null => {
  const def = componentDef(component);
  if (!def) return null;
  const sp = drawnWith(spec, tuning, platform);
  const intent = intentOf(spec, platform);
  const genome = genomeFor(sp);
  const held = resolveTuning(tuning, platform, true).pins;
  const entries = Object.entries(def.genes);
  const combos = entries.reduce<Record<string, string>[]>((acc, [gene, options]) => acc.flatMap((c) => options.map((o) => ({ ...c, [gene]: o }))), [{}]);
  const own = genome[component] ?? {};
  const others = combos.filter((c) => entries.some(([gene]) => c[gene] !== own[gene]));
  const r = rand(seed);
  const order = others.map((c) => [r(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  for (const combo of order) {
    let g: Genome | null = genome;
    for (const [gene, option] of Object.entries(combo)) {
      if (!g) break;
      if (g[component]?.[gene] !== option) g = pinGene(g, component, gene, option, intent, held);
    }
    if (g && checkGenome(g, intent).length === 0) {
      const changes: TuneChange[] = Object.entries(combo)
        .filter(([gene, option]) => own[gene] !== option)
        .map(([gene, option]) => ({ op: 'setGene', scope, component, gene, option, by, ...(by === 'ai' ? { reviewed: false } : {}) }));
      // A shuffle that only works on this platform is still checked for every platform its scope covers.
      const check = applyTuneChanges(spec, tuning, changes);
      if (check.rejected.length === 0) return changes;
    }
  }
  return null;
};

/* ------------------------------ Trends ------------------------------ */

/**
 * One reference app a person or a model looked at: which option of each gene
 * its screens use. A model reading screenshots writes these `by: 'ai'`,
 * `reviewed: false`; only reviewed references count until a person checks them.
 */
export const TrendReferenceSchema = z.object({
  app: z.string().min(1),
  platform: z.enum(PLATFORMS),
  /** Where it was seen: a store listing, a screenshot, a site. */
  source: z.string().min(1),
  /** When it was seen (YYYY-MM-DD). */
  seen: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  genes: z.record(z.string(), z.record(z.string(), z.string())),
  by: z.enum(['person', 'ai']).default('person'),
  reviewed: z.boolean().optional(),
  note: z.string().max(300).optional(),
});
export type TrendReference = z.infer<typeof TrendReferenceSchema>;

export const TrendSourceSchema = z.object({
  domain: z.string(),
  strength: z.number().min(0).max(1).default(0.5),
  references: z.array(TrendReferenceSchema).default([]),
});
export type TrendSource = z.infer<typeof TrendSourceSchema>;

/** Problems in a trend source: unknown components, genes or options. */
export const trendSourceProblems = (source: TrendSource): string[] =>
  source.references.flatMap((r) =>
    Object.entries(r.genes).flatMap(([component, genes]) => {
      const def = componentDef(component);
      if (!def) return [`${r.app}: unknown component "${component}"`];
      return Object.entries(genes).flatMap(([gene, option]) =>
        !def.genes[gene] ? [`${r.app}: ${component} has no gene "${gene}"`] : !def.genes[gene]!.includes(option) ? [`${r.app}: ${component}.${gene} has no option "${option}"`] : [],
      );
    }),
  );

/** Shares per gene from the references: all platforms together, and each platform on its own. */
export const buildTrends = (source: TrendSource, unreviewed = false): Trends => {
  const counted = source.references.filter((r) => unreviewed || r.by === 'person' || r.reviewed === true);
  const sharesOf = (refs: readonly TrendReference[]) => {
    const tally = new Map<string, Map<string, number>>();
    for (const r of refs)
      for (const [component, genes] of Object.entries(r.genes))
        for (const [gene, option] of Object.entries(genes)) {
          const key = `${component}.${gene}`;
          const t = tally.get(key) ?? new Map<string, number>();
          t.set(option, (t.get(option) ?? 0) + 1);
          tally.set(key, t);
        }
    return Object.fromEntries(
      [...tally].sort(([a], [b]) => a.localeCompare(b)).map(([key, t]) => {
        const total = [...t.values()].reduce((s, n) => s + n, 0);
        return [key, Object.fromEntries([...t].sort((a, b) => b[1] - a[1]).map(([o, n]) => [o, Math.round((n / total) * 100) / 100]))];
      }),
    );
  };
  const genes: Trends['genes'] = { all: sharesOf(counted) };
  for (const p of PLATFORMS) {
    const refs = counted.filter((r) => r.platform === p);
    if (refs.length) genes[p] = sharesOf(refs);
  }
  return { domain: source.domain, strength: source.strength, genes };
};

/** The whole brand as plain JSON for a model: per component its genes (with what each option breaks), tunable tokens and trend gaps. */
export const describeForAi = (spec: AppSpec, tuning: Tuning, platform: DesignPlatform, only?: readonly string[]) =>
  COMPONENTS.filter((c) => !only || only.includes(c.id)).map((c) => {
    const s = inspectComponent(spec, tuning, c.id, platform)!;
    return {
      component: s.id,
      label: s.label,
      genes: Object.fromEntries(
        s.genes.map((g) => [
          g.gene,
          {
            drawn: g.options.find((o) => o.current)?.option,
            options: g.options.map((o) => ({ option: o.option, ...(o.ok ? {} : o.regrows ? { needs: 'neighbours redrawn' } : { breaks: o.breaks }), ...(o.trend !== undefined ? { trend: o.trend } : {}) })),
            ...(g.pinned ? { pinned: g.pinned } : {}),
          },
        ]),
      ),
      tokens: s.tokens.map((t) => ({ path: t.path, value: t.value, steps: t.steps, step: t.step, sharedBy: t.sharedBy.length, ...(t.up ? { upBlocked: t.up } : {}), ...(t.down ? { downBlocked: t.down } : {}) })),
      ...(s.offTrend.length ? { offTrend: s.offTrend } : {}),
    };
  });
