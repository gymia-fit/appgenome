import type { DesignPlatform } from '../engine/platform';
import type { Catalog } from '../engine/catalog';
import { canaliseGenome, checkGenome, completeGenome, type Genome } from '../engine/components';
import type { DesignIntent } from '../engine/design-rules';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import { generateSpec } from '../engine/generate';
import { withPlatforms } from '../engine/platform-spec';
import type { AppSpec } from '../engine/spec';
import { hashString, seededRandom, STYLE_DIMS, type StyleVector } from '../engine/vector';
import { withKnobs, type Knob } from './engine';

export type BrandOptions = {
  /** Shown by the brandmark and used to name the theme. */
  name?: string;
  /** Your brand colour. Every other colour is derived from it and checked for contrast. */
  primary: `#${string}`;
  /** Leave out to let the brand decide. */
  scheme?: 'light' | 'dark';
  /** Same seed, same design. Defaults to the name + colour, so a brand always gets the same result. */
  seed?: string | number;
  /**
   * The brand's style, 0..1 per dimension (energy, calm, warmth, minimalism,
   * density, community, premium, playful). Measure it from a logo and photo
   * with the `genome` tool, or set the ones you know; the rest come from the seed.
   */
  vector?: Partial<StyleVector>;
  /** Optional overrides. Anything left out is chosen from the brand. */
  font?: string;
  density?: DesignIntent['density'];
  shape?: DesignIntent['shape'];
  elevation?: DesignIntent['elevation'];
  typeRatio?: DesignIntent['typeRatio'];
  motion?: DesignIntent['motion'];
  /** Spacing scale, 0.9 to 1.12. */
  proportion?: number;
  /** A second brand colour: the tonal family (chips, selection, tonal buttons) takes its hue. */
  accent?: `#${string}`;
  /** @deprecated The old name of `accent`, still read. */
  secondary?: `#${string}`;
  /** BCP 47 language tag: right-to-left languages mirror every row; prices and dates are written for it. */
  locale?: string;
  /** WCAG level (AA or AAA) and the smallest text size (12 to 16) the brand commits to. */
  accessibility?: { contrast?: 'AA' | 'AAA'; minText?: number };
  /** A copy tone id (the brand's voice). */
  voice?: string;
  /** The platforms the app ships on; genomes are made for these. Absent = iOS, Android and web. */
  platforms?: readonly DesignPlatform[];
  /**
   * Pin any variant the engine would otherwise pick, by component and part:
   * `{ 'step-indicator': { marker: 'sub' }, glyph: { chat: 'pair' } }`. What you
   * pin is kept as given; every part you leave out is still chosen by the
   * engine around it, so the rest of the design agrees with your choice.
   */
  components?: Genome;
  /**
   * The domain catalog to build structure from (`domain.catalog`, see defineDomain).
   * Leave out for a design only (the design catalog): tokens, genes, motion and type.
   */
  catalog?: Catalog;
};

/**
 * Pinned variants laid over a genome. The brand's other choices stay; only
 * those that now clash with a pin are chosen again, one component at a time,
 * until every rule holds.
 */
const pin = (spec: AppSpec, pins: Genome | undefined): AppSpec => {
  if (!pins || Object.keys(pins).length === 0) return spec;
  const kept: Genome = { ...(spec.components ?? {}) };
  for (const [id, genes] of Object.entries(pins)) kept[id] = { ...(kept[id] ?? {}), ...genes };
  let genome = completeGenome(kept, spec.tokens);
  for (const id of Object.keys(kept).filter((x) => !(x in pins))) {
    if (checkGenome(genome, spec.tokens).length === 0) break;
    delete kept[id];
    genome = completeGenome(kept, spec.tokens);
  }
  return { ...spec, components: genome };
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'brand';

/**
 * A brand's whole design from a colour (and, ideally, a measured style
 * vector): tokens, component variants, motion, and the variants again for
 * each platform (iOS, Android, web), so the brand looks native on each.
 * Deterministic: the same options always give the same design. Pass the
 * result to AppgenomeProvider, which draws the one for the platform it runs on.
 */
export const createBrand = (options: BrandOptions): AppSpec => {
  const name = options.name ?? 'App';
  const seed = typeof options.seed === 'number' ? options.seed >>> 0 : hashString(String(options.seed ?? `${name}:${options.primary}`));
  const random = seededRandom(seed);
  const vector = Object.fromEntries(STYLE_DIMS.map((d) => [d, options.vector?.[d] ?? random()])) as StyleVector;
  const facts = {
    ...((options.accent ?? options.secondary) ? { accent: options.accent ?? options.secondary } : {}),
    ...(options.locale ? { locale: options.locale } : {}),
    ...(options.accessibility ? { access: options.accessibility } : {}),
    ...(options.voice ? { voice: options.voice } : {}),
    ...(options.platforms ? { platforms: [...options.platforms] } : {}),
  };
  const base = generateSpec({ id: slug(name), name, primary: options.primary, scheme: options.scheme ?? null, vector, seed, ...facts }, options.catalog ?? DESIGN_CATALOG);
  const overrides = Object.fromEntries(
    (['font', 'density', 'shape', 'elevation', 'typeRatio', 'motion', 'proportion'] as const).filter((k) => options[k] !== undefined).map((k) => [k, options[k]!]),
  ) as Partial<Record<Knob, string | number>>;
  // One genome per platform, from the brand's own: AppgenomeProvider draws the one for the platform it runs on.
  if (Object.keys(overrides).length === 0) return withPlatforms(pin(base, options.components), options.components);
  const next = withKnobs(base, overrides);
  return withPlatforms(pin({ ...next, components: canaliseGenome(base.components ?? {}, next.tokens) }, options.components), options.components);
};
