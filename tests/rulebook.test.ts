import { describe, expect, it } from 'vitest';
import { PROPORTIONS } from '../src/engine/anatomy';
import { BEHAVIOUR_RULES, controlFor, FIELD_RULES } from '../src/engine/behaviour';
import { GENOME_RULES } from '../src/engine/components';
import { RULES } from '../src/engine/design-rules';
import { MOTION_RULES } from '../src/engine/motion';
import { FEEDBACK_RULES } from '../src/engine/feedback';
import { TRANSITION_RULES } from '../src/engine/transitions';
import { GESTURE_RULES } from '../src/engine/gesture';
import { MARKETING_RULES } from '../src/engine/marketing';
import { RUNTIME_RULES } from '../src/rules/catalogue';
import { CONFIG_RULE_IDS, defineRules, fieldTuning, legacyDesignCheck, levelOf, paramOf, resolveRules, scopeMayLoosen } from '../src/rules/config';
import { FIELD_PARAMS, RULEBOOK } from '../src/rules/registry';
import { fontScaleLocksIn, placeholdersIn, STATIC_RULE_IDS } from '../src/rules/static';
import { DOM_RULE_IDS } from '../src/runtime/design-audit';
import { TREE_RULE_IDS } from '../src/runtime/design-registry';

describe('the rulebook', () => {
  it('holds every rule of every family, once, with its id unchanged', () => {
    const families = [...RULES, ...MOTION_RULES, ...FEEDBACK_RULES, ...TRANSITION_RULES, ...GESTURE_RULES, ...MARKETING_RULES, ...PROPORTIONS, ...GENOME_RULES, ...FIELD_RULES].map((r) => r.id);
    for (const id of families) expect(RULEBOOK[id], id).toBeDefined();
    const all = [...families, ...Object.keys(RUNTIME_RULES)];
    expect(new Set(all).size).toBe(all.length - (GENOME_RULES.length - new Set(GENOME_RULES.map((r) => r.id)).size));
    expect(Object.keys(RULEBOOK).length).toBe(new Set(all).size);
    for (const r of BEHAVIOUR_RULES) expect(RULEBOOK[r.id]!.stage).toBe('behaviour');
  });

  it('every rule has an implementer at each place it says it is checked, and nothing checks an unlisted rule', () => {
    const implemented: Record<string, Set<string>> = {
      dom: new Set([...DOM_RULE_IDS, 'focus-visible']),
      tree: new Set(TREE_RULE_IDS),
      static: new Set<string>([...STATIC_RULE_IDS, ...CONFIG_RULE_IDS]),
      genome: new Set([...RULES, ...MOTION_RULES, ...FEEDBACK_RULES, ...TRANSITION_RULES, ...GESTURE_RULES, ...MARKETING_RULES, ...PROPORTIONS, ...GENOME_RULES, ...FIELD_RULES].map((r) => r.id)),
    };
    for (const [id, meta] of Object.entries(RULEBOOK)) for (const w of meta.where) expect(implemented[w]!.has(id), `${id} at ${w}`).toBe(true);
    for (const [where, ids] of Object.entries(implemented)) for (const id of ids) expect(RULEBOOK[id]?.where, `${id} implemented at ${where}`).toContain(where);
  });

  it('every rule says why and how to fix it, and only reliable rules are protected', () => {
    for (const [id, meta] of Object.entries(RUNTIME_RULES)) {
      expect(meta.why.length, id).toBeGreaterThan(20);
      expect(meta.fix.length, id).toBeGreaterThan(20);
    }
    const protectedIds = Object.entries(RULEBOOK).filter(([, m]) => m.protected).map(([id]) => id);
    for (const id of protectedIds) expect(RULEBOOK[id]!.severity, id).toBe('error');
    expect(protectedIds).toEqual(expect.arrayContaining(['contrast', 'tap-target', 'tiny-text', 'field-label', 'a11y-name', 'image-alt', 'focus-visible']));
  });

  it('params with a token follow the theme, inside their bounds', () => {
    const theme = { ui: { hit: 48 } };
    expect(paramOf(resolveRules({}, theme), 'tap-target', 'min')).toBe(48);
    expect(paramOf(resolveRules({}, { ui: { hit: 10 } }), 'tap-target', 'min')).toBe(24);
    expect(paramOf(resolveRules({}), 'tap-target', 'min')).toBe(44);
  });
});

