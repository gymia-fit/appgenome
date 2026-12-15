import { z } from 'zod';
import { STYLE_DIMS, type StyleVector } from './vector';
import { PLATFORMS } from './platform';
import { TuningSchema } from './tuning';

/**
 * AppSpec: the complete, serialisable description of one generated app.
 * It is plain JSON (no packed numbers) so it can be diffed, versioned,
 * stored per tenant and edited by validated operations.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected #rrggbb') as unknown as z.ZodType<`#${string}`>;
const unit = z.number().min(0).max(1);

export const StyleVectorSchema = z.object(
  Object.fromEntries(STYLE_DIMS.map((dim) => [dim, unit])) as Record<(typeof STYLE_DIMS)[number], typeof unit>,
) as unknown as z.ZodType<StyleVector>;

export const SchemeSchema = z.enum(['dark', 'light']);
/** WCAG contrast level: AA (4.5:1 for text) or AAA (7:1). */
export const ContrastLevelSchema = z.enum(['AA', 'AAA']);
export const DirectionSchema = z.enum(['ltr', 'rtl']);

export const BrandInputSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  name: z.string().min(1).max(30),
  tagline: z.string().max(80).default(''),
  primary: hex,
  /** null = let the generator choose from the style vector. */
  scheme: SchemeSchema.nullable().default(null),
  vector: StyleVectorSchema,
  seed: z.number().int().nonnegative().optional(),
  features: z.record(z.string(), z.boolean()).default({}),
  /** Kind of business (catalog profile id); null = style only. */
  profile: z.string().nullable().default(null),
  assets: z
    .object({ logo: z.string().nullable().default(null), photo: z.string().nullable().default(null) })
    .default({ logo: null, photo: null }),
  /*
   * Optional brand facts beyond the look (brand.json): each one moves the chain
   * when set and changes nothing when absent, so older brands draw exactly as before.
   */
  /** A second brand colour (the `accent` roles: graphics, accent containers). Absent = the brand's own. */
  accent: hex.optional(),
  /** @deprecated The old name of `accent`, still read: a brand that gives it gets it as `accent` (brandAccent). */
  secondary: hex.optional(),
  /** BCP 47 language tag ("en", "ar-EG"): sets reading direction and number and date formats. */
  locale: z.string().regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/, 'a language tag like "en" or "ar-EG"').optional(),
  /** Accessibility the brand commits to: WCAG contrast level and the smallest text it shows. */
  access: z.object({ contrast: ContrastLevelSchema.optional(), minText: z.number().int().min(12).max(16).optional() }).optional(),
  /** A font pairing id from the catalog, instead of the one the style vector picks. */
  font: z.string().optional(),
  /** A copy tone id from the catalog (the brand's voice), instead of the one the style vector picks. */
  voice: z.string().optional(),
  /** The platforms the app ships on: genomes are made for these. Absent = all. */
  platforms: z.array(z.enum(PLATFORMS)).min(1).optional(),
});
export type BrandInput = z.infer<typeof BrandInputSchema>;

/**
 * A brand with its second colour under its current name: `secondary` (the old
 * name) becomes `accent`, and an `accent` given beside it wins.
 */
export const brandAccent = <B extends { accent?: string; secondary?: string }>(brand: B): B => {
  if (brand.secondary === undefined) return brand;
  const { secondary, ...rest } = brand;
  return { ...rest, accent: brand.accent ?? secondary } as B;
};
export type BrandInputDraft = z.input<typeof BrandInputSchema>;

/** The colour roles (color.ts ColorTokens); specVersion 1 named them differently (migrate.ts). */
export const ColorTokensSchema = z.object({
  bg: hex,
  surface: hex,
  surfaceRaised: hex,
  surfaceSunken: hex,
  onSurface: hex,
  onSurfaceMuted: hex,
  outline: hex,
  outlineStrong: hex,
  focus: hex,
  scrim: hex,
  brand: hex,
  onBrand: hex,
  brandContainer: hex,
  onBrandContainer: hex,
  brandText: hex,
  accent: hex,
  onAccent: hex,
  accentContainer: hex,
  onAccentContainer: hex,
  success: hex,
  onSuccess: hex,
  successContainer: hex,
  onSuccessContainer: hex,
  warning: hex,
  onWarning: hex,
  warningContainer: hex,
  onWarningContainer: hex,
  danger: hex,
  onDanger: hex,
  dangerContainer: hex,
  onDangerContainer: hex,
});

export const LOCKS = ['colors', 'scheme', 'navigation', 'destinations', 'font', 'tone', 'design'] as const;
/** `screen:<intent>` locks an archetype choice, `blocks:<intent>` its block order. */
export const LockSchema = z.union([
  z.enum(LOCKS),
  z.string().regex(/^(screen|blocks):[a-z][a-z0-9-]*$/),
]);

/** How much an action matters on its screen (docs/architecture/engine-layers.md, L2). */
export const EmphasisSchema = z.enum(['high', 'medium', 'low']);
/** What kind of action it is: the app's own, a quiet one, or a destructive one. */
export const ActionToneSchema = z.enum(['brand', 'neutral', 'danger']);
export type Emphasis = z.infer<typeof EmphasisSchema>;
export type ActionTone = z.infer<typeof ActionToneSchema>;

