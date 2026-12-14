import { defineDomain, featuresOf, profilesOf } from '../../engine/domain';
import { fitnessModel } from './model';
import type { AppSpec } from '../../engine/spec';
import { appBrandPrompt, appBrandSchema, appFromJson, parseAppBrandJson, skeletonAppFor, skeletonJsonFor, type BrandJson, type BrandJsonResult } from '../../library/brand-json';
import { fitnessCatalog } from './catalog';
import { TrendsSchema } from '../../engine/tuning';
import trendsJson from './trends.json';

/**
 * Fitness as an appgenome domain: gyms, studios and boxes. It is built only
 * from the library's public extension point (defineDomain + the app* brand
 * functions), the way any other domain would be. Nothing in the library core
 * imports from here.
 */
export const fitnessDomain = defineDomain({ id: 'fitness', label: 'Fitness', catalog: fitnessCatalog, model: fitnessModel, trends: TrendsSchema.parse(trendsJson) });

/** Feature switches the fitness business logic knows. Anything else in the JSON is refused. */
export const BRAND_FEATURES: readonly string[] = featuresOf(fitnessCatalog);
/** Kinds of gym the catalog has patterns for. */
export const BRAND_PROFILES = profilesOf(fitnessCatalog);

/** The fitness brand: the design brand plus the kind of gym and the features it runs. */
export const BrandJsonSchema = appBrandSchema(fitnessDomain);
/** The prompt that turns a gym's logo and a photo into a fitness brand JSON. */
export const BRAND_PROMPT = appBrandPrompt(fitnessDomain);
export const parseBrandJson = (text: string): BrandJsonResult => parseAppBrandJson(fitnessDomain, text);
/** A gym's whole app (navigation, screens, design) from its brand JSON. */
export const brandFromJson = (brand: BrandJson, others: readonly AppSpec[] = []): AppSpec => appFromJson(fitnessDomain, brand, others);
/** The fitness skeleton: grey design, every gym feature on. */
export const SKELETON_JSON: BrandJson = skeletonJsonFor(fitnessDomain);
export const skeletonBrand = (): AppSpec => skeletonAppFor(fitnessDomain);

export type { BrandJson };
