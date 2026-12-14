import { canaliseGenome, developGenome, sampleGenome } from './components';
import { upgradeSpec } from './migrate';
import { intentFrom, PROPORTION } from './design-rules';
import { arrangeBlocks, arrangeDestinations } from './patterns';
import { expectedSwitchTaps, promoteForReach } from './plan';
import { derivePalette, type Scheme } from './color';
import { directionOf } from './locale';
import {
  featureOn,
  findIntent,
  findNav,
  findProfile,
  findScreen,
  patternsFor,
  screensFor,
  type BlockDef,
  type Catalog,
  type ScreenArchetypeDef,
} from './catalog';
import { AppSpecSchema, brandAccent, BrandInputSchema, fitsBudget, type AppSpec, type BrandInputDraft, type Lock, type ScreenAction } from './spec';
import { affinity, hashString, seededRandom, similarity, type StyleVector } from './vector';

/**
 * Brand -> AppSpec. Every choice is a nearest-neighbour match between the
 * brand's style vector and the catalog, with two extra terms:
 *  - diversity: a choice already used by apps with a similar brand costs more,
 *    so two gyms that "feel" alike still get different structures;
 *  - stability: anything the owner locked (by editing it) is kept as is.
 */

export type GenerateOptions = {
  /** Apps already issued; similar brands push each other apart. */
  others?: readonly AppSpec[];
  /** Previous version; its locked parts are preserved. */
  previous?: AppSpec;
  diversityWeight?: number;
  /**
   * Shuffle: how far below the best score a choice may land (0 = always the best).
   * Every candidate is still eligible and rule-checked; this only widens the pick,
   * and it also samples a fresh component genome.
   */
  explore?: number;
};

type Scored<T> = { item: T; score: number };

const DEFAULT_DIVERSITY = 0.35;
/** Small seeded jitter breaks ties between equally good archetypes. */
const JITTER = 0.02;

const OVERFLOW_PENALTY = 0.15;
/** Score cost of one extra expected tap to switch section. */
const REACH_WEIGHT = 0.1;
/** Block order bonus per point of the block's own priority (priority 6 = +0.6, about one full style mismatch). */
export const BLOCK_PRIORITY_WEIGHT = 0.1;
/** Block affinity bonus per point of priority of a far section it links to (priority 10 = +0.3). */
const SHORTCUT_PER_PRIORITY = 0.03;

/**
 * Developmental noise: identical twins share genes but not fingerprints. A
 * gym's seed adds small, bounded variation on top of its brand, from its own
 * random stream (so the archetype picks above are untouched):
 *  - block order: an affinity nudge of at most this much;
 *  - proportion: spacing scale moves at most this far from what density implies.
 */
const BLOCK_NOISE = 0.12;
const PROPORTION_NOISE = 0.04;
const NOISE_SALT = 0x9e3779b9;
const GENOME_SALT = 0x85ebca6b;

/** Spacing scale from the brand: airier brands breathe more inside their density band, plus noise. */
const proportionFor = (density: number, noise: () => number): number => {
  const raw = 1 + (0.5 - density) * 0.12 + (noise() * 2 - 1) * PROPORTION_NOISE;
  return Math.round(Math.min(PROPORTION.max, Math.max(PROPORTION.min, raw)) * 100) / 100;
};