/** Most actions of each emphasis one screen, sheet or dialog may hold (rules one-primary and medium-budget). */
export const EMPHASIS_BUDGET: Readonly<Record<'high' | 'medium', number>> = { high: 1, medium: 2 };

/**
 * Whether one more action of this rank fits a state's budget. `counts` holds
 * the actions already kept per state ('' = shown in every state); an action
 * without a state must fit every state the screen has.
 */
export const fitsBudget = (counts: ReadonlyMap<string, number>, rank: 'high' | 'medium', state: string | undefined): boolean => {
  const everywhere = counts.get('') ?? 0;
  const states = state === undefined ? [...counts.keys()].filter((k) => k !== '') : [state];
  const most = Math.max(0, ...states.map((s) => counts.get(s) ?? 0));
  return everywhere + most < EMPHASIS_BUDGET[rank];
};

/** One action a screen offers: its id, its rank, and its tone. How it is drawn is the engine's choice. */
export const ScreenActionSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  rank: EmphasisSchema,
  tone: ActionToneSchema.default('brand'),
  /** The screen state it shows in; each state has its own budget. Absent = every state. */
  state: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).optional(),
});
export type ScreenAction = z.infer<typeof ScreenActionSchema>;

export const ScreenSpecSchema = z.object({
  archetype: z.string(),
  blocks: z.array(z.string()),
  /** Block id -> chosen variant, for blocks drawn other than by default. Absent = all default. */
  variants: z.record(z.string(), z.string()).optional(),
  /** The screen's actions, ranked. Absent = not declared yet (the runtime design check still counts drawn buttons). */
  actions: z.array(ScreenActionSchema).optional(),
});

const RuleLevelSchema = z.enum(['error', 'warn', 'info', 'off']);
/** One brand rule setting: a level, or a level and params. */
export const BrandRuleSettingSchema = z.union([RuleLevelSchema, z.tuple([RuleLevelSchema, z.record(z.string(), z.union([z.number(), z.string(), z.array(z.string())]))])]);

const GenomeSchema = z.record(z.string(), z.record(z.string(), z.string()));

export const AppSpecSchema = z.object({
  specVersion: z.literal(2),
  brand: BrandInputSchema.extend({ seed: z.number().int().nonnegative(), scheme: SchemeSchema }),
  tokens: z.object({
    colors: ColorTokensSchema,
    font: z.string(),
    // Design intents; every concrete size is derived by design-rules.ts.
    density: z.enum(['compact', 'regular', 'airy']),
    shape: z.enum(['sharp', 'soft', 'round']),
    elevation: z.enum(['border', 'tone', 'shadow']),
    typeRatio: z.union([z.literal(1.125), z.literal(1.2), z.literal(1.25), z.literal(1.333)]),
    motion: z.enum(['snappy', 'gentle', 'still']),
    /** Allometry: all spacing scaled together (design-rules PROPORTION). Absent = 1. */
    proportion: z.number().min(0.85).max(1.2).optional(),
    /** WCAG level the palette and the rules hold to. Absent = AA. */
    contrast: ContrastLevelSchema.optional(),
    /** The smallest text size. Absent = the library's 12. */
    minText: z.number().int().min(12).max(16).optional(),
    /** Reading direction, from the brand's locale. Absent = left to right. */
    direction: DirectionSchema.optional(),
  }),
  navigation: z.object({
    archetype: z.string(),
    destinations: z.array(z.string()).min(1).max(12),
    primaryAction: z.string().nullable(),
  }),
  screens: z.record(z.string(), ScreenSpecSchema),
  copy: z.object({ tone: z.string() }),
  /** Component genome (engine/components.ts). Absent = the brand's default genome. */
  components: z.record(z.string(), z.record(z.string(), z.string())).optional(),
  /** The genome per platform (engine/platform.ts): the same brand, native on iOS, Android and the web. Absent = derived when drawn. */
  platforms: z.object({ ios: GenomeSchema, android: GenomeSchema, web: GenomeSchema }).partial().optional(),
  /** The platform this spec is drawn for (AppgenomeProvider sets it). Absent = the brand's own genome, no platform rules. */
  platform: z.enum(PLATFORMS).optional(),
  locks: z.array(LockSchema),
  fingerprint: z.string(),
  /** The brand's design rules (rules/config.ts BrandRules): may only tighten the library's. Absent = none. */
  rules: z.record(z.string(), BrandRuleSettingSchema).optional(),
  /**
   * Changes made by eye on top of what the engine drew (engine/tuning.ts): gene pins,
   * token steps and a domain's trends. AppgenomeProvider merges the library defaults
   * and the app's tuning file in here. Absent = none.
   */
  tuning: TuningSchema.optional(),
  /** Draw AI changes not reviewed yet (dev mode only). */
  tuningPreview: z.boolean().optional(),
});

export type AppSpec = z.infer<typeof AppSpecSchema>;
export type ScreenSpec = z.infer<typeof ScreenSpecSchema>;
export type Lock = z.infer<typeof LockSchema>;
