import type { FontPairingDef, IntentKind, Moment, NavArchetypeDef, ProfileDef, ToneDef } from '../engine/catalog';
import type { PatternRule } from '../engine/patterns';
import type { StyleVector } from '../engine/vector';

/**
 * The app directory: the catalog written as folders, like the Next.js App
 * Router. A folder is a page (an intent), nesting says where it is reached
 * from, and small files beside it say how much it matters:
 *
 *   app/app.ts                    defineApp: home, primary action, navs, fonts, tones
 *   app/<page>/page.ts            definePage: label, priority, tap budget
 *   app/<page>/rules.ts           defineRules: pattern rules for this page only
 *   app/<page>/blocks/<id>.ts     defineBlock (prefix "01." = pinned, in that order)
 *   app/<page>/layouts/<id>.ts    defineLayout: one way to draw the page
 *   app/components/<id>.ts        defineComponent: placed on pages by rules (route.ts)
 *   <name>.<variant>.ts / .tsx    defineVariant: another way to draw a block or component
 *   app/<parent>/<page>/          reached from <parent>
 *   app/<page>/[id]/page.ts       a detail page that takes a parameter
 *   app/(flows)/<page>/           a group: no parent link; pages in (flows) are flows
 *
 * Every helper returns its argument: the files are plain data, so the build
 * script (scripts/app-dir.ts) reads them in Node without React, and a block's
 * component lives in a sibling .tsx of the same name.
 */

export type Style = Partial<StyleVector>;

/**
 * An action a page or block offers: an id, how much it matters (rank) and
 * what kind it is (tone). The engine keeps a screen to one high and two
 * medium actions and decides how each is drawn per platform. Give the button
 * that runs it the same id: <Button action="<id>" ... />.
 */
export type ActionConfig = { id: string; rank: 'high' | 'medium' | 'low'; tone?: 'brand' | 'neutral' | 'danger'; state?: string };

/** Tap budget for a page, checked at build and repaired by promotion when it can be. */
export type Reach = {
  /** Most taps from home. */
  fromHome?: number;
  /** Most taps from every top-level page. */
  fromAnywhere?: number;
  /** Why the budget exists (shown when it is broken). */
  why?: string;
};

export type PageConfig = {
  /** Defaults to the folder name (the parent's name for a [param] folder). */
  id?: string;
  /** Defaults to the id in title case. */
  label?: string;
  /** Defaults from the folder: top level = destination, [param] = detail, in (flows) = flow, nested = detail. */
  kind?: IntentKind;
  /** 0..10: how much the page matters. Defaults to 5 for a destination, 0 otherwise. */
  priority?: number;
  /** Must exist in every app (store or legal requirement). */
  required?: boolean;
  /** Feature flag: the page is left out when the business turns it off. */
  requires?: string;
  /** Pages besides the parent folder that link here. */
  alsoFrom?: readonly string[];
  reach?: Reach;
  style?: Style;
  aliases?: readonly string[];
  /** Position among the pages (lower first). Defaults to priority order, then path. */
  order?: number;
  /** The page's own actions, ranked (its blocks add theirs). At most one high and two medium per screen; extras are demoted. */
  actions?: readonly ActionConfig[];
};

export type BlockConfig = {
  /** Defaults to the file name in title case. */
  label?: string;
  /** One or two plain sentences: what the block shows and why a member wants it. Read by people and by AI writing variants. */
  describe?: string;
  /** The data the block's component receives: prop name -> TypeScript type. Every variant takes the same props. */
  props?: Readonly<Record<string, string>>;
  /** 0..10: how much the block matters on its page (0.1 order score per point). */
  priority?: number;
  /** Pages this block opens with one tap. */
  links?: readonly string[];
  requires?: string;
  /** Moments that move the block up, and how many sessions it waits for. */
  context?: { boost?: Partial<Record<Moment, number>>; matureAfter?: number };
  style?: Style;
  aliases?: readonly string[];
  /** Actions the block offers, ranked for its page. */
  actions?: readonly ActionConfig[];
};

/**
 * A component in app/components/: placed on pages by the routing rules
 * (src/app-dir/route.ts) from what it is about and what it opens.
 */
export type ComponentConfig = BlockConfig & {
  /** The page whose content it shows: it goes on that page. */
  about?: string;
  /** Exactly these pages, instead of the routing rules. */
  on?: readonly string[];
  /** Never on these pages. */
  notOn?: readonly string[];
};

/**
 * A variant: another way to draw the same block or component, with the same
 * props. Files sit beside it: `<name>.<variant>.ts` (this config) and
 * `<name>.<variant>.tsx` (the component). The engine picks, per brand, the
 * variant whose style is closest; the plain `<name>.tsx` is the default.
 * Written by a developer or by an AI: an AI variant is left out of every app
 * until a person sets `reviewed: true`.
 */
export type VariantConfig = {
  author: 'developer' | 'ai';
  /** Required before an AI-written variant is used. */
  reviewed?: boolean;
  label?: string;
  /** What is different about this variant, in a sentence. */
  describe?: string;
  /** The brands it suits: matched against the brand's style vector. */
  style?: Style;
  /** The instruction an AI variant was written from, kept for review and reruns. */
  prompt?: string;
  /** The model that wrote it, for AI variants. */
  model?: string;
  requires?: string;
};

export type LayoutConfig = {
  /** Defaults to the file name in title case. */
  label?: string;
  /** The page's blocks this layout can show, in this order. Absent = every block of the page, routed components included. */
  blocks?: readonly string[];
  minBlocks?: number;
  /** false: routed components (app/components) are not added to this layout. Default true. */
  routed?: boolean;
  requires?: string;
  /** Pages every instance of this layout links to, whatever its blocks. */
  links?: readonly string[];
  style?: Style;
  aliases?: readonly string[];
};

/** A page rule: `screen` and `id` are filled in from the folder. */
export type RuleInput = PatternRule extends infer R ? (R extends PatternRule ? Omit<R, 'id' | 'screen'> & { id?: string } : never) : never;

export type NavInput = Omit<NavArchetypeDef, 'vector'> & { style?: Style };
export type FontInput = Omit<FontPairingDef, 'vector'> & { style?: Style };
export type ToneInput = Omit<ToneDef, 'vector'> & { style?: Style };

export type AppConfig = {
  /** The home page id. */
  home: string;
  /** The page the main action button opens. */
  primaryAction?: string | null;
  navs: readonly NavInput[];
  fonts: readonly FontInput[];
  tones: readonly ToneInput[];
  /** App-wide rules (navigation order, caps). */
  rules?: readonly PatternRule[];
  profiles?: readonly ProfileDef[];
  /** Pages every app must have; journeys beyond the pages' own reach budgets. */
  plan?: {
    organs?: readonly string[];
    chrome?: readonly string[];
    journeys?: readonly { id: string; from: string; to: string; maxTaps: number; why: string }[];
  };
};

export const defineApp = (config: AppConfig): AppConfig => config;
export const definePage = (config: PageConfig = {}): PageConfig => config;
export const defineBlock = (config: BlockConfig = {}): BlockConfig => config;
export const defineComponent = (config: ComponentConfig = {}): ComponentConfig => config;
export const defineVariant = (config: VariantConfig): VariantConfig => config;
export const defineLayout = (config: LayoutConfig = {}): LayoutConfig => config;
export const defineRules = (rules: readonly RuleInput[]): readonly RuleInput[] => rules;
