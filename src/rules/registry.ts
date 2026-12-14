import { PROPORTIONS } from '../engine/anatomy';
import { BEHAVIOUR_RULES, FIELD_RULES, MAX_CHIP_LABEL, MAX_CHIPS, MAX_INLINE_OPTIONS, MAX_SEGMENT_LABEL, MAX_SEGMENTS, MAX_STEPPER_TAPS, MIN_MENU_OPTIONS, MIN_SLIDER_STEPS } from '../engine/behaviour';
import { GENOME_RULES } from '../engine/components';
import { RULES } from '../engine/design-rules';
import { MOTION_RULES } from '../engine/motion';
import { FEEDBACK_RULES } from '../engine/feedback';
import { TRANSITION_RULES } from '../engine/transitions';
import { GESTURE_RULES } from '../engine/gesture';
import { MARKETING_RULES } from '../engine/marketing';
import { RUNTIME_RULES } from './catalogue';
import type { Category, Param, RuleMeta, Stage } from './types';

/**
 * The rulebook: every design rule appgenome checks, at every stage, in one
 * table with one shape. The rendered-screen, tree and source rules are written
 * out in catalogue.ts; the generation-time rules are read from the arrays that
 * check them (their ids, titles and sources stay where the checks are).
 */

/** Token rules by what they are about; anything not listed is a system rule. */
const TOKEN_CATEGORY: Readonly<Record<string, Category>> = {
  'grid-4pt': 'layout',
  proximity: 'layout',
  'spacing-hierarchy': 'layout',
  'size-grid': 'layout',
  'shelf-peek': 'layout',
  'touch-target': 'touch',
  'hit-area': 'touch',
  'fab-clearance': 'touch',
  'min-text': 'type',
  'type-hierarchy': 'type',
  'line-height': 'type',
  'display-fit': 'type',
  'caps-tracking': 'type',
  'leading-consistent': 'type',
  'text-scales': 'type',
  'type-role-count': 'type',
  'non-text-contrast': 'colour',
  'no-pure-black-white': 'colour',
  'semantic-distinct': 'colour',
  'apca-body': 'colour',
  'on-media-contrast': 'colour',
  'border-or-tone': 'colour',
  'scrim-dim': 'colour',
  'motion-range': 'motion',
  'press-feedback': 'motion',
  'transition-by-depth': 'motion',
};

/** The field rules' tunable limits (behaviour.ts constants), so an app root can move them within bounds. */
export const FIELD_PARAMS: Readonly<Record<string, Readonly<Record<string, Param>>>> = {
  'segments-few-and-short': { maxSegments: { default: MAX_SEGMENTS, min: 2, max: 6 }, maxLabel: { default: MAX_SEGMENT_LABEL, min: 4, max: 20 } },
  'many-options-menu': { maxInline: { default: MAX_INLINE_OPTIONS, min: 3, max: 12 } },
  'few-options-visible': { minMenu: { default: MIN_MENU_OPTIONS, min: 2, max: 8 } },
  'chip-wall': { maxChips: { default: MAX_CHIPS, min: 3, max: 16 } },
  'wide-range-slides': { maxTaps: { default: MAX_STEPPER_TAPS, min: 5, max: 50 } },
  'small-counts-step': { minSteps: { default: MIN_SLIDER_STEPS, min: 3, max: 20 } },
  'short-labels-chip': { maxLabel: { default: MAX_CHIP_LABEL, min: 2, max: 8 } },
};

const generation = (stage: Stage, category: (id: string) => Category, items: readonly { id: string; title: string; source: string; level?: 'error' | 'warn' }[], params?: Readonly<Record<string, Readonly<Record<string, Param>>>>): Record<string, RuleMeta> =>
  Object.fromEntries(
    items.map((r) => {
      const meta: RuleMeta = {
        category: category(r.id),
        title: r.title,
        why: r.title,
        fix: 'Checked while the design is generated: the generator never picks a design that breaks it.',
        source: r.source,
        severity: r.level ?? 'error',
        where: ['genome'],
        stage,
        ...(params?.[r.id] ? { params: params[r.id] } : {}),
      };
      return [r.id, meta];
    }),
  );

const motionOrComponent = (id: string): Category => (id.startsWith('motion-') || id.startsWith('calm-motion') ? 'motion' : 'anatomy');

/** Every rule, by id. Ids are public: `data-design-ignore` and app rule configs use them. */
export const RULEBOOK: Readonly<Record<string, RuleMeta>> = {
  ...generation('tokens', (id) => TOKEN_CATEGORY[id] ?? 'system', RULES),
  ...generation('motion', () => 'motion', MOTION_RULES),
  ...generation('motion', () => 'motion', FEEDBACK_RULES),
  ...generation('motion', () => 'motion', TRANSITION_RULES),
  ...generation('motion', () => 'motion', GESTURE_RULES),
  ...generation('proportion', () => 'anatomy', PROPORTIONS),
  ...generation('genome', motionOrComponent, GENOME_RULES.filter((r) => !BEHAVIOUR_RULES.includes(r))),
  ...generation('behaviour', motionOrComponent, BEHAVIOUR_RULES),
  ...generation('field', () => 'forms', FIELD_RULES, FIELD_PARAMS),
  // The marketing surface's own rules (engine/marketing.ts checkMarketing): story, one action, search snippet, readable type.
  ...generation('marketing', (id) => (id === 'readable-body' ? 'type' : 'layout'), MARKETING_RULES),
  ...RUNTIME_RULES,
};

export const ruleIds = (): string[] => Object.keys(RULEBOOK);

export const isRule = (id: string): boolean => Object.prototype.hasOwnProperty.call(RULEBOOK, id);
