import { COMPONENTS, type Level } from '../engine/components';
import type { AppSpec } from '../engine/spec';
import { PLATFORMS, type DesignPlatform } from '../engine/platform';
import { genomeFor, specFor } from '../engine/platform-spec';
import { experiment, flattenTokens, KNOB_OPTIONS, FONT_OPTIONS, KNOBS, PROPORTION_STEPS, systemOf, tokensOf, type Change, type Knob } from './engine';

/**
 * The token map: inputs → token groups → atoms → molecules → organisms.
 * Nothing here is a hand-drawn diagram. Input → token edges come from
 * experiments (turn the input through its options, see which groups move);
 * token → component edges from the tokens each component reads; component →
 * component edges from what each component is built from.
 */

export type Column = 'input' | 'token' | Level;
export const COLUMNS: readonly Column[] = ['input', 'token', 'atom', 'molecule', 'organism'];

export type MapNode = { id: string; column: Column; label: string };
export type MapEdge = { from: string; to: string };
export type TokenMap = { nodes: MapNode[]; edges: MapEdge[] };

/** Group a flattened token path: `ui.motion.roles.enter.duration` -> `motion.enter`, `colors.accent` -> `color.accent`. */
export const tokenGroup = (path: string): string => {
  const s = path.split('.');
  if (path.startsWith('ui.motion.roles.')) return `motion.${s[3]}`;
  if (path.startsWith('ui.motion')) return 'motion';
  if (s[0] === 'ui') return s[1]!;
  if (s[0] === 'colors') return `color.${s[1]}`;
  return s[0]!;
};

/** A token group as the docs and code name it: its path on the theme (`ui.space`, `colors.accentText`, `ui.motion.roles.enter`). */
export const tokenLabel = (path: string): string => {
  const s = path.split('.');
  if (path.startsWith('ui.motion.roles.')) return s.slice(0, 4).join('.');
  if (path.startsWith('ui.motion')) return 'ui.motion';
  if (s[0] === 'ui' || s[0] === 'colors') return s.slice(0, 2).join('.');
  return s[0]!;
};

const optionsOf = (knob: Knob, spec: AppSpec): readonly (string | number)[] =>
  knob === 'font' ? FONT_OPTIONS : knob === 'proportion' ? PROPORTION_STEPS : knob === 'primary' ? [spec.brand.primary, '#2563eb', '#e4572e', '#16a34a'] : knob === 'secondary' ? ['#2563eb', '#e4572e', '#16a34a'] : KNOB_OPTIONS[knob];

const nodeId = { input: (k: string) => `in:${k}`, token: (g: string) => `tk:${g}`, component: (c: string) => `c:${c}` };
export const ids = nodeId;

export const buildTokenMap = (spec: AppSpec): TokenMap => {
  const flat = flattenTokens(systemOf(spec));
  const read = new Map<string, Set<string>>();
  const label = new Map<string, string>();
  for (const c of COMPONENTS) {
    const paths = tokensOf(c.id, flat).map(([p]) => p);
    for (const p of paths) label.set(tokenGroup(p), tokenLabel(p));
    read.set(c.id, new Set(paths.map(tokenGroup)));
  }
  const shown = new Set([...read.values()].flatMap((s) => [...s]));

  const edges: MapEdge[] = [];
  for (const knob of KNOBS) {
    const moved = new Set<string>();
    for (const o of optionsOf(knob, spec)) for (const ch of experiment(spec, knob, o).changes) moved.add(tokenGroup(ch.path));
    for (const g of moved) if (shown.has(g)) edges.push({ from: nodeId.input(knob), to: nodeId.token(g) });
  }
  // The platform also picks each component's native variant (its genes), not only token values: a link straight to every component whose genes differ between platforms.
  for (const c of platformComponents(spec)) edges.push({ from: nodeId.input('platform'), to: nodeId.component(c) });
  for (const [c, groups] of read) for (const g of groups) edges.push({ from: nodeId.token(g), to: nodeId.component(c) });
  for (const c of COMPONENTS) for (const u of c.uses) edges.push({ from: nodeId.component(u), to: nodeId.component(c.id) });

  const tokens = [...shown].sort((a, b) => a.localeCompare(b));
  const nodes: MapNode[] = [
    ...KNOBS.map((k) => ({ id: nodeId.input(k), column: 'input' as const, label: k })),
    ...tokens.map((g) => ({ id: nodeId.token(g), column: 'token' as const, label: label.get(g) ?? g })),
    ...COMPONENTS.map((c) => ({ id: nodeId.component(c.id), column: c.level, label: c.label })),
  ];
  return { nodes, edges };
};

