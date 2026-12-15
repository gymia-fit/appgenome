/**
 * The shape of a design rule, shared by every stage that checks one: the
 * generator (genome, tokens, motion, proportions), the rendered screen (DOM),
 * the React tree on native, and the source (static scans). Pure data, no
 * React or DOM imports, so the engine, the runtime and the scripts all read it.
 */

export type Severity = 'error' | 'warn' | 'info';
/** A rule's level after configuration: a severity, or switched off. */
export type Level = Severity | 'off';

/**
 * Where a rule is checked:
 *  - `dom`: the rendered screen (dev overlay on the web, `npm run design-check`);
 *  - `tree`: the React tree, from inside library components (works on native too);
 *  - `genome`: when the design is generated (tokens, genes, motion, proportions);
 *  - `static`: the source code (`npm run design-lint`, tests).
 */
export type Where = 'dom' | 'tree' | 'genome' | 'static';

export type Category =
  | 'layout'
  | 'type'
  | 'colour'
  | 'hierarchy'
  | 'touch'
  | 'copy'
  | 'anatomy'
  | 'forms'
  | 'navigation'
  | 'states'
  | 'motion'
  | 'a11y'
  | 'imagery'
  | 'performance'
  | 'system';

export type ParamValue = number | string | readonly string[];

/** A rule's tunable value. `min`/`max` are hard bounds that hold even at the app root. */
export type Param = {
  default: ParamValue;
  /** The theme value the default follows, as a path into the theme (`ui.hit`). */
  token?: string;
  min?: number;
  max?: number;
};

/** The legacy family a generation-time rule comes from (the array that checks it). */
export type Stage = 'tokens' | 'motion' | 'proportion' | 'genome' | 'behaviour' | 'field' | 'marketing';

export type RuleMeta = {
  category: Category;
  title: string;
  /** Why the rule exists, in a sentence a designer would say. */
  why: string;
  fix: string;
  source?: string;
  severity: Severity;
  where: readonly Where[];
  params?: Readonly<Record<string, Param>>;
  /** An accessibility floor: loosening it needs a written reason, and scopes cannot without one. */
  protected?: true;
  /** Needs interaction (focus, reduced motion): Playwright with --deep only, never the live overlay. */
  deep?: true;
  stage?: Stage;
  /** Rules about the same thing at another stage (tap-target in the DOM, touch-target in the tokens). */
  related?: readonly string[];
};

/** One rule after every layer of configuration. Plain JSON, so it can be sent into a page. */
export type ResolvedRule = {
  level: Level;
  params: Record<string, ParamValue>;
  /** Scopes may not loosen it. */
  locked: boolean;
  protected: boolean;
  /** Why it was loosened, when it was. */
  reason?: string;
  /** Which layer last changed it: library, preset, brand, app. */
  by: 'library' | 'preset' | 'brand' | 'app';
};

/** Every rule, resolved. Plain JSON (no functions): `auditDom(root, { resolved })` takes it as it is. */
export type ResolvedRules = {
  rules: Record<string, ResolvedRule>;
  /** CSS selectors whose subtrees are never audited (third-party widgets). */
  ignoreSelectors: readonly string[];
  deep: boolean;
  /** Problems with the configuration itself (unknown ids, refused loosening…), as findings. */
  problems: readonly { rule: string; message: string }[];
  /** The theme's colour roles (role -> hex), for the colour rules (off-palette, colour-share). */
  colours?: Readonly<Record<string, string>>;
};

/** Categories in the order the overlay and the docs list them: what hurts people most first. */
export const CATEGORY_ORDER: readonly Category[] = ['a11y', 'touch', 'colour', 'type', 'layout', 'hierarchy', 'forms', 'navigation', 'anatomy', 'imagery', 'copy', 'states', 'motion', 'performance', 'system'];
/** Each category's name for people. */
export const CATEGORY_LABEL: Readonly<Record<Category, string>> = {
  a11y: 'Accessibility',
  touch: 'Touch',
  colour: 'Colour',
  type: 'Type',
  layout: 'Layout',
  hierarchy: 'Hierarchy',
  forms: 'Forms',
  navigation: 'Navigation',
  anatomy: 'Components',
  imagery: 'Images',
  copy: 'Words',
  states: 'States',
  motion: 'Motion',
  performance: 'Performance',
  system: 'Configuration',
};
