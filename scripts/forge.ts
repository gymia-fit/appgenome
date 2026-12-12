/**
 * npm run forge [brand-id ...]
 *
 * Measures a brand instead of asking a model. For every folder in
 * examples/brands (or the ids given):
 *   logo.png + photo.png --(Rust: k-means in OKLab)--> primary colour + style vector
 * written into that folder's brand.json, then the same step as `npm run apps`:
 *   brand.json --(engine)--> src/apps/<id>.spec.json
 * The rest of brand.json (name, tagline, profile, features) is kept as written.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { structuralDistance } from '../src/engine/generate';
import { phenotypeDistance } from '../src/engine/phenotype';
import { qualityOf } from '../src/engine/quality';
import { validateSpec } from '../src/engine/validate';
import { STYLE_DIMS } from '../src/engine/vector';
import { APPS, BRANDS, brandIds, buildFleet, renderRegistry, renderSpec } from './apps';
import { analyseImages } from './native';

const wanted = process.argv.slice(2);
for (const id of brandIds().filter((x) => wanted.length === 0 || wanted.includes(x))) {
  const file = join(BRANDS, id, 'brand.json');
  const brand = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  const dna = analyseImages(join(BRANDS, id, 'logo.png'), join(BRANDS, id, 'photo.png'));
  const vector = Object.fromEntries(STYLE_DIMS.map((d) => [d, Math.round((dna.vector[d] ?? 0.5) * 1000) / 1000]));
  writeFileSync(file, `${JSON.stringify({ ...brand, primary: dna.primary, vector }, null, 2)}\n`);
  console.log(`measured ${id}: ${dna.primary}`);
}

let failed = false;
const fleet = buildFleet();
for (const { id, spec } of fleet) {
  writeFileSync(join(APPS, `${id}.spec.json`), renderSpec(spec));
  const issues = validateSpec(spec, fitnessCatalog);
  console.log(`\n${spec.brand.name} (${id})  fingerprint ${spec.fingerprint}`);
  console.log(`  nav ${spec.navigation.archetype}: ${spec.navigation.destinations.join(' / ')}${spec.navigation.primaryAction ? `  [+ ${spec.navigation.primaryAction}]` : ''}`);
  for (const [intent, screen] of Object.entries(spec.screens)) console.log(`  ${intent.padEnd(10)} ${screen.archetype}${screen.blocks.length ? `  [${screen.blocks.join(', ')}]` : ''}`);
  for (const issue of issues) console.log(`  ${issue.level.toUpperCase()} ${issue.code} ${issue.path}: ${issue.message}`);
  if (issues.some((i) => i.level === 'error')) failed = true;
}
const specs = fleet.map((f) => f.spec);
console.log('\ndistance          structural  phenotype');
for (let i = 0; i < specs.length; i += 1) {
  for (let j = i + 1; j < specs.length; j += 1) {
    const [a, b] = [specs[i]!, specs[j]!];
    console.log(`  ${a.brand.id} <-> ${b.brand.id}: ${structuralDistance(a, b).toFixed(2)}  ${phenotypeDistance(a, b, fitnessCatalog).total.toFixed(2)}`);
  }
}
console.log('\nquality');
for (const spec of specs) console.log(`  ${spec.brand.id.padEnd(14)} ${qualityOf(spec, fitnessCatalog).score.toFixed(2)}`);
writeFileSync(join(APPS, 'index.ts'), renderRegistry(fleet.map((f) => f.id)));
if (failed) process.exitCode = 1;
