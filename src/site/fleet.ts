import apexLab from '../../examples/brands/apex-lab/brand.json';
import bloomStudio from '../../examples/brands/bloom-studio/brand.json';
import cornerGym from '../../examples/brands/corner-gym/brand.json';
import ironForge from '../../examples/brands/iron-forge/brand.json';
import type { AppSpec } from '../engine/spec';
import { brandFromJson, BrandJsonSchema, type BrandJson } from '../library/brand-json';

/**
 * The example brands as the site loads them: the same brand.json files
 * `npm run apps` reads, generated in the browser in the same order, so what
 * the showcase renders is computed from the JSON on screen, not read from a
 * stored app. A test checks it matches the committed specs.
 */
export const BRAND_FILES: Readonly<Record<string, BrandJson>> = {
  'apex-lab': BrandJsonSchema.parse(apexLab),
  'bloom-studio': BrandJsonSchema.parse(bloomStudio),
  'corner-gym': BrandJsonSchema.parse(cornerGym),
  'iron-forge': BrandJsonSchema.parse(ironForge),
};

/** Every example app, each kept apart from the ones generated before it (alphabetical, like the script). */
export const generateFleet = (brands: Readonly<Record<string, BrandJson>> = BRAND_FILES): Record<string, AppSpec> => {
  const issued: AppSpec[] = [];
  const out: Record<string, AppSpec> = {};
  for (const id of Object.keys(brands).sort()) {
    const spec = brandFromJson(brands[id]!, issued);
    issued.push(spec);
    out[id] = spec;
  }
  return out;
};

/** The apps a given app was kept apart from: every example before it in the order. */
export const othersBefore = (fleet: Readonly<Record<string, AppSpec>>, id: string): AppSpec[] =>
  Object.keys(fleet)
    .sort()
    .filter((x) => x < id)
    .map((x) => fleet[x]!);
