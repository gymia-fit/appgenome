import { createContext, useContext, useEffect, useId } from 'react';
import { RUNTIME_RULES } from '../rules/catalogue';
import { USAGE_RULES, USAGE_RULES_OF } from '../rules/usage';
import { paramOf, scopeMayLoosen } from '../rules/config';
import type { ResolvedRules, Severity } from '../rules/types';

/**
 * The design check without a DOM (iOS, Android), and for rules only the React
 * tree can see (on the web too): library components report facts (a main
 * button, a tab bar's tab count, a badge's number), and what breaks a rule is
 * reported once per key, console.error for errors, console.warn for warnings.
 * A screen is a Page or an open Sheet / Dialog (DesignScope); anything outside
 * one counts as one screen. On the web the DOM rules (one-primary, medium-budget, tab-count)
 * are left to the rendered layout (auditDom), which sees what is on screen.
 */

/** A tree finding, in the overlay's shape. */
export type TreeFinding = { rule: string; message: string; fix: string; severity: Severity; suppressed?: string };

export type DesignRegistry = {
  /**
   * Registers an action button in a screen; returns the unregister. Only high
   * and medium actions count (rules one-primary and medium-budget); the same
   * action id twice counts once. Absent emphasis = high, absent id = the label.
   */
  add: (scope: object | null, label: string, emphasis?: 'high' | 'medium', action?: string) => () => void;
  /** Reports one fact for a tree rule; returns the unregister. */
  report: (rule: string, key: string, facts: Readonly<Record<string, number | string>>, silencedBy?: string) => () => void;
};

/** Set by the provider in development; null everywhere else (no work in production). */
export const DesignRegistryContext = createContext<DesignRegistry | null>(null);

/** The screen a component renders in: provided by Page and by overlays. */
export const DesignScope = createContext<object | null>(null);

/** Rules a RuleScope loosened here, with their reasons (native has no data-design-ignore). */
export const RuleScopeContext = createContext<Readonly<Record<string, string>>>({});

/** Used by Button: reports a high or medium action to the registry, if there is one. */
export const useDesignKind = (emphasis: string, label: string, action: string = label): void => {
  const registry = useContext(DesignRegistryContext);
  const scope = useContext(DesignScope);
  useEffect(
    () => (registry && (emphasis === 'high' || emphasis === 'medium') ? registry.add(scope, label, emphasis, action) : undefined),
    [registry, scope, emphasis, label, action],
  );
};

/** Used by library components: one fact for a tree rule (a tab bar's tab count). Free in production. */
export const useDesignReport = (rule: string, facts: Readonly<Record<string, number | string>>): void => {
  const registry = useContext(DesignRegistryContext);
  const key = useId();
  const loosened = useContext(RuleScopeContext);
  const silencedBy = loosened[rule] ?? loosened['*'];
  const factsKey = JSON.stringify(facts);
  useEffect(() => (registry ? registry.report(rule, key, JSON.parse(factsKey) as Record<string, number | string>, silencedBy) : undefined), [registry, rule, key, factsKey, silencedBy]);
};

type Check = (facts: Readonly<Record<string, number | string>>, resolved: ResolvedRules | null) => string | null;

/** The tree rules: each turns a component's facts into what is wrong, or null. */
export const TREE_CHECKS: Readonly<Record<string, Check>> = {
  'tab-count': (f, r) => {
    const lo = paramOf<number>(r, 'tab-count', 'min');
    const hi = paramOf<number>(r, 'tab-count', 'max');
    const n = Number(f.count);
    return n < lo || n > hi ? `The tab bar has ${n} tabs; it holds ${lo} to ${hi}` : null;
  },
  'badge-count': (f, r) => {
    const max = paramOf<number>(r, 'badge-count', 'maxChars');
    const text = String(f.text ?? '');
    return text.length > max ? `A badge shows '${text}', ${text.length} characters; it holds ${max}` : null;
  },
};

/** The usage rules (how a component is meant to be used), checked from the facts each component reports. */
const USAGE_CHECKS: Readonly<Record<string, Check>> = Object.fromEntries(Object.entries(USAGE_RULES).map(([id, r]) => [id, r.check as Check]));

/** Every check the tree runs. */
const ALL_CHECKS: Readonly<Record<string, Check>> = { ...TREE_CHECKS, ...USAGE_CHECKS };

/** The rules the tree checks (the rulebook test checks the lists agree). */
export const TREE_RULE_IDS = ['one-primary', 'medium-budget', ...Object.keys(ALL_CHECKS)];

/**
 * Used by library components: the facts their usage rules read (a carousel's page
 * count, a button's label). One call per component; checked against every usage
 * rule of that component. Free in production.
 */
