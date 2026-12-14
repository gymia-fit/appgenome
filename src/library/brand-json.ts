import { z } from 'zod';
import { DESIGN_CATALOG, DESIGN_FONTS, DESIGN_TONES } from '../engine/design-catalog';
import { featuresOf, profilesOf, type Domain } from '../engine/domain';
import { generateSpec } from '../engine/generate';
import { withPlatforms } from '../engine/platform-spec';
import { PLATFORMS } from '../engine/platform';
import { BrandRuleSettingSchema, type AppSpec } from '../engine/spec';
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

const unit = z.number().min(0, 'between 0 and 1').max(1, 'between 0 and 1');

/** Font pairings and voices a brand may name (the library's own design data, shared by every domain). */
export const FONT_IDS = DESIGN_FONTS.map((f) => f.id) as [string, ...string[]];
export const VOICE_IDS = DESIGN_TONES.map((t) => t.id) as [string, ...string[]];

/**
 * The design half of a brand: only what drives the look (name, colour, scheme,
 * style), nothing about the business. Any app (a todo list, a shop) can be
 * dressed from it with designFromJson.
 */
const designShape = {
  name: z.string().min(1, 'the business name is required').max(30, 'at most 30 characters'),
  tagline: z.string().max(80, 'at most 80 characters').optional(),
  primary: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'a 6-digit hex colour like "#2f6fdb"'),
  scheme: z.enum(['light', 'dark']).nullable().optional(),
  vector: z.object(Object.fromEntries(STYLE_DIMS.map((d) => [d, unit])) as Record<(typeof STYLE_DIMS)[number], typeof unit>).strict(),
  /** Design rules this brand holds itself to: may only tighten the library's (raise a level, move a param within bounds). */
  rules: z.record(z.string(), BrandRuleSettingSchema).optional(),
  /*
   * Brand facts beyond the look. Each is optional and moves the whole chain when
   * set (tokens, components, the network); absent, the app is drawn as before.
   */
  /** Where the app ships: each platform gets its native ground (sizes, motion, depth) and genome. */
  platforms: z.array(z.enum(PLATFORMS)).min(1, 'at least one platform').refine((p) => new Set(p).size === p.length, 'each platform once').optional(),
  /** A second brand colour: chips, selection and tonal buttons take its hue. */
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'a 6-digit hex colour like "#e4572e"').optional(),
  /** @deprecated The old name of `accent`, still read. */
  secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'a 6-digit hex colour like "#e4572e"').optional(),
  /** A font pairing, instead of the one the vector picks. */
  font: z.enum(FONT_IDS).optional(),
  /** The brand's language: right-to-left languages mirror every row; prices and dates are written for it. */
  locale: z.string().regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/, 'a language tag like "en" or "ar-EG"').optional(),
  /** What the brand commits to: WCAG AA or AAA contrast, and the smallest text it shows (12 to 16 px). */
  accessibility: z.object({ contrast: z.enum(['AA', 'AAA']).optional(), minText: z.number().int().min(12, 'at least 12').max(16, 'at most 16').optional() }).strict().optional(),
  /** The brand's voice for the words the app says, instead of the one the vector picks. */
  voice: z.enum(VOICE_IDS).optional(),
};

export const DesignBrandSchema = z.object(designShape).strict();

export type DesignBrand = z.infer<typeof DesignBrandSchema>;

/**
 * An app brand: the design brand plus what the business is inside its domain
 * (`profile`, one of the domain catalog's kinds of business) and the features
 * it runs. The shape is the same for every domain; which values are allowed
 * comes from the domain (appBrandSchema).
 */
export type BrandJson = DesignBrand & { profile?: string | null; features?: Record<string, boolean> };

const schemas = new WeakMap<Domain, z.ZodType<BrandJson>>();

/** The brand JSON schema for one domain: its profiles and features are the only ones accepted. */
export const appBrandSchema = (domain: Domain): z.ZodType<BrandJson> => {
  const known = schemas.get(domain);
  if (known) return known;
  const features = featuresOf(domain.catalog);
  const profiles = profilesOf(domain.catalog).map((p) => p.id);
  const schema = z
    .object({
      ...designShape,
      profile: (profiles.length ? z.enum(profiles as [string, ...string[]]) : z.never()).nullable().optional(),
      features: z
        .record(z.string(), z.boolean())
        .optional()
        .refine((f) => !f || Object.keys(f).every((k) => features.includes(k)), { message: features.length ? `known features: ${features.join(', ')}` : `the ${domain.label} domain has no features` }),
    })
    .strict() as z.ZodType<BrandJson>;
  schemas.set(domain, schema);
  return schema;
};

export type BrandJsonResult = { ok: true; brand: BrandJson } | { ok: false; errors: string[] };

export type DesignBrandResult = { ok: true; brand: DesignBrand } | { ok: false; errors: string[] };

