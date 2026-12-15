/**
 * How each component should be used: when to reach for it, when not (and what
 * to use instead), and its rules, each with the guideline it comes from.
 * Researched per component against Material Design 3, Apple's Human Interface
 * Guidelines, Nielsen Norman Group and WCAG 2.2 (December 2026). A rule an
 * automated check already enforces names that check (`checkedBy`).
 *
 * Shown on each component's docs page and in the skill (reference/usage.md);
 * tests/guidance.test.ts keeps every page covered and every link valid.
 */

export type UsageRule = {
  kind: 'do' | 'dont';
  /** One imperative sentence. */
  text: string;
  /** The guideline it comes from. */
  source: string;
  /** The automated rule that checks it, when one does (src/rules/catalogue.ts). */
  checkedBy?: string;
};

export type ComponentGuidance = {
  /** What it is for. */
  use: string;
  /** When not to use it. */
  avoid: string;
  /** What to use instead, and when. */
  instead: readonly { component: string; when: string }[];
  rules: readonly UsageRule[];
};

/** Keyed by the component's docs page id (COMPONENT_DOCS). */
export const COMPONENT_GUIDANCE: Readonly<Record<string, ComponentGuidance>> = {};
