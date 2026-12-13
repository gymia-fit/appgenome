import type { Catalog, FontPairingDef, ToneDef } from './catalog';
import { vec } from './vector';

/**
 * Design data every app chooses from, whatever its domain: the bundled font
 * pairings and the copy tones. A domain catalog (fitness, a shop, a clinic)
 * reuses these; it adds its own intents, screens and navigation.
 */
export const DESIGN_FONTS: readonly FontPairingDef[] = [
  // Real bundled faces (SIL OFL, see engine/fonts.ts). Body text stays a workhorse sans except for the rounded pairing.
  { id: 'forge', label: 'Barlow Condensed + Inter', vector: vec({ energy: 0.9, premium: 0.6, density: 0.7, calm: 0.15 }), display: { family: 'barlow-condensed', weight: '800', uppercase: true, letterSpacing: 0.5 }, body: { family: 'inter' }, aliases: ['bold', 'heavy', 'condensed', 'strong'] },
  { id: 'editorial', label: 'Fraunces + Inter', vector: vec({ calm: 0.85, warmth: 0.7, minimalism: 0.75, premium: 0.55, energy: 0.2 }), display: { family: 'fraunces', weight: '500', uppercase: false, letterSpacing: -0.3 }, body: { family: 'inter' }, aliases: ['serif', 'elegant', 'editorial'] },
  { id: 'rounded', label: 'Nunito', vector: vec({ playfulness: 0.9, community: 0.7, warmth: 0.6 }), display: { family: 'nunito', weight: '800', uppercase: false, letterSpacing: 0 }, body: { family: 'nunito' }, aliases: ['rounded', 'friendly', 'playful'] },
  { id: 'plain', label: 'Inter', vector: vec({ minimalism: 0.9, warmth: 0, density: 0.3, playfulness: 0.3 }), display: { family: 'inter', weight: '700', uppercase: false, letterSpacing: -0.5 }, body: { family: 'inter' }, aliases: ['plain', 'simple', 'sans', 'clean'] },
  { id: 'technical', label: 'Space Grotesk + Inter', vector: vec({ density: 0.85, minimalism: 0.7, premium: 0.5, warmth: 0.15 }), display: { family: 'space-grotesk', weight: '700', uppercase: true, letterSpacing: 0.3 }, body: { family: 'inter' }, aliases: ['mono', 'technical', 'code', 'grotesk'] },
  { id: 'geometric', label: 'Sora + Inter', vector: vec({ premium: 0.8, minimalism: 0.7, energy: 0.55, calm: 0.4, warmth: 0.3 }), display: { family: 'sora', weight: '700', uppercase: false, letterSpacing: -0.5 }, body: { family: 'inter' }, aliases: ['geometric', 'modern', 'sleek'] },
  { id: 'luxe', label: 'DM Serif Display + Inter', vector: vec({ premium: 0.95, calm: 0.6, warmth: 0.5, minimalism: 0.6, energy: 0.25 }), display: { family: 'dm-serif-display', weight: '400', uppercase: false, letterSpacing: -0.2 }, body: { family: 'inter' }, aliases: ['luxury', 'luxe', 'high-end', 'premium'] },
  { id: 'athletic', label: 'Anton + Inter', vector: vec({ energy: 0.95, community: 0.6, playfulness: 0.45, density: 0.5, premium: 0.3 }), display: { family: 'anton', weight: '400', uppercase: true, letterSpacing: 0.3 }, body: { family: 'inter' }, aliases: ['athletic', 'sporty', 'impact', 'poster'] },
];

export const DESIGN_TONES: readonly ToneDef[] = [
  { id: 'hype', label: 'Hype', vector: vec({ energy: 0.95, playfulness: 0.6, calm: 0.1 }) },
  { id: 'calm', label: 'Calm', vector: vec({ calm: 0.95, warmth: 0.75, energy: 0.15 }) },
  { id: 'coach', label: 'Coach', vector: vec({ density: 0.7, premium: 0.65, minimalism: 0.6 }) },
  { id: 'friendly', label: 'Friendly', vector: vec({ community: 0.9, playfulness: 0.8, warmth: 0.7 }) },
];

/**
 * The catalogue a design-only brand is generated against: one screen and one
 * navigation, so the spec carries no business structure, only the design
 * (tokens, component genes, motion, type). It is the library's default: the
 * provider, createBrand and designFromJson use it unless an app passes its
 * own domain's catalog.
 */
export const DESIGN_CATALOG: Catalog = {
  homeIntent: 'home',
  primaryActionIntent: null,
  intents: [{ id: 'home', label: 'Home', kind: 'destination', priority: 10, required: true, vector: vec({}) }],
  navs: [{ id: 'single', label: 'One screen', vector: vec({}), minDestinations: 1, maxDestinations: 1, supportsPrimaryAction: false }],
  screens: [{ id: 'home.page', intent: 'home', label: 'Page', vector: vec({}) }],
  fonts: DESIGN_FONTS,
  tones: DESIGN_TONES,
};
