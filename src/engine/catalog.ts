import type { StyleVector } from './vector';

/**
 * A catalog describes what a runtime can render. The engine is domain-agnostic:
 * a fitness app, a restaurant app or a clinic app each register their own
 * intents, archetypes and blocks. The engine only matches, edits and validates.
 */

export type IntentKind = 'destination' | 'flow' | 'detail';

export type IntentDef = {
  id: string;
  label: string;
  kind: IntentKind;
  /** Higher = more likely to earn a navigation slot. */
  priority: number;
  vector: StyleVector;
  /** Must be reachable in every generated app (store/legal requirements). */
  required?: boolean;
  requiresFeature?: string;
  /** Screens that link to this intent when it is not a nav destination. */
  reachableVia?: readonly string[];
  /** Words a chat instruction may use for this intent. */
  aliases?: readonly string[];
};

export type NavArchetypeDef = {
  id: string;
  label: string;
  vector: StyleVector;
  minDestinations: number;
  maxDestinations: number;
  supportsPrimaryAction: boolean;
  /** Score cost for hiding destinations behind a hub, More sheet or scrolling rail (0 = all visible). */
  hiddenCost?: number;
  /** Destinations past this index sit behind a "More" tap. */
  visibleSlots?: number;
  /** Switching section goes back through home first (a hub). */
  viaHome?: boolean;
  aliases?: readonly string[];
};

/** Another way to draw a block, picked per brand by style (src/app-dir variants). */
export type VariantDef = {
  id: string;
  label: string;
  vector: StyleVector;
  requiresFeature?: string;
  author?: 'developer' | 'ai';
};

/**
 * An action a screen or a block offers, and how much it matters there
 * (docs/architecture/engine-layers.md, L2). The engine keeps each screen to
 * one high and two medium actions (generate.ts rankActions), demoting the
 * rest in order; how an action is drawn is the platform's choice.
 */
export type ActionDef = {
  /** Stable id; the button that runs it carries the same id (Button `action`). */
  id: string;
  rank: 'high' | 'medium' | 'low';
  /** Absent = brand. */
  tone?: 'brand' | 'neutral' | 'danger';
  /**
   * The screen state the action shows in (a session's 'set', 'rest', 'done').
   * Actions of different states never share the screen, so each state gets its
   * own budget; an action without a state shows in every state.
   */
  state?: string;
};

export type BlockDef = {
  id: string;
  label: string;
  vector: StyleVector;
  requiresFeature?: string;
  /** Pinned blocks always render first, in declaration order. */
  pinned?: boolean;
  /**
   * How much this block matters on its page, 0..10 (absent = 0). Adds 0.1 per
   * point to its order score, so the author can put what matters first while
   * the brand's style still orders blocks of about the same priority.
   */
  priority?: number;
  /** Intents this block links to with one tap (the body plan walks these). */
  emits?: readonly string[];
  /** Other ways to draw it; the brand's closest by style is used, the block's own vector standing for the default. */
  variants?: readonly VariantDef[];
  /** How the block responds to the member's moment (engine/plastic.ts). */
  plastic?: Plasticity;
  /** Actions the block offers wherever it is shown, ranked for its page. */
  actions?: readonly ActionDef[];
  aliases?: readonly string[];
};

export type ScreenArchetypeDef = {
  id: string;
  intent: string;
  label: string;
  vector: StyleVector;
  blocks?: readonly BlockDef[];
  minBlocks?: number;
  /** Only offered when the tenant has this feature (e.g. data the layout depends on). */
  requiresFeature?: string;
  /** Intents every instance of this screen links to with one tap, whatever its blocks. */
  links?: readonly string[];
  aliases?: readonly string[];
  /** The screen's own actions (its blocks add theirs), ranked; the screen's come first when the budget demotes. */
  actions?: readonly ActionDef[];
};

export type FontPairingDef = {
  id: string;
  label: string;
  vector: StyleVector;
  display: { family: string; weight: '400' | '500' | '600' | '700' | '800' | '900'; uppercase: boolean; letterSpacing: number };
  body: { family: string };
  aliases?: readonly string[];
};

export type ToneDef = { id: string; label: string; vector: StyleVector };

