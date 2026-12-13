import { oklchToHex } from '../engine/color';
import { checkLogo, LOGO_RECIPES, logoFor } from '../engine/logo';
import { STYLE_DIMS, type StyleVector } from '../engine/vector';

/** Made-up businesses, one per kind of brand the engine meets. */
export const NAMES = ['Harbor Yoga', 'Volt Gym', 'Tiny Bakery', 'Atlas Legal', 'Moss & Fern', 'Pulse Lab', 'Kite Travel', 'Nordic Dental', 'Ember Coffee', 'Quill Studio', 'Orbit Finance', 'Bloom Florist', 'Summit Climb', 'Nimbus Cloud'] as const;
export const MARQUEE_MS = 48_000;

/** A style vector from a number: each made-up brand leans its own way. */
const vectorOf = (i: number): StyleVector => Object.fromEntries(STYLE_DIMS.map((d, k) => [d, (Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5)])) as StyleVector;

/** One made-up brand: its name, colours around the wheel, a mark grown from its style. */
const brandOf = (name: string, i: number) => {
  const h = (i * 137.5) % 360;
  const primary = oklchToHex({ l: 0.58, c: 0.16, h });
  const second = oklchToHex({ l: 0.78, c: 0.14, h: (h + 55) % 360 });
  // Every recipe takes its turn, so the row shows the range the engine draws.
  return { name, primary, second, mark: logoFor(name, vectorOf(i), LOGO_RECIPES[i % LOGO_RECIPES.length]) };
};

/** The marquee's brands, each with its colours and the mark the engine drew for it. */
export const marqueeBrands = () => NAMES.map(brandOf);

/** Every mark on the marquee meets the logo rules (a test runs this). */
export const marqueeProblems = (): string[] => marqueeBrands().flatMap((b) => checkLogo(b.mark).map((p) => `${b.name}: ${p}`));
