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
  aliases?: readonly string[];
};

export type BlockDef = {
  id: string;
  label: string;
  vector: StyleVector;
  requiresFeature?: string;
  /** Pinned blocks always render first, in declaration order. */
  pinned?: boolean;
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
  aliases?: readonly string[];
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

import type { PatternRule } from './patterns';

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
};

export const findIntent = (catalog: Catalog, id: string) => catalog.intents.find((i) => i.id === id);
export const findNav = (catalog: Catalog, id: string) => catalog.navs.find((n) => n.id === id);
export const findScreen = (catalog: Catalog, id: string) => catalog.screens.find((s) => s.id === id);
export const findFont = (catalog: Catalog, id: string) => catalog.fonts.find((f) => f.id === id);
export const screensFor = (catalog: Catalog, intent: string) =>
  catalog.screens.filter((s) => s.intent === intent);

export const featureOn = (features: Readonly<Record<string, boolean>>, feature: string | undefined): boolean =>
  feature === undefined || features[feature] === true;
