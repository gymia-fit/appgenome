import { derivePalette, type ColorTokens, type Hex, type Scheme } from './color';
import type { AppSpec } from './spec';

/**
 * A spec's palette, from every brand fact that shapes colour: the primary, the
 * scheme, warmth, how surfaces separate, the second colour and the contrast
 * level. Every place that re-derives colours goes through here, so none of them
 * drops a fact (an owner's new primary keeps the brand's AAA commitment).
 */
export const brandPalette = (
  spec: { brand: Pick<AppSpec['brand'], 'primary' | 'scheme' | 'vector' | 'accent' | 'secondary'>; tokens: Pick<AppSpec['tokens'], 'elevation' | 'contrast'> },
  change: { primary?: Hex; scheme?: Scheme; warmth?: number; elevation?: AppSpec['tokens']['elevation'] } = {},
): ColorTokens =>
  derivePalette(change.primary ?? spec.brand.primary, change.scheme ?? spec.brand.scheme, change.warmth ?? spec.brand.vector.warmth, {
    elevation: change.elevation ?? spec.tokens.elevation,
    ...((spec.brand.accent ?? spec.brand.secondary) ? { accent: spec.brand.accent ?? spec.brand.secondary } : {}),
    ...(spec.tokens.contrast ? { contrast: spec.tokens.contrast } : {}),
  });
