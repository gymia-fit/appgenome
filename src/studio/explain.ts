import { findFont, findIntent, findNav, findScreen, type Catalog, findProfile } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { STYLE_DIMS, type StyleDim, type StyleVector } from '../engine/vector';

/**
 * Plain-language reasons for what the generator chose. Computed from the same
 * numbers the generator used, so the explanation cannot drift from the code:
 * a choice "fits" the brand on the dimensions where both sit on the same side
 * of neutral, and the strongest of those are named.
 */

export const DIM_LABEL: Record<StyleDim, string> = {
  energy: 'energetic',
  calm: 'calm',
  warmth: 'warm',
  minimalism: 'minimal',
  density: 'information-dense',
  community: 'social',
  premium: 'premium',
  playfulness: 'playful',
};

export const DIM_NAME: Record<StyleDim, string> = {
  energy: 'Energy',
  calm: 'Calm',
  warmth: 'Warmth',
  minimalism: 'Minimalism',
  density: 'Density',
  community: 'Community',
  premium: 'Premium',
  playfulness: 'Playfulness',
};

/** Dimensions where brand and option agree, strongest first. */
export const sharedTraits = (brand: StyleVector, option: StyleVector, limit = 2): StyleDim[] =>
  STYLE_DIMS.map((dim) => ({ dim, score: (brand[dim] - 0.5) * (option[dim] - 0.5) }))
    .filter((d) => d.score > 0.01)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((d) => d.dim);

const describe = (brand: StyleVector, dims: StyleDim[]): string =>
  dims.length === 0
    ? 'closest neutral match'
    : `fits the brand: ${dims.map((d) => `${brand[d] >= 0.5 ? '' : 'not '}${DIM_LABEL[d]}`).join(', ')}`;

export type Choice = { label: string; value: string; why: string };

export const explainSpec = (spec: AppSpec, catalog: Catalog): Choice[] => {
  const v = spec.brand.vector;
  const nav = findNav(catalog, spec.navigation.archetype);
  const homeSpec = spec.screens[catalog.homeIntent];
  const home = homeSpec ? findScreen(catalog, homeSpec.archetype) : undefined;
  const font = findFont(catalog, spec.tokens.font);
  const tone = catalog.tones.find((t) => t.id === spec.copy.tone);
  const places = spec.navigation.destinations.map((d) => findIntent(catalog, d)?.label ?? d);
  const offered = Object.entries(spec.brand.features).filter(([, on]) => on).length;

  const choices: Choice[] = [];
  const profile = findProfile(catalog, spec.brand.profile);
  if (profile) {
    const tabs = (profile.tabs ?? []).filter((t) => spec.navigation.destinations.includes(t)).map((t) => findIntent(catalog, t)?.label ?? t);
    const off = (profile.tabs ?? []).filter((t) => !spec.navigation.destinations.includes(t)).map((t) => findIntent(catalog, t)?.label ?? t);
    choices.push({
      label: 'Gym type',
      value: profile.label,
      why: `${profile.description}${tabs.length ? ` Gets a ${tabs.join(' and ')} tab.` : ''}${off.length ? ` No ${off.join(' or ')} tab: this gym turned it off.` : ''}`,
    });
  }
  if (nav) {
    const fit = describe(v, sharedTraits(v, nav.vector));
    choices.push({
      label: 'Navigation',
      value: nav.label,
      why: `${places.length} places (${places.join(', ')}); ${fit}${places.length > 5 ? ', and only this model holds that many' : ''}.`,
    });
  }
  if (home && homeSpec) {
    choices.push({
      label: 'Home screen',
      value: home.label,
      why: `${describe(v, sharedTraits(v, home.vector))}${home.requiresFeature ? `; available because the gym has ${home.requiresFeature}` : ''}. Shows ${homeSpec.blocks.length} block${homeSpec.blocks.length === 1 ? '' : 's'}, more when the brand is denser.`,
    });
  }
  if (font) choices.push({ label: 'Typography', value: font.label, why: `${describe(v, sharedTraits(v, font.vector))}.` });
  if (tone) choices.push({ label: 'Voice', value: tone.label, why: `${describe(v, sharedTraits(v, tone.vector))}.` });
  choices.push({
    label: 'Colour',
    value: `${spec.brand.scheme} scheme`,
    why: `Accent from the logo's main colour; every text colour is adjusted until it passes WCAG AA contrast.`,
  });
  choices.push({
    label: 'Features',
    value: offered === 0 ? 'none' : `${offered} on`,
    why: offered === 0 ? 'No shop, classes or tracking: those screens are never generated.' : 'Each feature unlocks its screens; nothing else ever shows them.',
  });
  return choices;
};
