import { completeGenome } from './components';
import { screensFor, type Catalog } from './catalog';
import type { AppSpec } from './spec';

/**
 * How different two apps look and behave, layer by layer, each 0 (same) .. 1.
 * Like telling two faces apart: the plan is shared (eyes above nose), so only
 * the parts that can vary are counted. An intent with one archetype in the
 * catalog is a conserved organ and adds nothing to the denominator.
 */
export type Phenotype = {
  /** Navigation model, destinations, and the archetype of every intent that has a choice. */
  structure: number;
  /** Which blocks each screen shows and in what order. */
  blocks: number;
  /** Share of component genes that differ. */
  genome: number;
  /** Design intents and spacing scale. */
  proportions: number;
  /** Font, tone, light or dark. */
  voice: number;
  total: number;
};

export const PHENOTYPE_WEIGHTS: Readonly<Record<Exclude<keyof Phenotype, 'total'>, number>> = {
  structure: 0.3,
  blocks: 0.2,
  genome: 0.25,
  proportions: 0.15,
  voice: 0.1,
};

const jaccard = <T>(a: readonly T[], b: readonly T[]): number => {
  const sa = new Set(a);
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : 1 - b.filter((x) => sa.has(x)).length / union;
};

/** Order difference over shared items: share of pairs ranked the other way (Kendall). */
const rankDistance = <T>(a: readonly T[], b: readonly T[]): number => {
  const shared = a.filter((x) => b.includes(x));
  let pairs = 0;
  let flipped = 0;
  for (let i = 0; i < shared.length; i += 1) {
    for (let j = i + 1; j < shared.length; j += 1) {
      pairs += 1;
      if (b.indexOf(shared[i]!) > b.indexOf(shared[j]!)) flipped += 1;
    }
  }
  return pairs === 0 ? 0 : flipped / pairs;
};

const structure = (a: AppSpec, b: AppSpec, catalog: Catalog): number => {
  let diff = (a.navigation.archetype === b.navigation.archetype ? 0 : 2) + jaccard(a.navigation.destinations, b.navigation.destinations) + rankDistance(a.navigation.destinations, b.navigation.destinations);
  let total = 4;
  for (const intent of new Set([...Object.keys(a.screens), ...Object.keys(b.screens)])) {
    if (screensFor(catalog, intent).length < 2) continue;
    total += 1;
    if (a.screens[intent]?.archetype !== b.screens[intent]?.archetype) diff += 1;
  }
  return diff / total;
};

const blocks = (a: AppSpec, b: AppSpec): number => {
  const intents = [...new Set([...Object.keys(a.screens), ...Object.keys(b.screens)])].filter(
    (i) => (a.screens[i]?.blocks.length ?? 0) + (b.screens[i]?.blocks.length ?? 0) > 0,
  );
  if (intents.length === 0) return 0;
  const per = intents.map((i) => {
    const x = a.screens[i];
    const y = b.screens[i];
    if (!x || !y || x.archetype !== y.archetype) return 1;
    return (jaccard(x.blocks, y.blocks) + rankDistance(x.blocks, y.blocks)) / 2;
  });
  return per.reduce((s, d) => s + d, 0) / per.length;
};

const genome = (a: AppSpec, b: AppSpec): number => {
  const ga = completeGenome(a.components, a.tokens);
  const gb = completeGenome(b.components, b.tokens);
  let genes = 0;
  let diff = 0;
  for (const [component, values] of Object.entries(ga)) {
    for (const [gene, value] of Object.entries(values)) {
      genes += 1;
      if (gb[component]?.[gene] !== value) diff += 1;
    }
  }
  return genes === 0 ? 0 : diff / genes;
};

const proportions = (a: AppSpec, b: AppSpec): number => {
  const keys = ['density', 'shape', 'elevation', 'typeRatio', 'motion'] as const;
  const discrete = keys.filter((k) => a.tokens[k] !== b.tokens[k]).length;
  // Spacing scale: the full allowed range (0.9..1.12) counts as one whole intent.
  const scale = Math.min(1, Math.abs((a.tokens.proportion ?? 1) - (b.tokens.proportion ?? 1)) / 0.22);
  return (discrete + scale) / (keys.length + 1);
};

const voice = (a: AppSpec, b: AppSpec): number =>
  [a.tokens.font !== b.tokens.font, a.copy.tone !== b.copy.tone, a.brand.scheme !== b.brand.scheme].filter(Boolean).length / 3;

export const phenotypeDistance = (a: AppSpec, b: AppSpec, catalog: Catalog): Phenotype => {
  const parts = { structure: structure(a, b, catalog), blocks: blocks(a, b), genome: genome(a, b), proportions: proportions(a, b), voice: voice(a, b) };
  const total = (Object.keys(parts) as (keyof typeof parts)[]).reduce((s, k) => s + parts[k] * PHENOTYPE_WEIGHTS[k], 0);
  return { ...parts, total };
};