const pickBest = <T>(
  items: readonly T[],
  score: (item: T) => number,
  random: () => number,
  jitter = JITTER,
): T | undefined => {
  if (jitter <= JITTER) {
    const scored: Scored<T>[] = items.map((item) => ({ item, score: score(item) + random() * jitter }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.item;
  }
  // Shuffle: any candidate within `jitter` of the best is a fair pick.
  const scored = items.map((item) => ({ item, score: score(item) }));
  const best = Math.max(...scored.map((x) => x.score));
  const near = scored.filter((x) => x.score >= best - jitter);
  return near[Math.floor(random() * near.length)]?.item;
};

const diversityPenalty = (
  brand: StyleVector,
  others: readonly AppSpec[],
  usedBy: (other: AppSpec) => boolean,
  weight: number,
): number => {
  if (others.length === 0) return 0;
  const pressure = others
    .filter(usedBy)
    .reduce((sum, other) => sum + similarity(brand, other.brand.vector) ** 4, 0);
  return (weight * pressure) / Math.max(1, others.length) ** 0.5;
};

const chooseScheme = (vector: StyleVector): Scheme =>
  vector.energy + vector.premium - vector.calm - vector.warmth > 0 ? 'dark' : 'light';

export const orderBlocks = (
  archetype: ScreenArchetypeDef,
  vector: StyleVector,
  features: Record<string, boolean>,
  bonus: Readonly<Record<string, number>> = {},
  noise?: () => number,
): string[] => {
  const eligible = (archetype.blocks ?? []).filter((b) => featureOn(features, b.requiresFeature));
  const pinned = eligible.filter((b) => b.pinned);
  const rest = eligible
    .filter((b) => !b.pinned)
    .map((b): Scored<BlockDef> => ({ item: b, score: affinity(vector, b.vector) + BLOCK_PRIORITY_WEIGHT * (b.priority ?? 0) + (bonus[b.id] ?? 0) + (noise ? (noise() * 2 - 1) * BLOCK_NOISE : 0) }))
    .sort((a, b) => b.score - a.score)
    .map((s) => s.item);
  const minBlocks = archetype.minBlocks ?? 2;
  // Pinned blocks are always shown; density decides how many others join them.
  const restCount = Math.max(minBlocks - pinned.length, Math.round(rest.length * (0.45 + vector.density * 0.55)));
  return [...pinned, ...rest.slice(0, restCount)].map((b) => b.id);
};

/**
 * Per block, the variant whose style is closest to the brand; the block's own
 * vector stands for the default drawing. Only non-default picks are returned.
 * No randomness: adding a variant never moves any other choice.
 */
export const chooseVariants = (
  archetype: ScreenArchetypeDef,
  blocks: readonly string[],
  vector: StyleVector,
  features: Record<string, boolean>,
): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const def of archetype.blocks ?? []) {
    if (!blocks.includes(def.id) || !def.variants?.length) continue;
    let best = { id: 'default', score: affinity(vector, def.vector) };
    for (const variant of def.variants) {
      if (!featureOn(features, variant.requiresFeature)) continue;
      const score = affinity(vector, variant.vector);
      if (score > best.score) best = { id: variant.id, score };
    }
    if (best.id !== 'default') out[def.id] = best.id;
  }
  return out;
};

const RANK_ORDER = { high: 0, medium: 1, low: 2 } as const;

/**
 * A screen's actions, ranked the way a designer would: the screen's own
 * first, then each shown block's in display order. An action offered twice
 * keeps its highest rank. Then the budget (EMPHASIS_BUDGET): the first high
 * action stays high and later ones drop to medium; past two medium, the rest
 * drop to low. So a generated screen never has two main actions, whatever its
 * blocks bring. Returns undefined when the screen offers none.
 */
export const rankActions = (archetype: ScreenArchetypeDef, blocks: readonly string[]): ScreenAction[] | undefined => {
  const offered = [
    ...(archetype.actions ?? []),
    ...blocks.flatMap((id) => (archetype.blocks ?? []).find((b) => b.id === id)?.actions ?? []),
  ];
  const merged = new Map<string, ScreenAction>();
  for (const a of offered) {
    const had = merged.get(a.id);
    if (!had) merged.set(a.id, { id: a.id, rank: a.rank, tone: a.tone ?? 'brand', ...(a.state ? { state: a.state } : {}) });
    else if (RANK_ORDER[a.rank] < RANK_ORDER[had.rank]) merged.set(a.id, { ...had, rank: a.rank });
  }
  if (merged.size === 0) return undefined;
  // Each state is budgeted apart; seed every state so a stateless action is checked against all of them.
  const used = { high: new Map<string, number>(), medium: new Map<string, number>() };
  for (const a of merged.values()) for (const m of Object.values(used)) m.set(a.state ?? '', 0);
  return [...merged.values()].map((a) => {
    let rank = a.rank;
    if (rank === 'high' && !fitsBudget(used.high, 'high', a.state)) rank = 'medium';
    if (rank === 'medium' && !fitsBudget(used.medium, 'medium', a.state)) rank = 'low';
    if (rank !== 'low') used[rank].set(a.state ?? '', (used[rank].get(a.state ?? '') ?? 0) + 1);
    return rank === a.rank ? a : { ...a, rank };
  });
};

