import { checkGenome, completeGenome, platformGenome, type Genome } from './components';
import { systemFor, type DesignSystem, type TypeFit } from './design-rules';
import { PLATFORMS, type DesignPlatform } from './platform';
import type { AppSpec } from './spec';
import { applyPins, leanToTrends, resolveTuning, tuneSystem } from './tuning';

/**
 * A spec's genome per platform. `components` is the brand's own genome, made
 * without a platform; `platforms` holds the one per platform that createBrand
 * and brandFromJson store; `platform` says which one to draw. A spec without
 * stored platform genomes (or with one its tokens have since outgrown) gets
 * it derived on the spot: the same brand and platform always give the same one.
 */

/** Every platform's genome for a spec, from its own genome; pins are kept wherever a platform's rules allow them. */
export const withPlatforms = (spec: AppSpec, pins?: Genome): AppSpec => {
  const base = completeGenome(spec.components, spec.tokens);
  // Only the platforms the brand ships on (brand.json platforms); all three when it names none.
  const targets = spec.brand.platforms ?? PLATFORMS;
  const platforms = Object.fromEntries(targets.map((p) => [p, platformGenome(base, spec.tokens, p, pins)])) as Partial<Record<DesignPlatform, Genome>>;
  return { ...spec, components: base, platforms };
};

/** The spec drawn for one platform: the same brand, its genome for that platform. */
export const specFor = (spec: AppSpec, platform: DesignPlatform): AppSpec => (spec.platform === platform ? spec : { ...spec, platform });

/** The genome the engine draws, before tuning: the platform's, or the brand's own when the spec names no platform. */
export const drawnGenome = (spec: AppSpec): Genome => {
  const p = spec.platform;
  if (!p) return completeGenome(spec.components, spec.tokens);
  const stored = spec.platforms?.[p];
  const intent = { ...spec.tokens, platform: p };
  if (stored && checkGenome(stored, intent).length === 0) return stored;
  return platformGenome(completeGenome(spec.components, spec.tokens), spec.tokens, p);
};

/**
 * The genome a spec is drawn with: the engine's, leaned toward the domain's
 * trends, then the tuning's pins on top (engine/tuning.ts). Every step keeps every rule.
 */
export const genomeFor = (spec: AppSpec): Genome => {
  const drawn = drawnGenome(spec);
  if (!spec.tuning) return drawn;
  const intent = { ...spec.tokens, ...(spec.platform ? { platform: spec.platform } : {}) };
  const leaned = leanToTrends(drawn, spec.tuning.trends, intent, spec.platform, spec.brand.seed);
  return applyPins(leaned, resolveTuning(spec.tuning, spec.platform, spec.tuningPreview).pins, intent).genome;
};

/** The design system a spec is drawn with: derived by the rules, then the tuning's token steps. */
export const systemForSpec = (spec: AppSpec, fit?: TypeFit): DesignSystem => {
  const system = systemFor(spec.tokens, fit, spec.platform);
  const steps = resolveTuning(spec.tuning, spec.platform, spec.tuningPreview).steps;
  return Object.keys(steps).length ? tuneSystem(system, steps) : system;
};
