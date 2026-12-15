import { PROPORTIONS } from '../engine/anatomy';
import { CONTRAST_RULES, contrastRatio } from '../engine/color';
import { completeGenome, GENOME_RULES } from '../engine/components';
import { RULES, type DesignSystem } from '../engine/design-rules';
import { MOTION_RULES } from '../engine/motion';
import { FEEDBACK_RULES } from '../engine/feedback';
import { TRANSITION_RULES } from '../engine/transitions';
import { GESTURE_RULES } from '../engine/gesture';
import type { AppSpec } from '../engine/spec';
import { flattenTokens, rulesLinking, systemOf } from './engine';
import { tokenGroup, type TokenMap } from './graph';

/**
 * Which rules are attached to an element of the token map, found by
 * experiment rather than listed by hand:
 *  - a token group: nudge each of its values (halve, double, grey out a
 *    colour) and keep every rule whose verdict or message changes;
 *  - a component: rules its genes take part in, its own proportions, and the
 *    rules attached to the tokens it reads;
 *  - an input: the rules attached to the tokens it moves.
 */

export type AttachedRule = {
  id: string;
  kind: 'design' | 'motion' | 'proportion' | 'genome';
  title: string;
  source: string;
  /** null when the rule holds in this app; otherwise what is wrong. */
  message: string | null;
  /** How it is attached: directly, or through a token. */
  via: 'own' | 'token';
};

type Check = { id: string; kind: AttachedRule['kind']; title: string; source: string; run: (s: DesignSystem) => string | null };

const WCAG = 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html';

const SYSTEM_CHECKS = (scheme: 'light' | 'dark'): Check[] => [
  ...CONTRAST_RULES.map((r) => ({
    id: `contrast-${r.fg}-on-${r.bg}`,
    kind: 'design' as const,
    title: `${r.fg} on ${r.bg} reaches ${r.min}:1 contrast`,
    source: WCAG,
    run: (s: DesignSystem) => {
      const ratio = contrastRatio(s.colors[r.fg], s.colors[r.bg]);
      return ratio >= r.min ? null : `${ratio.toFixed(2)}:1`;
    },
  })),
  ...RULES.filter((r) => (r.level ?? 'error') === 'error').map((r) => ({ id: r.id, kind: 'design' as const, title: r.title, source: r.source, run: (s: DesignSystem) => r.check(s, scheme) })),
  ...MOTION_RULES.map((r) => ({ id: r.id, kind: 'motion' as const, title: r.title, source: r.source, run: (s: DesignSystem) => r.check(s.ui.motion) })),
  ...GESTURE_RULES.map((r) => ({ id: r.id, kind: 'motion' as const, title: r.title, source: r.source, run: (s: DesignSystem) => r.check(s.ui.gesture) })),
  ...TRANSITION_RULES.map((r) => ({ id: r.id, kind: 'motion' as const, title: r.title, source: r.source, run: (s: DesignSystem) => r.check(s.ui.motion) })),
  ...FEEDBACK_RULES.map((r) => ({ id: r.id, kind: 'motion' as const, title: r.title, source: r.source, run: (s: DesignSystem) => r.check(s.ui.feedback) })),
  ...PROPORTIONS.map((p) => ({
    id: p.id,
    kind: 'proportion' as const,
    title: p.title,
    source: p.source,
    // The measured value is the verdict: if a token moves it, the rule is attached.
    run: (s: DesignSystem) => {
      const v = p.measure(s);
      return `${Math.round(v * 1000) / 1000}${v >= p.range[0] && v <= p.range[1] ? '' : ' (out of range)'}`;
    },
  })),
];

/** Copy plain data, keep functions (the system holds a few) by reference. */
const cloneData = <T,>(v: T): T => {
  if (Array.isArray(v)) return v.map(cloneData) as unknown as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cloneData(x)])) as T;
  return v;
};

const setPath = (root: unknown, path: string, value: unknown) => {
  const keys = path.split('.');
  let node = root as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) node = node[k] as Record<string, unknown>;
  node[keys[keys.length - 1]!] = value;
};

const nudges = (v: unknown): unknown[] => {
  if (typeof v === 'number') return v === 0 ? [4, 1] : [v * 0.5, v * 2];
  if (typeof v === 'boolean') return [!v];
  if (typeof v === 'string' && /^(#|rgba?\()/.test(v)) return ['#808080', '#f0f0f0'];
  return [];
};

const safe = (run: () => string | null): string | null => {
  try {
    return run();
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
};

/** Rules whose verdict depends on a token group, in this app. */
export const rulesOfTokenGroup = (spec: AppSpec, group: string): AttachedRule[] => {
  const system = systemOf(spec);
  const checks = SYSTEM_CHECKS(spec.brand.scheme);
  const base = checks.map((c) => safe(() => c.run(system)));
  const paths = Object.entries(flattenTokens(system)).filter(([p]) => tokenGroup(p) === group);
  const attached = new Set<number>();
  for (const [path, value] of paths)
    for (const n of nudges(value)) {
      const moved = cloneData(system);
      setPath(moved, path, n);
      checks.forEach((c, i) => {
        if (!attached.has(i) && safe(() => c.run(moved)) !== base[i]) attached.add(i);
      });
    }
  return [...attached].sort((a, b) => a - b).map((i) => {
    const c = checks[i]!;
    const message = c.kind === 'proportion' ? (base[i]!.includes('out of range') ? base[i]! : null) : base[i] ?? null;
    return { id: c.id, kind: c.kind, title: c.title, source: c.source, message, via: 'token' as const };
  });
};

/** Rules attached to any node of the map (see the file comment). */
export const rulesOfNode = (map: TokenMap, spec: AppSpec, nodeId: string): AttachedRule[] => {
  if (nodeId.startsWith('tk:')) return rulesOfTokenGroup(spec, nodeId.slice(3));
  const viaTokens = (groups: string[]) => {
    const out = new Map<string, AttachedRule>();
    for (const g of groups) for (const r of rulesOfTokenGroup(spec, g)) out.set(r.id, r);
    return [...out.values()];
  };
  if (nodeId.startsWith('in:')) return viaTokens(map.edges.filter((e) => e.from === nodeId).map((e) => e.to.slice(3)));
  const component = nodeId.slice(2);
  const genome = completeGenome(spec.components, spec.tokens);
  const system = systemOf(spec);
  const own: AttachedRule[] = [
    ...rulesLinking(genome, spec.tokens, component).map((id) => {
      const r = GENOME_RULES.find((x) => x.id === id)!;
      return { id, kind: 'genome' as const, title: r.title, source: r.source, message: r.check(genome, spec.tokens), via: 'own' as const };
    }),
    ...PROPORTIONS.filter((p) => p.component === component).map((p) => {
      const v = p.measure(system);
      return { id: p.id, kind: 'proportion' as const, title: p.title, source: p.source, message: v >= p.range[0] && v <= p.range[1] ? null : `${v.toFixed(2)} outside ${p.range[0]}–${p.range[1]}`, via: 'own' as const };
    }),
  ];
  const ownIds = new Set(own.map((r) => r.id));
  const groups = map.edges.filter((e) => e.to === nodeId && e.from.startsWith('tk:')).map((e) => e.from.slice(3));
  return [...own, ...viaTokens(groups).filter((r) => !ownIds.has(r.id))];
};