export const fingerprintOf = (spec: Omit<AppSpec, 'fingerprint'>): string => {
  const structure = JSON.stringify({
    nav: spec.navigation,
    screens: Object.entries(spec.screens).sort(([a], [b]) => a.localeCompare(b)),
    font: spec.tokens.font,
    colors: spec.tokens.colors,
    tone: spec.copy.tone,
    proportion: spec.tokens.proportion ?? 1,
    components: spec.components ?? null,
  });
  return hashString(structure).toString(16).padStart(8, '0');
};

/**
 * What every layer reads: the parsed brand, the catalog, the previous spec and
 * its locks, and the seeded randomness. The layers draw from `random` and
 * `noise` in a fixed order (structure, screens, voice), so a split never
 * changes an app that was issued before it.
 */
type Generation = {
  input: ReturnType<typeof BrandInputSchema.parse>;
  catalog: Catalog;
  v: StyleVector;
  previous: AppSpec | undefined;
  isLocked: (lock: Lock) => boolean;
  others: readonly AppSpec[];
  weight: number;
  random: () => number;
  noise: () => number;
  jitter: number;
  seed: number;
  profile: ReturnType<typeof findProfile>;
  features: Record<string, boolean>;
  patterns: ReturnType<typeof patternsFor>;
};

const generationOf = (draft: BrandInputDraft, catalog: Catalog, options: GenerateOptions): Generation => {
  // The second colour under its current name: `secondary` (the old one) is read as `accent`.
  const input = brandAccent(BrandInputSchema.parse(draft));
  // A previous spec stored before the current version is upgraded before its locks are read.
  const previous = options.previous ? (upgradeSpec(options.previous) as AppSpec) : undefined;
  const locks = new Set<Lock>(previous?.locks ?? []);
  const seed = input.seed ?? hashString(input.id);
  const profile = findProfile(catalog, input.profile);
  if (input.profile && !profile) throw new Error(`unknown profile "${input.profile}"`);
  return {
    input,
    catalog,
    v: input.vector,
    previous,
    isLocked: (lock) => previous !== undefined && locks.has(lock),
    others: options.others ?? [],
    weight: options.diversityWeight ?? DEFAULT_DIVERSITY,
    random: seededRandom(seed),
    noise: seededRandom((seed ^ NOISE_SALT) >>> 0),
    jitter: options.explore ?? JITTER,
    seed,
    profile,
    // The business's own feature settings win over the profile's defaults.
    features: { ...(profile?.features ?? {}), ...input.features },
    patterns: patternsFor(catalog, input.profile),
  };
};

/**
 * L3 visual language: scheme, design intent, access facts and colours. Reads
 * the brand only (colour, vector, access, locale), never the domain, so a new
 * section or feature cannot change how the app looks.
 */
export const designLayer = (g: Pick<Generation, 'input' | 'v' | 'previous' | 'isLocked'>) => {
  const { input, v, previous, isLocked } = g;
  const scheme: Scheme = isLocked('scheme') && previous ? previous.brand.scheme : input.scheme ?? chooseScheme(v);
  const prev = previous?.tokens;
  const intent = isLocked('design') && prev
    ? { density: prev.density, shape: prev.shape, elevation: prev.elevation, typeRatio: prev.typeRatio, motion: prev.motion }
    : intentFrom(v);
  // Brand facts beyond the look (brand.json): each set only when the brand gives it, so older brands draw as before.
  const contrast = isLocked('design') && prev ? prev.contrast : input.access?.contrast === 'AAA' ? 'AAA' : undefined;
  const minText = isLocked('design') && prev ? prev.minText : input.access?.minText !== undefined && input.access.minText > 12 ? input.access.minText : undefined;
  const direction = isLocked('design') && prev ? prev.direction : directionOf(input.locale) === 'rtl' ? 'rtl' : undefined;
  const access = { ...(contrast ? { contrast } : {}), ...(minText ? { minText } : {}), ...(direction ? { direction } : {}) } as const;
  const colors = isLocked('colors') && previous
    ? previous.tokens.colors
    : derivePalette(input.primary, scheme, v.warmth, { elevation: intent.elevation, ...(input.accent ? { accent: input.accent } : {}), ...(contrast ? { contrast } : {}) });
  return { scheme, intent, access, colors };
};