/** JSON text as pasted from a model: surrounding space and code fences are fine. */
const readJson = (text: string): { ok: true; raw: unknown } | { ok: false; errors: string[] } => {
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return { ok: true, raw: JSON.parse(body) };
  } catch (e) {
    return { ok: false, errors: [`Not valid JSON: ${(e as Error).message}`] };
  }
};

const issuesOf = (error: z.ZodError): string[] => error.issues.map((i) => `${i.path.join('.') || 'brand'}: ${i.message}`);

/** Reads JSON text (as pasted from a model, code fences allowed) and checks it against the domain's schema. */
export const parseAppBrandJson = (domain: Domain, text: string): BrandJsonResult => {
  const read = readJson(text);
  if (!read.ok) return read;
  const parsed = appBrandSchema(domain).safeParse(read.raw);
  if (parsed.success) return { ok: true, brand: parsed.data };
  return { ok: false, errors: issuesOf(parsed.error) };
};

/** Keys an app brand adds (its `profile` and `features`): a design brand reads past them. */
const DOMAIN_KEYS: readonly string[] = ['profile', 'features'];

/**
 * parseBrandJson for a design brand: the same forgiving reading (code fences,
 * path-based errors). An app brand JSON also passes: its `profile` and
 * `features` are left out, since a design does not use them. Anything else
 * unknown is refused, so a typo does not pass silently.
 */
export const parseDesignBrandJson = (text: string): DesignBrandResult => {
  const read = readJson(text);
  if (!read.ok) return read;
  const raw = read.raw;
  const body = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([k]) => !DOMAIN_KEYS.includes(k))) : raw;
  const parsed = DesignBrandSchema.safeParse(body);
  if (parsed.success) return { ok: true, brand: parsed.data };
  return { ok: false, errors: issuesOf(parsed.error) };
};

/** The brand facts beyond the look, as the generator reads them. Absent fields stay absent. */
const factsOf = (brand: DesignBrand) => ({
  ...((brand.accent ?? brand.secondary) ? { accent: (brand.accent ?? brand.secondary) as `#${string}` } : {}),
  ...(brand.locale ? { locale: brand.locale } : {}),
  ...(brand.accessibility ? { access: brand.accessibility } : {}),
  ...(brand.font ? { font: brand.font } : {}),
  ...(brand.voice ? { voice: brand.voice } : {}),
  ...(brand.platforms ? { platforms: brand.platforms } : {}),
});

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'brand';

/**
 * The whole app design from a brand JSON, for one domain: navigation, screens,
 * tokens, component genes, motion. Deterministic. Pass `others` (apps already
 * issued in the same fleet) and the engine keeps this one apart from them.
 */
export const appFromJson = (domain: Domain, brand: BrandJson, others: readonly AppSpec[] = []): AppSpec =>
  withPlatforms(withRules(brand.rules, generateSpec(
    {
      id: slug(brand.name),
      name: brand.name,
      tagline: brand.tagline ?? '',
      primary: brand.primary as `#${string}`,
      scheme: brand.scheme ?? null,
      vector: brand.vector as StyleVector,
      features: brand.features ?? {},
      profile: brand.profile ?? null,
      ...factsOf(brand),
    },
    domain.catalog,
    others.length ? { others: [...others], diversityWeight: FLEET_DIVERSITY } : {},
  )));

export { DESIGN_CATALOG };

/**
 * A design for any kind of app from a design brand: tokens, component genes,
 * motion and type, derived the way appFromJson derives them, with no domain
 * screens, navigation or features in it. Pass it to AppgenomeProvider.
 * Deterministic: the same JSON always gives the same design.
 */
export const designFromJson = (brand: DesignBrand): AppSpec =>
  withRules(brand.rules, generateSpec(
    {
      id: slug(brand.name),
      name: brand.name,
      tagline: brand.tagline ?? '',
      primary: brand.primary as `#${string}`,
      scheme: brand.scheme ?? null,
      vector: brand.vector as StyleVector,
      features: {},
      profile: null,
      ...factsOf(brand),
    },
    DESIGN_CATALOG,
  ));

/** A brand's own rules travel with its spec (AppgenomeProvider reads them as the brand layer). */
const withRules = (rules: AppSpec['rules'], spec: AppSpec): AppSpec => (rules && Object.keys(rules).length ? { ...spec, rules } : spec);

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
  ...(spec.brand.platforms ? { platforms: spec.brand.platforms } : {}),
  ...((spec.brand.accent ?? spec.brand.secondary) ? { accent: spec.brand.accent ?? spec.brand.secondary } : {}),
  ...(spec.brand.font ? { font: spec.brand.font } : {}),
  ...(spec.brand.locale ? { locale: spec.brand.locale } : {}),
  ...(spec.brand.access ? { accessibility: spec.brand.access } : {}),
  ...(spec.brand.voice ? { voice: spec.brand.voice } : {}),
});