export const useUsageReport = (component: string, facts: Readonly<Record<string, number | string>>): void => {
  // Production: nothing at all. __DEV__ is a build constant, so the hooks below are either always or never called.
  if (!__DEV__) return;
  const registry = useContext(DesignRegistryContext);
  const key = useId();
  const loosened = useContext(RuleScopeContext);
  const factsKey = JSON.stringify(facts);
  const loosenedKey = JSON.stringify(loosened);
  useEffect(() => {
    if (!registry) return undefined;
    const given = JSON.parse(factsKey) as Record<string, number | string>;
    const scoped = JSON.parse(loosenedKey) as Record<string, string>;
    const offs = (USAGE_RULES_OF[component] ?? []).map((rule) => registry.report(rule, key, given, scoped[rule] ?? scoped['*']));
    return () => offs.forEach((off) => off());
  }, [registry, component, key, factsKey, loosenedKey]);
};

const DOM_TOO = new Set(['one-primary', 'medium-budget', 'tab-count']);

export const createDesignRegistry = ({
  warn = (message: string) => console.warn(message),
  error = (message: string) => console.error(message),
  ignore = [],
  delay = 400,
  resolved = null,
  web = false,
  onFindings,
}: {
  warn?: (message: string) => void;
  error?: (message: string) => void;
  ignore?: readonly string[];
  delay?: number;
  resolved?: ResolvedRules | null;
  /** On the web: leave the rules the DOM audit also checks to it, and hand findings to the overlay instead of the console. */
  web?: boolean;
  onFindings?: (findings: TreeFinding[]) => void;
} = {}): DesignRegistry => {
  const screens = new Map<object | null, Map<symbol, { label: string; emphasis: 'high' | 'medium'; action: string }>>();
  const facts = new Map<string, { rule: string; facts: Readonly<Record<string, number | string>>; silencedBy?: string }>();
  const said = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const levelOf = (rule: string) => (resolved ? (resolved.rules[rule]?.level ?? 'off') : ignore.includes(rule) ? 'off' : RUNTIME_RULES[rule as keyof typeof RUNTIME_RULES]?.severity ?? 'off');
  const fixOf = (rule: string) => RUNTIME_RULES[rule as keyof typeof RUNTIME_RULES]?.fix ?? '';
  const say = (f: TreeFinding, key: string) => {
    if (said.has(key) || f.suppressed) return;
    said.add(key);
    const text = `appgenome design check [${f.rule}]: ${f.message}. ${f.fix}`;
    if (f.severity === 'error') error(text);
    else if (f.severity === 'warn') warn(text);
  };
  const check = () => {
    timer = null;
    const found: { f: TreeFinding; key: string }[] = [];
    // Emphasis budget: distinct actions per screen, by emphasis (one-primary: high, medium-budget: medium).
    const budgets = [
      { rule: 'one-primary', emphasis: 'high', noun: 'main buttons' },
      { rule: 'medium-budget', emphasis: 'medium', noun: 'medium-emphasis actions' },
    ] as const;
    for (const budget of budgets) {
      const level = levelOf(budget.rule);
      if (level === 'off' || (web && DOM_TOO.has(budget.rule))) continue;
      const max = paramOf<number>(resolved, budget.rule, 'max');
      for (const buttons of screens.values()) {
        const byAction = new Map<string, string>();
        for (const b of buttons.values()) if (b.emphasis === budget.emphasis && !byAction.has(b.action)) byAction.set(b.action, b.label);
        const labels = [...byAction.values()];
        if (labels.length <= max) continue;
        found.push({
          f: { rule: budget.rule, message: `${labels.length} ${budget.noun} on one screen: ${labels.map((l) => `'${l}'`).join(', ')}`, fix: fixOf(budget.rule), severity: level },
          key: `${budget.rule}:${[...labels].sort().join('|')}`,
        });
      }
    }
    for (const [key, fact] of facts) {
      const level = levelOf(fact.rule);
      if (level === 'off' || (web && DOM_TOO.has(fact.rule))) continue;
      const message = ALL_CHECKS[fact.rule]?.(fact.facts, resolved);
      if (!message) continue;
      const f: TreeFinding = { rule: fact.rule, message, fix: fixOf(fact.rule), severity: level };
      if (fact.silencedBy !== undefined) {
        const may = resolved ? scopeMayLoosen(resolved, fact.rule, fact.silencedBy || undefined) : { ok: true as const };
        if (may.ok) f.suppressed = fact.silencedBy || 'RuleScope';
      }
      found.push({ f, key: `${fact.rule}:${key}:${message}` });
    }
    found.forEach(({ f, key }) => say(f, key));
    onFindings?.(found.map((x) => x.f));
  };
  const schedule = () => {
    // Let the screen finish mounting before counting.
    if (!timer) timer = setTimeout(check, delay);
  };
  return {
    add: (scope, label, emphasis = 'high', action = label) => {
      const token = Symbol(label);
      const buttons = screens.get(scope) ?? new Map<symbol, { label: string; emphasis: 'high' | 'medium'; action: string }>();
      screens.set(scope, buttons);
      buttons.set(token, { label, emphasis, action });
      schedule();
      return () => {
        buttons.delete(token);
        if (buttons.size === 0) screens.delete(scope);
      };
    },
    report: (rule, key, given, silencedBy) => {
      const id = `${rule}|${key}`;
      facts.set(id, { rule, facts: given, silencedBy });
      schedule();
      return () => {
        facts.delete(id);
        schedule();
      };
    },
  };
};