/** A destination's weight for this business: the catalog's priority plus the profile's push. */
const priorityOf = (g: Generation, i: { id: string; priority: number }) => i.priority + (g.profile?.intents?.[i.id] ?? 0);

/**
 * L1 structure: which navigation model, which destinations in which order, and
 * the primary action. Reads the domain (catalog, features, profile) and the
 * brand's vector, never its colours.
 */
export const structureLayer = (g: Generation): AppSpec['navigation'] => {
  const { catalog, v, previous, isLocked, profile, features, patterns } = g;
  const eligibleIntents = catalog.intents.filter((i) => featureOn(features, i.requiresFeature));
  // A navigation model is only eligible if this app has enough destinations to fill it.
  // Only destinations that need a slot count against a nav's capacity: core
  // ones and the profile's tabs. Low-priority ones (a shop at a CrossFit box)
  // can live under Profile, so they do not force a More sheet.
  const NEEDS_SLOT = 5;
  const destinationCount = eligibleIntents.filter(
    (i) =>
      i.kind === 'destination' &&
      ((i.required === true && (i.reachableVia?.length ?? 0) === 0) ||
        (profile?.tabs?.includes(i.id) ?? false) ||
        (i.reachableVia?.length ?? 0) === 0 && priorityOf(g, i) >= NEEDS_SLOT),
  ).length;
  // Every section the gym switched on must be reachable: a navigation that cannot
  // hold all destinations without another way in is not a candidate.
  const mustReach = eligibleIntents.filter((i) => i.kind === 'destination' && (i.reachableVia?.length ?? 0) === 0).length;
  const sized = catalog.navs.filter((n) => n.minDestinations <= Math.max(destinationCount, mustReach));
  const fittingNavs = sized.some((n) => n.maxDestinations >= mustReach) ? sized.filter((n) => n.maxDestinations >= mustReach) : sized;
  const nav =
    (isLocked('navigation') && previous ? findNav(catalog, previous.navigation.archetype) : undefined) ??
    pickBest(
      fittingNavs,
      (n) =>
        affinity(v, n.vector) -
        // Each destination a model cannot hold is a feature the member would never find.
        Math.max(0, destinationCount - n.maxDestinations) * OVERFLOW_PENALTY -
        (n.hiddenCost ?? 0) -
        // Each extra tap to switch section, weighed against the brand's fit (engine/plan.ts).
        REACH_WEIGHT * (expectedSwitchTaps(n, Math.min(n.maxDestinations, Math.max(destinationCount, mustReach))) - 1) -
        diversityPenalty(v, g.others, (o) => o.navigation.archetype === n.id, g.weight),
      g.random,
      g.jitter,
    );
  if (!nav) throw new Error('catalog has no navigation archetypes');

  // Destinations: home first, then the intents this brand cares most about.
  let destinations: string[];
  if (isLocked('destinations') && previous) {
    destinations = previous.navigation.destinations;
  } else {
    const candidates = eligibleIntents
      .filter((i) => i.kind === 'destination' && i.id !== catalog.homeIntent)
      // Intents already reachable from another screen need a nav slot less.
      .map((i) => ({
        id: i.id,
        score: priorityOf(g, i) + affinity(v, i.vector) * 4 - ((i.reachableVia?.length ?? 0) > 0 ? 2 : 0),
        // The profile's core tabs always hold a slot, whatever their score.
        // Any destination with no other way in needs one too, or members could never open it;
        // the navigation was already chosen to have room for all of them.
        mustHave: (i.reachableVia?.length ?? 0) === 0 || (profile?.tabs?.includes(i.id) ?? false),
      }))
      .sort((a, b) => b.score - a.score);
    const span = nav.maxDestinations - nav.minDestinations;
    const wanted = Math.round(nav.minDestinations + span * (0.35 + v.density * 0.65));
    const mustHave = candidates.filter((c) => c.mustHave).length;
    const count = Math.min(Math.max(nav.minDestinations, wanted, mustHave + 1), candidates.length + 1);
    const chosen = new Set(
      [...candidates]
        .sort((a, b) => Number(b.mustHave) - Number(a.mustHave) || b.score - a.score)
        .slice(0, count - 1)
        .map((c) => c.id),
    );
    // Slots are filled by need, then ordered by score.
    destinations = arrangeDestinations(
      [catalog.homeIntent, ...candidates.filter((c) => chosen.has(c.id)).map((c) => c.id)],
      patterns,
    );
  }

  const primaryAction =
    nav.supportsPrimaryAction && catalog.primaryActionIntent && findIntent(catalog, catalog.primaryActionIntent)
      ? catalog.primaryActionIntent
      : null;
  return { archetype: nav.id, destinations, primaryAction };
};

