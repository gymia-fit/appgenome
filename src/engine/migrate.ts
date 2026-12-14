import { brandPalette } from './brand-palette';
import type { ColorTokens, Hex } from './color';
import { brandAccent, type AppSpec } from './spec';

/** specVersion 1 colour names -> their version 2 roles (docs/architecture/engine-layers.md L3). */
export const V1_COLOR_RENAMES = {
  accent: 'brand',
  onAccent: 'onBrand',
  accentSoft: 'brandContainer',
  accentText: 'brandText',
  secondary: 'accent',
  surfaceAlt: 'surfaceSunken',
  border: 'outline',
  text: 'onSurface',
  textMuted: 'onSurfaceMuted',
} as const satisfies Record<string, keyof ColorTokens>;

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A version 1 palette as version 2 roles. Every colour the spec had keeps its
 * value under its new name, so a migrated app looks the same; the roles
 * version 1 did not have come from the brand, as a fresh spec would get them.
 */
const upgradeColors = (spec: Loose, colors: Loose): ColorTokens => {
  const renamed: Loose = {};
  for (const [key, value] of Object.entries(colors)) renamed[V1_COLOR_RENAMES[key as keyof typeof V1_COLOR_RENAMES] ?? key] = value;
  const fresh = brandPalette(spec as unknown as Pick<AppSpec, 'brand' | 'tokens'>);
  // The brand's own container pairs with the kept container fill; recompute it only when the fill was kept.
  const kept = { ...fresh, ...(renamed as Partial<Record<keyof ColorTokens, Hex>>) };
  if (renamed.brandContainer !== undefined && renamed.brandContainer !== fresh.brandContainer && typeof renamed.brandText === 'string') kept.onBrandContainer = renamed.brandText as Hex;
  return kept;
};

/**
 * Brings a stored spec up to the current version. A current spec (or anything
 * that is not a spec) comes back unchanged; validate it afterwards as usual.
 * Version 1 -> 2 renames the colour roles and adds the new ones.
 */
export const upgradeSpec = <T>(given: T): T | AppSpec => {
  if (!isObject(given)) return given;
  // Any version: the brand's second colour under its current name (secondary -> accent).
  const spec: Record<string, unknown> = isObject(given.brand) && given.brand.secondary !== undefined ? { ...given, brand: brandAccent(given.brand as { accent?: string; secondary?: string }) } : given;
  if (spec.specVersion !== 1) return spec === given ? given : (spec as T);
  const tokens = isObject(spec.tokens) ? spec.tokens : {};
  const colors = isObject(tokens.colors) ? tokens.colors : {};
  return { ...spec, specVersion: 2, tokens: { ...tokens, colors: upgradeColors(spec, colors) } } as unknown as AppSpec;
};
