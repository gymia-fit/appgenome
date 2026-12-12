import { featureOn, findScreen, type Catalog } from './catalog';
import type { Genome } from './components';
import { generateSpec } from './generate';
import type { AppSpec, BrandInputDraft, Lock } from './spec';
import { hashString, mix, seededRandom } from './vector';
import { hasErrors, validateSpec } from './validate';

/**
 * Recombination: a child app takes each module whole from one parent or the
 * other, the way a child takes each chromosome segment from one parent. Modules
 * are units that only work together: a navigation model with its destinations,
 * a screen archetype with its block order, a component with all its genes.
 * The child's style vector is a blend of its parents'. Development then runs as
 * for any app: the chosen modules go in as locks, generateSpec fills the rest
 * and regrows genes that no longer fit, and the validator (body plan included)
 * decides. A child that cannot live is not born: the next seed is tried.
 *
 * Use: "an app like these two", or sibling gyms of one franchise.
 */
export type ChildInput = Omit<BrandInputDraft, 'vector'> & { vector?: BrandInputDraft['vector'] };

const ATTEMPTS = 24;

export const breedSpecs = (a: AppSpec, b: AppSpec, child: ChildInput, catalog: Catalog): AppSpec => {
  const baseSeed = child.seed ?? hashString(`${a.brand.id}x${b.brand.id}:${child.id}`);
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const random = seededRandom((baseSeed + attempt * 7919) >>> 0);
    const pick = (): AppSpec => (random() < 0.5 ? a : b);
    const vector = child.vector ?? mix(a.brand.vector, b.brand.vector, 0.3 + random() * 0.4);
    const features = child.features ?? a.brand.features;

    const navParent = pick();
    const fontParent = pick();
    const toneParent = pick();
    const designParent = pick();
    const locks: Lock[] = ['navigation', 'destinations', 'font', 'tone', 'design'];
    const screens: AppSpec['screens'] = {};
    for (const intent of new Set([...Object.keys(a.screens), ...Object.keys(b.screens)])) {
      const from = pick();
      const screen = from.screens[intent] ?? (from === a ? b : a).screens[intent];
      const archetype = screen ? findScreen(catalog, screen.archetype) : undefined;
      if (!screen || !archetype || !featureOn(features, archetype.requiresFeature)) continue;
      screens[intent] = screen;
      locks.push(`screen:${intent}`, `blocks:${intent}`);
    }
    const components: Genome = {};
    for (const id of new Set([...Object.keys(a.components ?? {}), ...Object.keys(b.components ?? {})])) {
      const genes = pick().components?.[id] ?? a.components?.[id] ?? b.components?.[id];
      if (genes) components[id] = genes;
    }

    // The mosaic is not an app yet: it only carries the inherited modules into development.
    const mosaic: AppSpec = {
      ...a,
      navigation: navParent.navigation,
      screens,
      tokens: {
        ...a.tokens,
        font: fontParent.tokens.font,
        density: designParent.tokens.density,
        shape: designParent.tokens.shape,
        elevation: designParent.tokens.elevation,
        typeRatio: designParent.tokens.typeRatio,
        motion: designParent.tokens.motion,
        proportion: ((a.tokens.proportion ?? 1) + (b.tokens.proportion ?? 1)) / 2,
      },
      copy: { tone: toneParent.copy.tone },
      components,
      locks,
    };
    const draft: BrandInputDraft = { ...child, vector, features, seed: (baseSeed + attempt) >>> 0 };
    const spec = { ...generateSpec(draft, catalog, { previous: mosaic }), locks: [] };
    if (!hasErrors(validateSpec(spec, catalog))) return spec;
  }
  throw new Error(`no viable child of ${a.brand.id} and ${b.brand.id}`);
};
