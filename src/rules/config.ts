import type { ProtectedRuleId, RuntimeParams, RuntimeRuleId } from './catalogue';
import { RULEBOOK } from './registry';
import type { Category, Level, Param, ParamValue, ResolvedRule, ResolvedRules } from './types';

/**
 * Rule configuration, in layers. Lowest to highest:
 *
 *  1. library   the rulebook's own severity and params;
 *  2. preset    `recommended` (the library), `strict`, `relaxed`;
 *  3. brand     a brand JSON's `rules`: may tighten (raise a level, move a param
 *               within its bounds), never loosen; a brand is data, often written
 *               by a model, so it cannot switch checks off;
 *  4. app       `<AppgenomeProvider rules>` (usually from appgenome.rules.ts):
 *               final, can set any rule to any level, but an accessibility rule
 *               (protected) loosened needs a `reason`, and params stay in bounds;
 *  5. scope     `<RuleScope>` / `data-design-ignore`: narrower, not higher; it may
 *               loosen only what the app left unlocked (and a protected rule only
 *               with a reason).
 */

export type RuleOptions<P> = { level?: Level; params?: Partial<P>; reason?: string; lock?: boolean };
export type RuleSetting<P = Record<string, ParamValue>> = Level | readonly [Level, Partial<P>] | RuleOptions<P>;

/** A protected rule can be tightened or tuned freely; loosened only with a reason. */
type Loosened<P> = { level: 'off' | 'info' | 'warn'; reason: string; params?: Partial<P>; lock?: boolean };
export type ProtectedSetting<P> = 'error' | readonly ['error', Partial<P>] | { level?: 'error'; params?: Partial<P>; lock?: boolean; reason?: string } | Loosened<P>;

type KnownRules = { [K in RuntimeRuleId]?: K extends ProtectedRuleId ? ProtectedSetting<RuntimeParams<K>> : RuleSetting<RuntimeParams<K>> };
/** Rules by id: the runtime ones typed (params, protected), generation ones by name. */
export type RulesMap = KnownRules & { readonly [id: string]: RuleSetting | undefined };

export type Preset = 'recommended' | 'strict' | 'relaxed';

export type RuleConfig = {
  extends?: Preset | readonly Preset[];
  rules?: RulesMap;
  /** Bulk levels; cannot loosen a protected rule. */
  categories?: Partial<Record<Category, Level>>;
  /** Scopes (RuleScope, data-design-ignore) may loosen nothing. */
  lockAll?: boolean;
  /** CSS selectors whose subtrees are never audited (third-party widgets). */
  ignoreSelectors?: readonly string[];
  /** Interaction rules (focus, reduced motion): CI scripts with --deep. */
  deep?: boolean;
};

/** A brand JSON's rules: tighten only. */
export type BrandRules = Readonly<Record<string, Level | readonly [Level, Record<string, ParamValue>]>>;

/** Typed identity, so `appgenome.rules.ts` gets ids, params and the protected checks from the editor. */
export const defineRules = <C extends RuleConfig>(config: C): C => config;

const RANK: Record<Level, number> = { off: 0, info: 1, warn: 2, error: 3 };

export const PRESETS: Readonly<Record<Preset, (r: ResolvedRule) => Level>> = {
  recommended: (r) => r.level,
  strict: (r) => (r.level === 'warn' ? 'error' : r.level === 'info' ? 'warn' : r.level),
  relaxed: (r) => (r.protected ? r.level : r.level === 'error' ? 'warn' : r.level === 'info' ? 'off' : r.level),
};

