/**
 * The fitness example domain: its catalog and brand helpers. Apps that want
 * the gym structure import from here; the library (`src/ui.ts`) never does.
 */
export { fitnessCatalog } from './catalog';
export { fitnessModel } from './model';
export { BRAND_FEATURES, BRAND_PROFILES, BRAND_PROMPT, brandFromJson, BrandJsonSchema, fitnessDomain, parseBrandJson, SKELETON_JSON, skeletonBrand, type BrandJson } from './brand';
