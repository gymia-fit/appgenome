/**
 * npm run fleet [-- --n 3000 --k 8]
 *
 * Simulates a fleet of N gyms with random brand vectors and shows what the
 * diversity term buys at scale:
 *   1. Rust finds each brand's k nearest brands (the apps it could be confused with).
 *   2. Every app is generated twice: alone, and with its already-issued nearest
 *      neighbours as `others`.
 *   3. Reports how structurally different each app is from its nearest neighbours.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { generateSpec, structuralDistance } from '../src/engine/generate';
import type { AppSpec } from '../src/engine/spec';
import { seededRandom, STYLE_DIMS, vec, type StyleVector } from '../src/engine/vector';
import { runNative } from './native';

const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : fallback;
};
const N = arg('n', 3000);
const K = arg('k', 8);

const random = seededRandom(2026);
const PRIMARIES = ['#ff4d1a', '#699476', '#2563eb', '#7c3aed', '#0f8b8d', '#e11d48', '#c9a227', '#1c1c1c'] as const;
const brands = Array.from({ length: N }, (_, i) => ({
  id: `gym-${i}`,
  vector: vec(Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as StyleVector),
  primary: PRIMARIES[i % PRIMARIES.length]!,
}));

const dir = mkdtempSync(join(tmpdir(), 'appgenome-fleet-'));
const file = join(dir, 'brands.json');
writeFileSync(file, JSON.stringify(brands.map(({ id, vector }) => ({ id, vector }))));

const t0 = performance.now();
const rows = JSON.parse(runNative(['fleet', file, '--k', String(K)])) as { id: string; neighbours: { id: string; similarity: number }[] }[];
const rustMs = performance.now() - t0;
rmSync(dir, { recursive: true, force: true });
const neighboursOf = new Map(rows.map((r) => [r.id, r.neighbours]));

const generate = (withDiversity: boolean) => {
  const issued = new Map<string, AppSpec>();
  for (const b of brands) {
    const others = withDiversity
      ? (neighboursOf.get(b.id) ?? []).map((n) => issued.get(n.id)).filter((s): s is AppSpec => s !== undefined)
      : [];
    issued.set(b.id, generateSpec({ id: b.id, name: b.id, primary: b.primary, vector: b.vector, features: { community: true, shop: true } }, fitnessCatalog, { others, diversityWeight: 0.6 }));
  }
  return issued;
};

const t1 = performance.now();
const plain = generate(false);
const diverse = generate(true);
const tsMs = performance.now() - t1;

const report = (label: string, issued: Map<string, AppSpec>) => {
  let sum = 0;
  let pairs = 0;
  let clones = 0;
  for (const b of brands) {
    const nearest = neighboursOf.get(b.id)?.[0];
    if (!nearest) continue;
    const d = structuralDistance(issued.get(b.id)!, issued.get(nearest.id)!);
    sum += d;
    pairs += 1;
    if (d === 0) clones += 1;
  }
  const navs = new Map<string, number>();
  for (const s of issued.values()) navs.set(s.navigation.archetype, (navs.get(s.navigation.archetype) ?? 0) + 1);
  console.log(`${label.padEnd(16)} mean distance to nearest brand ${(sum / pairs).toFixed(3)}   structural clones ${clones}/${pairs}   navs ${[...navs].map(([k, v]) => `${k}:${v}`).join(' ')}`);
};

console.log(`fleet of ${N} gyms, k=${K}: Rust nearest-neighbour search ${rustMs.toFixed(0)} ms, TS generation x2 ${tsMs.toFixed(0)} ms\n`);
report('no diversity', plain);
report('with diversity', diverse);