/** The display face of a spec's font pairing, for sizing headlines (see design-rules TypeFit). */
export const typeFitFor = (catalog: Catalog, fontId: string): { face: string; uppercase: boolean } | undefined => {
  const f = catalog.fonts.find((x) => x.id === fontId);
  return f ? { face: f.display.family, uppercase: f.display.uppercase } : undefined;
};

import type { PatternRule } from './patterns';

/**
 * A kind of business inside the domain (for fitness: big-box gym, class
 * studio, CrossFit box...). The style vector says how an app should feel;
 * the profile says what this business does, so it changes which features
 * exist, which destinations earn a tab, which parts the home leads with,
 * and adds rules of its own. All numbers are nudges on top of style
 * matching, so two gyms of the same type still come out different.
 */
export type ProfileDef = {
  id: string;
  label: string;
  description: string;
  /** Default features; the business's own settings win. */
  features?: Readonly<Record<string, boolean>>;
  /** Added to an intent's nav priority (+ earns a tab, − pushes it under Profile/More). */
  intents?: Readonly<Record<string, number>>;
  /** Intents that must hold a navigation slot. */
  tabs?: readonly string[];
  /** Added to a screen archetype's affinity. */
  screens?: Readonly<Record<string, number>>;
  /** Added to a block's affinity, so it is more likely chosen and placed higher. */
  blocks?: Readonly<Record<string, number>>;
  /** Extra structural rules for this kind of business. */
  patterns?: readonly PatternRule[];
  aliases?: readonly string[];
};

export type Catalog = {
  homeIntent: string;
  /** Intent a "primary action" button (centre tab, floating pill) launches. */
  primaryActionIntent: string | null;
  intents: readonly IntentDef[];
  navs: readonly NavArchetypeDef[];
  screens: readonly ScreenArchetypeDef[];
  fonts: readonly FontPairingDef[];
  tones: readonly ToneDef[];
  /** Structural conventions (order, adjacency, caps) applied on top of style matching. */
  patterns?: readonly PatternRule[];
  /** Kinds of business this catalog knows (optional). */
  profiles?: readonly ProfileDef[];
  /** What every app of this domain must have and how few taps its core journeys take (engine/plan.ts). */
  plan?: BodyPlan;
};

/**
 * The body plan: like the vertebrate plan (one head, two arms), the organs
 * every app has and the journeys that must stay short. Everything else may
 * vary; breaking these is lethal, not a style warning.
 */
/**
 * Plasticity: one genotype, different phenotypes by environment. A block moves
 * up at the moments it serves (`boost`), and waits until the member has logged
 * enough sessions to make it meaningful (`matureAfter`): heterochrony, features
 * arriving at the right stage of the member's life with the app.
 */
export type Moment = 'morning' | 'evening' | 'lapsed' | 'classDay' | 'newcomer';
export type Plasticity = { boost?: Partial<Record<Moment, number>>; matureAfter?: number };

export type BodyPlan = {
  organs: readonly string[];
  /** Intents every navigation's chrome links to from home (e.g. the profile button). */
  chrome?: readonly string[];
  /** `from: '*'` means from every top-level destination. */
  journeys: readonly { id: string; from: string; to: string; maxTaps: number; why: string }[];
};

export const findIntent = (catalog: Catalog, id: string) => catalog.intents.find((i) => i.id === id);
export const findNav = (catalog: Catalog, id: string) => catalog.navs.find((n) => n.id === id);
export const findScreen = (catalog: Catalog, id: string) => catalog.screens.find((s) => s.id === id);
export const findFont = (catalog: Catalog, id: string) => catalog.fonts.find((f) => f.id === id);
export const screensFor = (catalog: Catalog, intent: string) =>
  catalog.screens.filter((s) => s.intent === intent);

export const featureOn = (features: Readonly<Record<string, boolean>>, feature: string | undefined): boolean =>
  feature === undefined || features[feature] === true;

export const findProfile = (catalog: Catalog, id: string | null | undefined): ProfileDef | undefined =>
  id ? catalog.profiles?.find((p) => p.id === id) : undefined;

/** The catalog's rules plus the profile's own. */
export const patternsFor = (catalog: Catalog, profileId: string | null | undefined): readonly PatternRule[] => [
  ...(catalog.patterns ?? []),
  ...(findProfile(catalog, profileId)?.patterns ?? []),
];