/**
 * L2 screens: one layout per intent, its blocks in order (with shortcuts to
 * far sections and promotions for journeys over budget), each block's variant,
 * and the ranked actions. Reads the structure, the domain and the vector.
 */
export const screensLayer = (g: Generation, navigation: AppSpec['navigation']): AppSpec['screens'] => {
  const { catalog, v, previous, isLocked, profile, features, patterns } = g;
  const eligibleIntents = catalog.intents.filter((i) => featureOn(features, i.requiresFeature));
  const nav = findNav(catalog, navigation.archetype)!;
  // Shortcuts: a block that links to an important section the navigation leaves two taps
  // away (behind More, or not a destination at all) earns its place on screens higher.
  const visible = new Set(nav.visibleSlots === undefined ? navigation.destinations : navigation.destinations.slice(0, nav.visibleSlots));
  const far = new Map(
    eligibleIntents.filter((i) => i.kind === 'destination' && !visible.has(i.id)).map((i) => [i.id, priorityOf(g, i)] as const),
  );
  const shortcutBonus = (archetype: ScreenArchetypeDef): Record<string, number> =>
    Object.fromEntries(
      (archetype.blocks ?? []).map((b) => {
        const best = Math.max(0, ...(b.emits ?? []).map((to) => far.get(to) ?? 0));
        return [b.id, (profile?.blocks?.[b.id] ?? 0) + (best * SHORTCUT_PER_PRIORITY)];
      }),
    );

  // One screen archetype per eligible intent.
  const screens: AppSpec['screens'] = {};
  for (const intent of eligibleIntents) {
    const options = screensFor(catalog, intent.id).filter((s) => featureOn(features, s.requiresFeature));
    const prevScreen = previous?.screens[intent.id];
    const archetype =
      (isLocked(`screen:${intent.id}`) && prevScreen ? options.find((s) => s.id === prevScreen.archetype) : undefined) ??
      pickBest(
        options,
        (s) =>
          affinity(v, s.vector) +
          (profile?.screens?.[s.id] ?? 0) -
          diversityPenalty(v, g.others, (o) => o.screens[intent.id]?.archetype === s.id, g.weight),
        g.random,
        g.jitter,
      );
    if (!archetype) continue;
    const blocks =
      isLocked(`blocks:${intent.id}`) && prevScreen && prevScreen.archetype === archetype.id
        ? prevScreen.blocks
        : arrangeBlocks(
            intent.id,
            orderBlocks(archetype, v, features, shortcutBonus(archetype), g.noise),
            patterns,
            (archetype.blocks ?? []).filter((b) => b.pinned).map((b) => b.id),
          );
    screens[intent.id] = { archetype: archetype.id, blocks };
  }

  // Promotion: a journey over its tap budget first tries a shortcut block on the
  // screen it starts from, the way a designer adds a link before moving a tab.
  const promoted = promoteForReach(catalog, { navigation, screens }, features, patterns, (id) => isLocked(`blocks:${id}`));
  for (const [id, screen] of Object.entries(promoted)) screens[id] = screen;

  // Variants: each shown block is drawn the way closest to the brand's style.
  for (const [id, screen] of Object.entries(screens)) {
    const prevScreen = previous?.screens[id];
    if (isLocked(`blocks:${id}`) && prevScreen?.variants && prevScreen.archetype === screen.archetype) {
      screens[id] = { ...screen, variants: prevScreen.variants };
      continue;
    }
    const archetype = findScreen(catalog, screen.archetype);
    const chosen = archetype ? chooseVariants(archetype, screen.blocks, v, features) : {};
    if (Object.keys(chosen).length > 0) screens[id] = { ...screen, variants: chosen };
  }

  // Actions: each screen's, from its layout and the blocks it shows, kept to the emphasis budget.
  for (const [id, screen] of Object.entries(screens)) {
    const archetype = findScreen(catalog, screen.archetype);
    const actions = archetype ? rankActions(archetype, screen.blocks) : undefined;
    if (actions) screens[id] = { ...screen, actions };
  }
  return screens;
};