describe('rule configuration: library < preset < brand < app < scope', () => {
  it('presets: strict raises, relaxed lowers but never a protected rule', () => {
    const strict = resolveRules({ app: { extends: 'strict' } });
    expect(levelOf(strict, 'line-length')).toBe('error');
    const relaxed = resolveRules({ app: { extends: 'relaxed' } });
    expect(levelOf(relaxed, 'offscreen')).toBe('warn');
    expect(levelOf(relaxed, 'contrast')).toBe('error');
  });

  it('a brand may only tighten', () => {
    const r = resolveRules({ brand: { 'line-length': 'error', contrast: 'off', 'font-sizes': ['warn', { max: 4 }] } });
    expect(levelOf(r, 'line-length')).toBe('error');
    expect(levelOf(r, 'contrast')).toBe('error');
    expect(paramOf(r, 'font-sizes', 'max')).toBe(4);
    expect(r.problems.map((p) => p.rule)).toContain('refused-override');
  });

  it('the app root is final: it can loosen what a brand tightened', () => {
    const r = resolveRules({ brand: { 'line-length': 'error' }, app: { rules: { 'line-length': 'off' } } });
    expect(levelOf(r, 'line-length')).toBe('off');
    expect(r.rules['line-length']!.by).toBe('app');
  });

  it('an accessibility rule loosened needs a reason (refused without, at runtime too)', () => {
    const untyped = { rules: { contrast: 'off' } } as unknown as Parameters<typeof defineRules>[0];
    const without = resolveRules({ app: untyped });
    expect(levelOf(without, 'contrast')).toBe('error');
    expect(without.problems.map((p) => p.rule)).toContain('missing-reason');
    const withReason = resolveRules({ app: { rules: { contrast: { level: 'off', reason: 'Brand guide signed off by the accessibility lead' } } } });
    expect(levelOf(withReason, 'contrast')).toBe('off');
    expect(withReason.rules.contrast!.reason).toContain('accessibility lead');
  });

  it('types: a protected rule cannot be set off without a reason', () => {
    // @ts-expect-error contrast is protected: 'off' needs { level, reason }
    defineRules({ rules: { contrast: 'off' } });
    // @ts-expect-error tap-target is protected
    defineRules({ rules: { 'tap-target': ['warn', { min: 40 }] } });
    defineRules({ rules: { 'tap-target': { level: 'warn', reason: 'Dense table, tracked' } } });
    defineRules({ rules: { 'font-sizes': ['warn', { max: 7 }], 'line-length': 'off' } });
    expect(true).toBe(true);
  });

  it('params are clamped to their bounds even at the app root', () => {
    const r = resolveRules({ app: { rules: { 'tap-target': { params: { min: 10 } } } } });
    expect(paramOf(r, 'tap-target', 'min')).toBe(24);
    expect(r.problems.some((p) => p.rule === 'refused-override' && p.message.includes('tap-target'))).toBe(true);
  });

  it('unknown ids and params are reported, never silently ignored', () => {
    const r = resolveRules({ app: { rules: { 'one-primay': 'off', 'font-sizes': ['warn', { maxx: 3 } as never] } }, brand: { nope: 'error' } });
    expect(r.problems.filter((p) => p.rule === 'unknown-rule')).toHaveLength(3);
  });

  it('categories set many rules at once, never loosening a protected one', () => {
    const r = resolveRules({ app: { categories: { type: 'off' } } });
    expect(levelOf(r, 'font-sizes')).toBe('off');
    expect(levelOf(r, 'tiny-text')).toBe('error');
  });

  it('scopes may loosen only what the app left unlocked, a protected rule only with a reason', () => {
    const r = resolveRules({ app: { rules: { 'one-primary': { level: 'error', lock: true } } } });
    expect(scopeMayLoosen(r, 'one-primary').ok).toBe(false);
    expect(scopeMayLoosen(r, 'font-sizes').ok).toBe(true);
    expect(scopeMayLoosen(r, 'contrast').ok).toBe(false);
    expect(scopeMayLoosen(r, 'contrast', 'Logo lockup').ok).toBe(true);
    const all = resolveRules({ app: { lockAll: true } });
    expect(scopeMayLoosen(all, 'font-sizes').ok).toBe(false);
  });

  it('the old designCheck option still works, as app rules', () => {
    const app = legacyDesignCheck({ ignore: ['font-sizes', 'contrast'], minText: 11 });
    const r = resolveRules({ app });
    expect(levelOf(r, 'font-sizes')).toBe('off');
    expect(levelOf(r, 'contrast')).toBe('off');
    expect(paramOf(r, 'tiny-text', 'min')).toBe(11);
  });

  it('resolved rules are plain JSON (they are sent into the page as they are)', () => {
    const r = resolveRules({ app: { rules: { 'font-sizes': ['warn', { max: 7 }] } } });
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  });
});

describe('generation-time rules take the app root too', () => {
  it('a field limit moved in the app rules changes which control a field gets', () => {
    const ask = { kind: 'pick' as const, options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] };
    const genome = { field: { pick: 'segmented' } };
    expect(controlFor(genome, ask).control).not.toBe('segmented');
    const roomy = resolveRules({ app: { rules: { 'segments-few-and-short': { params: { maxSegments: 6 } } } } });
    expect(controlFor(genome, ask, fieldTuning(roomy)).control).toBe('segmented');
    expect(fieldTuning(resolveRules({}))).toBeUndefined();
  });

  it('a field rule switched off stops ruling controls out', () => {
    const ask = { kind: 'amount' as const, min: 1, max: 6, step: 1, use: 'count' as const };
    const genome = { field: { amount: 'slider' } };
    expect(controlFor(genome, ask).control).not.toBe('slider');
    const off = resolveRules({ app: { rules: { 'counts-step': 'off', 'small-counts-step': 'off' } } });
    expect(controlFor(genome, ask, fieldTuning(off)).control).toBe('slider');
  });

  it('field params in the rulebook match the rules that read them', () => {
    for (const id of Object.keys(FIELD_PARAMS)) expect(FIELD_RULES.map((r) => r.id)).toContain(id);
  });
});

describe('source rules', () => {
  it('no-font-scale-lock finds the prop, not prose about it', () => {
    expect(fontScaleLocksIn('<Txt allowFontScaling={false}>Hi</Txt>')).toHaveLength(1);
    expect(fontScaleLocksIn("const why = 'never use allowFontScaling={false}';")).toEqual([]);
    expect(fontScaleLocksIn('// allowFontScaling={false}')).toEqual([]);
  });

  it('placeholder-copy reads string literals only', () => {
    const words = paramOf<readonly string[]>(resolveRules({}), 'placeholder-copy', 'words');
    expect(placeholdersIn("<Txt>{'Lorem ipsum dolor'}</Txt>", words)).toHaveLength(1);
    expect(placeholdersIn("// TODO: tidy\nconst t = 'Todo list';", words)).toEqual([]);
    expect(placeholdersIn("const t = 'TODO write this';", words)).toHaveLength(1);
  });
});
