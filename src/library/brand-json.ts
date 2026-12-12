import { z } from 'zod';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { generateSpec } from '../engine/generate';
import type { AppSpec } from '../engine/spec';
import { STYLE_DIMS, type StyleVector } from '../engine/vector';

/**
 * The brand as data. Everything a generated app needs from the business is in
 * one JSON object: who it is, its colour, its style (eight numbers) and which
 * features it runs. An AI model can write it from a logo and a photo with
 * BRAND_PROMPT; the engine turns it into the whole app. No design is written
 * by hand, and the business logic never sees it.
 */

/** What each style dimension means, for people and for the model writing the JSON. */
export const STYLE_MEANING: Readonly<Record<(typeof STYLE_DIMS)[number], string>> = {
  energy: 'intensity, speed, power (0 = gentle, 1 = explosive)',
  calm: 'quiet, restful, unhurried (0 = loud, 1 = serene)',
  warmth: 'warm, human colours and tone (0 = cool, clinical, 1 = warm, friendly)',
  minimalism: 'how little is on show (0 = busy, 1 = spare)',
  density: 'how much information at once (0 = airy, 1 = packed with numbers)',
  community: 'how social the brand is (0 = solo, 1 = all about the group)',
  premium: 'price and polish (0 = budget, everyday, 1 = luxury)',
  playfulness: 'humour and fun (0 = serious, 1 = playful)',
};

const collectFeatures = (): string[] => {
  const out = new Set<string>();
  const scan = (items: readonly { requiresFeature?: string }[]) => items.forEach((i) => i.requiresFeature && out.add(i.requiresFeature));
  scan(fitnessCatalog.intents);
  scan(fitnessCatalog.screens);
  (fitnessCatalog.profiles ?? []).forEach((p) => Object.keys(p.features ?? {}).forEach((k) => out.add(k)));
  return [...out].sort();
};

/** Feature switches the business logic knows. Anything else in the JSON is refused. */
export const BRAND_FEATURES: readonly string[] = collectFeatures();
/** Kinds of business the catalog has patterns for. */
export const BRAND_PROFILES: readonly { id: string; label: string }[] = (fitnessCatalog.profiles ?? []).map((p) => ({ id: p.id, label: p.label }));

const unit = z.number().min(0, 'between 0 and 1').max(1, 'between 0 and 1');

export const BrandJsonSchema = z
  .object({
    name: z.string().min(1, 'the business name is required').max(30, 'at most 30 characters'),
    tagline: z.string().max(80, 'at most 80 characters').optional(),
    primary: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'a 6-digit hex colour like "#2f6fdb"'),
    scheme: z.enum(['light', 'dark']).nullable().optional(),
    vector: z.object(Object.fromEntries(STYLE_DIMS.map((d) => [d, unit])) as Record<(typeof STYLE_DIMS)[number], typeof unit>).strict(),
    profile: z.enum(BRAND_PROFILES.map((p) => p.id) as [string, ...string[]]).nullable().optional(),
    features: z
      .record(z.string(), z.boolean())
      .optional()
      .refine((f) => !f || Object.keys(f).every((k) => BRAND_FEATURES.includes(k)), { message: `known features: ${BRAND_FEATURES.join(', ')}` }),
  })
  .strict();

export type BrandJson = z.infer<typeof BrandJsonSchema>;

export type BrandJsonResult = { ok: true; brand: BrandJson } | { ok: false; errors: string[] };

/** Reads JSON text (as pasted from a model, code fences allowed) and checks it against the schema. */
export const parseBrandJson = (text: string): BrandJsonResult => {
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch (e) {
    return { ok: false, errors: [`Not valid JSON: ${(e as Error).message}`] };
  }
  const parsed = BrandJsonSchema.safeParse(raw);
  if (parsed.success) return { ok: true, brand: parsed.data };
  return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join('.') || 'brand'}: ${i.message}`) };
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'brand';

/**
 * The whole app design from a brand JSON: navigation, screens, tokens,
 * component genes, motion. Deterministic. Pass `others` (apps already issued
 * in the same fleet) and the engine keeps this one apart from them.
 */
export const brandFromJson = (brand: BrandJson, others: readonly AppSpec[] = []): AppSpec =>
  generateSpec(
    {
      id: slug(brand.name),
      name: brand.name,
      tagline: brand.tagline ?? '',
      primary: brand.primary as `#${string}`,
      scheme: brand.scheme ?? null,
      vector: brand.vector as StyleVector,
      features: brand.features ?? {},
      profile: brand.profile ?? null,
    },
    fitnessCatalog,
    others.length ? { others: [...others], diversityWeight: FLEET_DIVERSITY } : {},
  );

/** How hard a fleet pushes each new app away from the ones before it (scripts/apps.ts uses the same). */
export const FLEET_DIVERSITY = 0.6;

/** The brand JSON of an app the engine generated: what you would paste to get it again. */
export const brandJsonOf = (spec: AppSpec): BrandJson => ({
  name: spec.brand.name,
  ...(spec.brand.tagline ? { tagline: spec.brand.tagline } : {}),
  primary: spec.brand.primary,
  scheme: spec.brand.scheme,
  vector: spec.brand.vector,
  profile: spec.brand.profile,
  features: spec.brand.features,
});

/**
 * No brand yet: the skeleton. Neutral greys with a dark ink accent (so a primary
 * button still reads as enabled, not greyed out), middle of every style dimension,
 * every feature on, so the structure and the business logic show and nothing
 * looks like a design decision.
 */
export const SKELETON_JSON: BrandJson = {
  name: 'Skeleton',
  tagline: 'No brand yet',
  primary: '#2b2f36',
  scheme: 'light',
  vector: Object.fromEntries(STYLE_DIMS.map((d) => [d, 0.5])) as BrandJson['vector'],
  profile: null,
  features: Object.fromEntries(BRAND_FEATURES.map((f) => [f, true])),
};

export const skeletonBrand = (): AppSpec => brandFromJson(SKELETON_JSON);

/** The prompt that turns a logo and a photo into a brand JSON. Paste it into any model that reads images. */
export const BRAND_PROMPT = `You are measuring a brand for a design engine. I will attach the business's logo and one photo of the place (or describe them).

Reply with ONE JSON object and nothing else. Schema:

{
  "name": string, the business name as written in the logo (max 30 characters),
  "tagline": string, optional, a short line in the brand's voice (max 80 characters),
  "primary": string, the brand's main colour as a 6-digit hex like "#2f6fdb", taken from the logo,
  "scheme": "light" | "dark" | null, null unless the brand is clearly one of them,
  "vector": {
${STYLE_DIMS.map((d) => `    "${d}": number 0..1, ${STYLE_MEANING[d]}`).join(',\n')}
  },
  "profile": ${BRAND_PROFILES.map((p) => `"${p.id}"`).join(' | ')} | null, the kind of business (${BRAND_PROFILES.map((p) => `${p.id} = ${p.label}`).join(', ')}),
  "features": { ${BRAND_FEATURES.map((f) => `"${f}": boolean`).join(', ')} }, which of these the business offers
}

Rules: judge the vector from what you see (shapes, colours, type, the photo's mood), not from the business type. Use two decimals. Leave out features you cannot know. No comments, no code fences.`;
