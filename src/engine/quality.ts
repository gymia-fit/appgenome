import { BRAND_FIT, completeGenome } from './components';
import { CONTRAST_RULES, contrastRatio } from './color';
import { measureProportions } from './anatomy';
import { featureOn, findIntent, findNav, typeFitFor, type Catalog } from './catalog';
import { systemForSpec } from './platform-spec';
import { tapDistances } from './plan';
import type { AppSpec } from './spec';
import { hasErrors, validateSpec } from './validate';

/**
 * How close an app is to its own ideal, 0..1. Fluctuating asymmetry in a body
 * (small random left-right differences) tells how well development went;
 * here the "asymmetries" are the small things that pass the gate but cost
 * members something. Viability is a gate, not a score: an app with any error
 * scores 0. Used to pick among candidates: the most different one that stays
 * above a floor.
 */
export type Quality = {
  /** Few style warnings. */
  clean: number;
  /** Contrast margin above the WCAG minimum, not just a pass. */
  contrast: number;
  /** Components agree with the brand's design intents (coherence). */
  coherence: number;
  /** Core journeys shorter than their limit. */
  reach: number;
  /** Destinations visible rather than behind a hub or More. */
  visibility: number;
  /** Component proportions near the centre of their ranges (anatomy.ts). */
  proportion: number;
  score: number;
};

const WEIGHTS = { clean: 0.2, contrast: 0.15, coherence: 0.15, reach: 0.2, visibility: 0.1, proportion: 0.2 } as const;
/** A warning costs this much of `clean`. */
const WARNING_COST = 0.15;
/** Contrast this far above the minimum (as a ratio of it) counts as full margin. */
const CONTRAST_HEADROOM = 0.5;
/** A navigation's hidden cost at which visibility reaches 0. */
const HIDDEN_FLOOR = 0.2;

const clamp = (x: number) => Math.min(1, Math.max(0, x));

export const qualityOf = (spec: AppSpec, catalog: Catalog): Quality => {
  const issues = validateSpec(spec, catalog);
  if (hasErrors(issues)) return { clean: 0, contrast: 0, coherence: 0, reach: 0, visibility: 0, proportion: 0, score: 0 };

  const clean = clamp(1 - issues.filter((i) => i.level === 'warning').length * WARNING_COST);

  const c = spec.tokens.colors;
  const margins = CONTRAST_RULES.map((r) => clamp((contrastRatio(c[r.fg], c[r.bg]) / r.min - 1) / CONTRAST_HEADROOM));
  const contrast = margins.reduce((s, m) => s + m, 0) / margins.length;

  const genome = completeGenome(spec.components, spec.tokens);
  let fits = 0;
  let genes = 0;
  for (const [component, byGene] of Object.entries(BRAND_FIT)) {
    for (const [gene, fit] of Object.entries(byGene)) {
      genes += 1;
      if (genome[component]?.[gene] === fit(spec.tokens)) fits += 1;
    }
  }
  const coherence = genes === 0 ? 1 : fits / genes;

  const journeys = (catalog.plan?.journeys ?? []).filter(
    (j) => j.from !== '*' && featureOn(spec.brand.features, findIntent(catalog, j.to)?.requiresFeature),
  );
  const ease = journeys.map((j) => {
    const taps = tapDistances(catalog, spec, j.from).get(j.to) ?? Infinity;
    return clamp(1 - (taps - 1) / j.maxTaps);
  });
  const reach = ease.length === 0 ? 1 : ease.reduce((s, e) => s + e, 0) / ease.length;

  const visibility = clamp(1 - (findNav(catalog, spec.navigation.archetype)?.hiddenCost ?? 0) / HIDDEN_FLOOR);

  const beauty = measureProportions(systemForSpec(spec, typeFitFor(catalog, spec.tokens.font))).map((r) => r.beauty);
  const proportion = beauty.reduce((s, b) => s + b, 0) / Math.max(1, beauty.length);

  const parts = { clean, contrast, coherence, reach, visibility, proportion };
  const score = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((s, k) => s + parts[k] * WEIGHTS[k], 0);
  return { ...parts, score };
};