/** Components whose genes differ between two genomes. */
const genesMoved = (a: Record<string, Record<string, string>>, b: Record<string, Record<string, string>>): string[] =>
  COMPONENTS.map((c) => c.id).filter((id) => JSON.stringify(a[id] ?? {}) !== JSON.stringify(b[id] ?? {}));

/** Components whose variant changes with the platform, over every pair of platforms. */
const platformComponents = (spec: AppSpec): string[] => {
  const genomes = PLATFORMS.map((p) => genomeFor(specFor(spec, p)));
  return [...new Set(genomes.flatMap((g, i) => genomes.slice(i + 1).flatMap((h) => genesMoved(g, h))))];
};

/** Components whose variant changes when this spec is drawn for another platform. */
export const platformGeneChanges = (spec: AppSpec, to: DesignPlatform): string[] => genesMoved(genomeFor(spec), genomeFor(specFor(spec, to)));

/** Everything downstream of a node (what a change there can reach). */
export const downstream = (map: TokenMap, start: readonly string[]): Set<string> => {
  const out = new Set(start);
  const queue = [...start];
  while (queue.length > 0) {
    const n = queue.shift()!;
    for (const e of map.edges) if (e.from === n && !out.has(e.to)) { out.add(e.to); queue.push(e.to); }
  }
  return out;
};

/** Everything upstream of a node (what it is made from). */
export const upstream = (map: TokenMap, start: readonly string[]): Set<string> => {
  const out = new Set(start);
  const queue = [...start];
  while (queue.length > 0) {
    const n = queue.shift()!;
    for (const e of map.edges) if (e.to === n && !out.has(e.from)) { out.add(e.from); queue.push(e.from); }
  }
  return out;
};

/**
 * One change, as a chain: the input, the token groups whose values moved
 * (with every before → after), the components reading them, and the
 * components built from those. `step` is how many links from the input,
 * which the map uses to play the change as a wave.
 */
export type Chain = { changes: Change[]; step: Map<string, number> };

export const chainOf = (map: TokenMap, spec: AppSpec, knob: Knob, to: string | number): Chain => {
  const { changes } = experiment(spec, knob, to);
  const moved = new Set(changes.map((c) => nodeId.token(tokenGroup(c.path))));
  const step = new Map<string, number>([[nodeId.input(knob), 0]]);
  for (const t of moved) if (map.nodes.some((n) => n.id === t)) step.set(t, 1);
  // A platform also swaps components' variants directly: those components change at the same step as the tokens.
  if (knob === 'platform') for (const c of platformGeneChanges(spec, to as DesignPlatform)) if (map.nodes.some((n) => n.id === nodeId.component(c))) step.set(nodeId.component(c), 1);
  // Breadth-first from the moved tokens only: a component changes when a token it reads moved or a part it uses changed.
  let frontier = [...step.keys()].filter((k) => k.startsWith('tk:') || k.startsWith('c:'));
  let depth = 1;
  while (frontier.length > 0) {
    depth += 1;
    const next: string[] = [];
    for (const n of frontier)
      for (const e of map.edges)
        if (e.from === n && !step.has(e.to)) {
          step.set(e.to, depth);
          next.push(e.to);
        }
    frontier = next;
  }
  return { changes, step };
};