/** Reads `ui.hit` out of a theme, if it is a number there. */
const tokenValue = (theme: unknown, path: string): number | undefined => {
  let node: unknown = theme;
  for (const k of path.split('.')) {
    if (!node || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[k];
  }
  return typeof node === 'number' ? node : undefined;
};

const clamp = (p: Param, v: ParamValue): { value: ParamValue; clamped: boolean } => {
  if (typeof v !== 'number') return { value: v, clamped: false };
  const lo = p.min ?? -Infinity;
  const hi = p.max ?? Infinity;
  const value = Math.min(hi, Math.max(lo, v));
  return { value, clamped: value !== v };
};

type Normal = { level?: Level; params?: Record<string, ParamValue>; reason?: string; lock?: boolean };
const normalise = (s: RuleSetting | BrandRules[string] | undefined): Normal => {
  if (s === undefined) return {};
  if (typeof s === 'string') return { level: s as Level };
  if (Array.isArray(s)) return { level: s[0] as Level, params: (s[1] ?? {}) as Record<string, ParamValue> };
  const o = s as RuleOptions<Record<string, ParamValue>>;
  return { level: o.level, params: o.params as Record<string, ParamValue> | undefined, reason: o.reason, lock: o.lock };
};

/** The theme's colour roles as plain JSON (role -> hex), when the theme has them. */
const coloursOf = (theme: unknown): Record<string, string> | undefined => {
  const c = (theme as { colors?: unknown } | undefined)?.colors;
  if (!c || typeof c !== 'object') return undefined;
  const out = Object.fromEntries(Object.entries(c as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string' && /^#[0-9a-f]{6}$/i.test(e[1])));
  return Object.keys(out).length > 0 ? out : undefined;
};

/** The library's rules, before any configuration; params follow the theme's tokens when one is given. */
export const libraryRules = (theme?: unknown): Record<string, ResolvedRule> =>
  Object.fromEntries(
    Object.entries(RULEBOOK).map(([id, meta]) => {
      const params: Record<string, ParamValue> = {};
      for (const [name, p] of Object.entries(meta.params ?? {})) {
        const fromToken = p.token && theme ? tokenValue(theme, p.token) : undefined;
        params[name] = fromToken !== undefined ? clamp(p, fromToken).value : p.default;
      }
      return [id, { level: meta.severity, params, locked: false, protected: meta.protected === true, by: 'library' as const }];
    }),
  );

/**
 * Every rule after the brand and app layers. Plain JSON: the overlay, the native
 * registry and the screen scripts all read it, and `auditDom` takes it as it is.
 */
export const resolveRules = (layers: { brand?: BrandRules; app?: RuleConfig } = {}, theme?: unknown): ResolvedRules => {
  const rules = libraryRules(theme);
  const problems: { rule: string; message: string }[] = [];
  const app = layers.app ?? {};

  // Preset.
  const presets = app.extends === undefined ? [] : typeof app.extends === 'string' ? [app.extends] : app.extends;
  for (const preset of presets) {
    const apply = PRESETS[preset as Preset];
    if (!apply) {
      problems.push({ rule: 'unknown-rule', message: `Unknown preset '${preset}'` });
      continue;
    }
    for (const r of Object.values(rules)) {
      const level = apply(r);
      if (level !== r.level) Object.assign(r, { level, by: 'preset' as const });
    }
  }

  const setParams = (id: string, given: Record<string, ParamValue> | undefined, target: ResolvedRule) => {
    if (!given) return;
    const meta = RULEBOOK[id]!;
    for (const [name, v] of Object.entries(given)) {
      const p = meta.params?.[name];
      if (!p) {
        problems.push({ rule: 'unknown-rule', message: `'${id}' has no param '${name}'` });
        continue;
      }
      const { value, clamped } = clamp(p, v);
      if (clamped) problems.push({ rule: 'refused-override', message: `'${id}' ${name} ${String(v)} is outside ${p.min ?? '…'}–${p.max ?? '…'}; using ${String(value)}` });
      target.params[name] = value;
    }
  };

  // Brand: tighten only.
  for (const [id, setting] of Object.entries(layers.brand ?? {})) {
    const r = rules[id];
    if (!r) {
      problems.push({ rule: 'unknown-rule', message: `The brand configures '${id}', which is not a rule` });
      continue;
    }
    const n = normalise(setting);
    if (n.level !== undefined) {
      if (RANK[n.level] < RANK[r.level]) problems.push({ rule: 'refused-override', message: `A brand may only tighten rules: '${id}' stays ${r.level}, not ${n.level}` });
      else Object.assign(r, { level: n.level, by: 'brand' as const });
    }
    setParams(id, n.params, r);
  }

  // App root: final.
  const loosen = (id: string, r: ResolvedRule, level: Level, reason: string | undefined, via: string): void => {
    if (r.protected && RANK[level] < RANK[r.level] && !reason) {
      problems.push({ rule: 'missing-reason', message: `'${id}' is an accessibility rule: ${via} it to ${level} needs a reason` });
      return;
    }
    Object.assign(r, { level, by: 'app' as const, ...(reason ? { reason } : {}) });
  };
  for (const [category, level] of Object.entries(app.categories ?? {})) {
    for (const [id, meta] of Object.entries(RULEBOOK)) {
      if (meta.category !== category || level === undefined) continue;
      const r = rules[id]!;
      if (r.protected && RANK[level] < RANK[r.level]) continue; // bulk settings never loosen a protected rule
      Object.assign(r, { level, by: 'app' as const });
    }
  }
  for (const [id, setting] of Object.entries(app.rules ?? {})) {
    const r = rules[id];
    if (!r) {
      problems.push({ rule: 'unknown-rule', message: `The app configures '${id}', which is not a rule` });
      continue;
    }
    const n = normalise(setting);
    if (n.level !== undefined) loosen(id, r, n.level, n.reason, 'setting');
    else if (n.reason) r.reason = n.reason;
    setParams(id, n.params, r);
    if (n.lock) r.locked = true;
    if (n.level === undefined && n.params) r.by = 'app';
  }
  if (app.lockAll) for (const r of Object.values(rules)) r.locked = true;

  const colours = coloursOf(theme);
  return { rules, ignoreSelectors: app.ignoreSelectors ?? [], deep: app.deep ?? false, problems, ...(colours ? { colours } : {}) };
};

/**
 * May a scope (RuleScope, data-design-ignore) loosen this rule? Not when the app
 * locked it, and a protected rule only with a reason.
 */
export const scopeMayLoosen = (resolved: ResolvedRules, id: string, reason?: string): { ok: true } | { ok: false; why: string } => {
  const r = resolved.rules[id];
  if (!r) return { ok: false, why: `'${id}' is not a rule` };
  if (r.locked) return { ok: false, why: `'${id}' is locked in the app rules` };
  if (r.protected && !reason) return { ok: false, why: `'${id}' is an accessibility rule: give a reason` };
  return { ok: true };
};

/** The level a rule ended at, `off` for an unknown id. */
export const levelOf = (resolved: ResolvedRules | null | undefined, id: string): Level => resolved?.rules[id]?.level ?? RULEBOOK[id]?.severity ?? 'off';

/** A param after configuration, or the library default. */
export const paramOf = <T extends ParamValue>(resolved: ResolvedRules | null | undefined, id: string, name: string): T => (resolved?.rules[id]?.params[name] ?? RULEBOOK[id]?.params?.[name]?.default) as T;

/** The generation-time rules an app changed: part of any cache key of what they generate. */
export const generationKey = (resolved: ResolvedRules | null | undefined): string => {
  if (!resolved) return '';
  const changed = Object.entries(resolved.rules).filter(([id, r]) => RULEBOOK[id]?.where.includes('genome') && r.by !== 'library');
  return changed.length ? JSON.stringify(changed) : '';
};

/**
 * The old `designCheck={{ ignore, minText }}` as app rules. Ignored accessibility
 * rules keep working (with the old option as their reason).
 */
export const legacyDesignCheck = (option: { ignore?: readonly string[]; minText?: number } | undefined): RuleConfig | undefined => {
  if (!option || (!option.ignore?.length && option.minText === undefined)) return undefined;
  const rules: Record<string, RuleSetting> = {};
  for (const id of option.ignore ?? []) rules[id] = { level: 'off', reason: 'designCheck.ignore (use the rules prop)' };
  if (option.minText !== undefined) rules['tiny-text'] = { ...(typeof rules['tiny-text'] === 'object' ? (rules['tiny-text'] as object) : {}), params: { min: option.minText } };
  return { rules };
};

/**
 * The field rules as the generator's Field reads them (engine/behaviour.ts
 * FieldTuning): which are off, and their limits. Undefined when the app left
 * them all as the library has them, so the default path stays the same.
 */
export const fieldTuning = (resolved: ResolvedRules | null | undefined): { off: ReadonlySet<string>; params: Readonly<Record<string, Readonly<Record<string, ParamValue>>>> } | undefined => {
  if (!resolved) return undefined;
  const ids = Object.keys(RULEBOOK).filter((id) => RULEBOOK[id]!.stage === 'field');
  if (ids.every((id) => resolved.rules[id]?.by === 'library')) return undefined;
  return { off: new Set(ids.filter((id) => resolved.rules[id]?.level === 'off')), params: Object.fromEntries(ids.map((id) => [id, resolved.rules[id]?.params ?? {}])) };
};

/** The rules resolveRules itself reports (configuration problems). */
export const CONFIG_RULE_IDS = ['unknown-rule', 'missing-reason', 'refused-override'] as const;

/** Two app configs as one (the second wins per rule). */
export const mergeRuleConfigs = (a: RuleConfig | undefined, b: RuleConfig | undefined): RuleConfig | undefined => {
  if (!a) return b;
  if (!b) return a;
  return { ...a, ...b, rules: { ...(a.rules ?? {}), ...(b.rules ?? {}) }, categories: { ...(a.categories ?? {}), ...(b.categories ?? {}) } };
};