/**
 * No brand yet: the skeleton design. Neutral greys with a dark ink accent (so a
 * primary button still reads as enabled, not greyed out), middle of every style
 * dimension, so nothing looks like a design decision. AppgenomeProvider draws
 * it when no brand is given.
 */
export const SKELETON_DESIGN: DesignBrand = {
  name: 'Skeleton',
  tagline: 'No brand yet',
  primary: '#2b2f36',
  scheme: 'light',
  vector: Object.fromEntries(STYLE_DIMS.map((d) => [d, 0.5])) as DesignBrand['vector'],
};

export const skeletonDesign = (): AppSpec => designFromJson(SKELETON_DESIGN);

/** A domain's skeleton app: the skeleton design with every feature of the domain on, so its structure and business logic show. */
export const skeletonJsonFor = (domain: Domain): BrandJson => ({
  ...SKELETON_DESIGN,
  profile: null,
  features: Object.fromEntries(featuresOf(domain.catalog).map((f) => [f, true])),
});

export const skeletonAppFor = (domain: Domain): AppSpec => appFromJson(domain, skeletonJsonFor(domain));

const VECTOR_LINES = STYLE_DIMS.map((d) => `    "${d}": number 0..1, ${STYLE_MEANING[d]}`).join(',\n');

/**
 * The prompt that turns a logo into a design brand JSON (DesignBrandSchema).
 * It asks for the look only, so it fits any kind of app. Paste it into any
 * model that reads images, with the logo attached.
 */
export const DESIGN_BRAND_PROMPT = `You are measuring a brand for a design engine. I will attach the logo (or describe it).

Reply with ONE JSON object and nothing else. Schema:

{
  "name": string, the name as written in the logo (max 30 characters),
  "tagline": string, optional, a short line in the brand's voice (max 80 characters),
  "primary": string, the brand's main colour as a 6-digit hex like "#2f6fdb", taken from the logo,
  "scheme": "light" | "dark" | null, null unless the brand is clearly one of them,
  "vector": {
${VECTOR_LINES}
  },
  "platforms": optional, any of ["ios", "android", "web"], where the app ships,
  "accent": optional, a second brand colour as a 6-digit hex, only if the logo clearly has one,
  "font": optional, one of ${FONT_IDS.map((f) => `"${f}"`).join(' | ')}, only if the logo's lettering clearly matches one,
  "locale": optional, the brand's language tag like "en" or "ar-EG", from the words you see,
  "accessibility": optional, { "contrast": "AA" | "AAA", "minText": 12..16 }, only if asked for,
  "voice": optional, one of ${VOICE_IDS.map((t) => `"${t}"`).join(' | ')}, how the brand talks
}

Rules: judge the vector from what you see (shapes, colours, type, mood), not from what the product does. Use two decimals. No comments, no code fences.`;

/**
 * The prompt that turns a logo and a photo into an app brand JSON for one
 * domain: the design prompt plus the kind of business and its features, both
 * read from the domain's catalog.
 */
export const appBrandPrompt = (domain: Domain): string => {
  const profiles = profilesOf(domain.catalog);
  const features = featuresOf(domain.catalog);
  return `You are measuring a brand for a design engine. I will attach the business's logo and one photo of the place (or describe them).

Reply with ONE JSON object and nothing else. Schema:

{
  "name": string, the business name as written in the logo (max 30 characters),
  "tagline": string, optional, a short line in the brand's voice (max 80 characters),
  "primary": string, the brand's main colour as a 6-digit hex like "#2f6fdb", taken from the logo,
  "scheme": "light" | "dark" | null, null unless the brand is clearly one of them,
  "vector": {
${VECTOR_LINES}
  },
${profiles.length ? `  "profile": ${profiles.map((p) => `"${p.id}"`).join(' | ')} | null, the kind of business (${profiles.map((p) => `${p.id} = ${p.label}`).join(', ')}),\n` : ''}${features.length ? `  "features": { ${features.map((f) => `"${f}": boolean`).join(', ')} }, which of these the business offers,\n` : ''}  "platforms": optional, any of ["ios", "android", "web"], where the app ships,
  "accent": optional, a second brand colour as a 6-digit hex, only if the logo clearly has one,
  "font": optional, one of ${FONT_IDS.map((f) => `"${f}"`).join(' | ')}, only if the logo's lettering clearly matches one,
  "locale": optional, the brand's language tag like "en" or "ar-EG", from the words you see,
  "accessibility": optional, { "contrast": "AA" | "AAA", "minText": 12..16 }, only if asked for,
  "voice": optional, one of ${VOICE_IDS.map((t) => `"${t}"`).join(' | ')}, how the brand talks
}

Rules: judge the vector from what you see (shapes, colours, type, the photo's mood), not from the business type. Use two decimals. Leave out features you cannot know. No comments, no code fences.`;
};
