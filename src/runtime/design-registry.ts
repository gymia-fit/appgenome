import { createContext, useContext, useEffect, useId } from 'react';
import { RUNTIME_RULES } from '../rules/catalogue';
import { paramOf, scopeMayLoosen } from '../rules/config';
import type { ResolvedRules, Severity } from '../rules/types';

/**
 * The design check without a DOM (iOS, Android), and for rules only the React
 * tree can see (on the web too): library components report facts (a main
 * button, a tab bar's tab count, a badge's number), and what breaks a rule is
 * reported once per key, console.error for errors, console.warn for warnings.
 * A screen is a Page or an open Sheet / Dialog (DesignScope); anything outside
 * one counts as one screen. On the web the DOM rules (one-primary, tab-count)
 * are left to the rendered layout (auditDom), which sees what is on screen.
 */

/** A tree finding, in the overlay's shape. */
export type TreeFinding = { rule: string; message: string; fix: string; severity: Severity; suppressed?: string };

export type DesignRegistry = {
  /** Registers a main button in a screen; returns the unregister. */
  add: (scope: object | null, label: string) => () => void;
  /** Reports one fact for a tree rule; returns the unregister. */
  report: (rule: string, key: string, facts: Readonly<Record<string, number | string>>, silencedBy?: string) => () => void;
};

/** Set by the provider in development; null everywhere else (no work in production). */
export const DesignRegistryContext = createContext<DesignRegistry | null>(null);

/** The screen a component renders in: provided by Page and by overlays. */
export const DesignScope = createContext<object | null>(null);

/** Rules a RuleScope loosened here, with their reasons (native has no data-design-ignore). */
export const RuleScopeContext = createContext<Readonly<Record<string, string>>>({});

/** Used by Button: reports a primary button to the registry, if there is one. */
export const useDesignKind = (kind: string, label: string): void => {
  const registry = useContext(DesignRegistryContext);
  const scope = useContext(DesignScope);
  useEffect(() => (registry && kind === 'primary' ? registry.add(scope, label) : undefined), [registry, scope, kind, label]);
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

/** The rules the tree checks (the rulebook test checks the lists agree). */
export const TREE_RULE_IDS = ['one-primary', ...Object.keys(TREE_CHECKS)];

const DOM_TOO = new Set(['one-primary', 'tab-count']);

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
  const screens = new Map<object | null, Map<symbol, string>>();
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
    const primary = levelOf('one-primary');
    if (primary !== 'off' && !(web && DOM_TOO.has('one-primary'))) {
      const max = paramOf<number>(resolved, 'one-primary', 'max');
      for (const buttons of screens.values()) {
        const labels = [...buttons.values()];
        if (labels.length <= max) continue;
        found.push({ f: { rule: 'one-primary', message: `${labels.length} main buttons on one screen: ${labels.map((l) => `'${l}'`).join(', ')}`, fix: fixOf('one-primary'), severity: primary }, key: `one-primary:${[...labels].sort().join('|')}` });
      }
    }
    for (const [key, fact] of facts) {
      const level = levelOf(fact.rule);
      if (level === 'off' || (web && DOM_TOO.has(fact.rule))) continue;
      const message = TREE_CHECKS[fact.rule]?.(fact.facts, resolved);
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
    add: (scope, label) => {
      const token = Symbol(label);
      const buttons = screens.get(scope) ?? new Map<symbol, string>();
      screens.set(scope, buttons);
      buttons.set(token, label);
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
