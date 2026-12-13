import { checkGenome, completeGenome, platformGenome, type Genome } from './components';
import { PLATFORMS, type DesignPlatform } from './platform';
import type { AppSpec } from './spec';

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

/** The genome a spec is drawn with: its platform's, or its own when it names no platform. */
export const genomeFor = (spec: AppSpec): Genome => {
  const p = spec.platform;
  if (!p) return completeGenome(spec.components, spec.tokens);
  const stored = spec.platforms?.[p];
  const intent = { ...spec.tokens, platform: p };
  if (stored && checkGenome(stored, intent).length === 0) return stored;
  return platformGenome(completeGenome(spec.components, spec.tokens), spec.tokens, p);
};