/** L3 type and voice: the font pairing, the copy tone and the proportion. The brand's own pick wins when the catalog has it. */
export const voiceLayer = (g: Generation) => {
  const { input, catalog, v, previous, isLocked } = g;
  const chosenFont = input.font && catalog.fonts.some((f) => f.id === input.font) ? input.font : undefined;
  const chosenTone = input.voice && catalog.tones.some((t) => t.id === input.voice) ? input.voice : undefined;
  if (input.font && !chosenFont) throw new Error(`unknown font pairing "${input.font}"`);
  if (input.voice && !chosenTone) throw new Error(`unknown voice "${input.voice}"`);
  const font = isLocked('font') && previous
    ? previous.tokens.font
    : chosenFont ?? pickBest(catalog.fonts, (f) => affinity(v, f.vector) - diversityPenalty(v, g.others, (o) => o.tokens.font === f.id, g.weight), g.random)?.id;
  const tone = isLocked('tone') && previous
    ? previous.copy.tone
    : chosenTone ?? pickBest(catalog.tones, (t) => affinity(v, t.vector) - diversityPenalty(v, g.others, (o) => o.copy.tone === t.id, g.weight), g.random)?.id;
  const proportion = isLocked('design') && previous?.tokens.proportion !== undefined ? previous.tokens.proportion : proportionFor(v.density, g.noise);
  if (!font || !tone) throw new Error('catalog needs at least one font pairing and one tone');
  return { font, tone, proportion };
};

/**
 * Brand -> AppSpec, layer by layer (docs/architecture/engine-layers.md):
 * design (L3 colour and intent), structure (L1), screens (L2), voice (L3 type
 * and tone), then the component genome (L4). Each layer reads only what it
 * needs; tests/layers.test.ts checks that a brand change leaves L1-L2 alone and
 * a domain change leaves L3 alone.
 */
export const generateSpec = (draft: BrandInputDraft, catalog: Catalog, options: GenerateOptions = {}): AppSpec => {
  const g = generationOf(draft, catalog, options);
  const design = designLayer(g);
  const navigation = structureLayer(g);
  const screens = screensLayer(g, navigation);
  const { font, tone, proportion } = voiceLayer(g);
  const { previous, random, seed } = g;
  const withoutFingerprint: Omit<AppSpec, 'fingerprint'> = {
    specVersion: 2,
    brand: { ...g.input, features: g.features, seed, scheme: design.scheme },
    tokens: { colors: design.colors, font, ...design.intent, proportion, ...design.access },
    navigation,
    screens,
    copy: { tone },
    locks: [...new Set<Lock>(previous?.locks ?? [])],
    // A shuffle samples a new genome; an existing app keeps its own; a new one develops one from its seed.
    // A redesign (new intents) regrows only the genes that no longer fit.
    components: options.explore
      ? sampleGenome(design.intent, random)
      : previous?.components
        ? canaliseGenome(previous.components, design.intent)
        : developGenome(design.intent, seededRandom((seed ^ GENOME_SALT) >>> 0)),
  };
  return AppSpecSchema.parse({ ...withoutFingerprint, fingerprint: fingerprintOf(withoutFingerprint) });
};

/** How structurally different two apps are, 0 (same) .. 1 (nothing shared). */
export const structuralDistance = (a: AppSpec, b: AppSpec): number => {
  const intents = new Set([...Object.keys(a.screens), ...Object.keys(b.screens)]);
  let differences = a.navigation.archetype === b.navigation.archetype ? 0 : 2;
  let total = 2;
  for (const intent of intents) {
    total += 1;
    if (a.screens[intent]?.archetype !== b.screens[intent]?.archetype) differences += 1;
  }
  const destA = new Set(a.navigation.destinations);
  const shared = b.navigation.destinations.filter((d) => destA.has(d)).length;
  const union = new Set([...a.navigation.destinations, ...b.navigation.destinations]).size;
  total += 1;
  differences += 1 - shared / union;
  total += 1;
  if (a.tokens.font !== b.tokens.font) differences += 1;
  return differences / total;
};
