import { Platform } from 'react-native';
import { hexToOklch } from '../engine/color';
import { STYLE_DIMS } from '../engine/vector';
import type { DesignBrand } from './brand-json';

/**
 * A brand straight from a logo's pixels, no model in the loop: the logo's own
 * colours become the primary (and a second colour, when there is one), and the
 * style numbers are guessed from how bright and how saturated that colour is.
 * Instant, offline and deterministic; a model reading the whole logo
 * (DESIGN_BRAND_PROMPT) can sharpen it later.
 */

export type LogoPalette = {
  /** The logo's main colour, as #rrggbb. */
  primary: string;
  /** A second colour clearly apart from the first in hue, when the logo has one (the brand's `accent`). */
  accent?: string;
  /** `dark` when the logo sits on a mostly black ground, `light` on a mostly white one, else null. */
  scheme: 'light' | 'dark' | null;
};

export type PaletteOptions = {
  /** Pixels more transparent than this (0..255) are ignored. */
  minAlpha?: number;
  /** Two colours count as different when their hues are at least this far apart (degrees). */
  minHueGap?: number;
};

/** Below this alpha a pixel is background, not logo. */
const MIN_ALPHA = 128;
/** Every channel above this is paper white. */
const NEAR_WHITE = 235;
/** Every channel below this is ink black. */
const NEAR_BLACK = 28;
/** Channel bits kept when bucketing: 4 bits = 16 levels per channel, 4096 buckets. */
const BUCKET_SHIFT = 4;
/** Saturation counts this much on top of population when ranking colours (a small bright mark beats a big grey field). */
const SATURATION_WEIGHT = 3;
/** Hues closer than this are the same colour family. */
const MIN_HUE_GAP = 30;
/** A ground colour covering more than this share of the opaque pixels sets the scheme. */
const GROUND_SHARE = 0.5;
/** Width of one hue family (degrees): a gradient inside it is one colour, across it two. */
const FAMILY_WIDTH = 30;
/** Below this saturation a colour is a grey: it has no hue family. */
const GREY_SATURATION = 0.2;
/** A second family must weigh at least this share of the first to count as the logo's second colour (a gradient's ends are thin). */
const SECOND_SHARE = 0.05;
/** Share of the saturated pixels on each side of the main hue that make up a tail. */
const TAIL_SHARE = 0.1;

type Sample = { r: number; g: number; b: number; n: number; s: number; h: number };

type Picked = { hex: string; h: number; s: number };

/**
 * The far hue tails around `from`. Returns the second colour when one tail is
 * `minGap` away; or, when the main colour is a gradient's middle (both tails
 * close to it but far from each other), both ends: the more vivid leads.
 */
const farTail = (buckets: readonly Sample[], from: number, minGap: number): { first?: Picked; second: Picked } | undefined => {
  const signed = (h: number) => ((h - from + 540) % 360) - 180;
  const coloured = buckets.filter((c) => c.s > GREY_SATURATION);
  const total = coloured.reduce((t, c) => t + c.n, 0);
  const side = (sign: 1 | -1) => {
    const own = coloured.filter((c) => sign * signed(c.h) > 0).sort((a, b) => sign * signed(b.h) - sign * signed(a.h));
    let want = Math.max(1, TAIL_SHARE * total);
    const acc = { r: 0, g: 0, b: 0, n: 0, d: 0 };
    for (const c of own) {
      if (want <= 0 || own.reduce((t, x) => t + x.n, 0) < SECOND_SHARE * total) break;
      const take = Math.min(c.n, want);
      acc.r += c.r * take;
      acc.g += c.g * take;
      acc.b += c.b * take;
      acc.d += Math.abs(signed(c.h)) * take;
      acc.n += take;
      want -= take;
    }
    return acc.n > 0 ? { r: acc.r / acc.n, g: acc.g / acc.n, b: acc.b / acc.n, reach: acc.d / acc.n } : undefined;
  };
  const ends = [side(1), side(-1)].filter((x): x is NonNullable<typeof x> => !!x);
  const out = (x: { r: number; g: number; b: number }) => {
    const { h, s: sat } = hsv(x.r, x.g, x.b);
    return { hex: toHex(x.r, x.g, x.b), h, s: sat };
  };
  const far = [...ends].sort((a, b) => b.reach - a.reach)[0];
  if (far && far.reach >= minGap) return { second: out(far) };
  // Neither end is far from the main colour, but they are far from each other:
  // the main colour is a gradient's middle. Its two ends are the brand.
  const [a, b] = ends;
  if (a && b && hueGap(out(a).h, out(b).h) >= minGap) {
    const [lead, other] = out(a).s >= out(b).s ? [out(a), out(b)] : [out(b), out(a)];
    return { first: lead, second: other };
  }
  return undefined;
};

const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
const toHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/** HSV saturation and hue (degrees) of an rgb colour. */
const hsv = (r: number, g: number, b: number): { s: number; h: number } => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  if (d === 0) return { s, h: 0 };
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { s, h: (h * 60 + 360) % 360 };
};

const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

type Bucket = { r: number; g: number; b: number; n: number };

/**
 * The main colours of an image, from its RGBA pixels (as `getImageData` gives
 * them). Transparent, near-white and near-black pixels are left out (they are
 * the ground or the ink, not the brand colour) unless the logo has nothing
 * else; the rest are bucketed and ranked by how many pixels share a colour
 * times how saturated it is. Throws a plain error when there is no colour at all.
 */
export const paletteFromPixels = (rgba: Uint8ClampedArray | readonly number[], opts: PaletteOptions = {}): LogoPalette => {
  const minAlpha = opts.minAlpha ?? MIN_ALPHA;
  const minHueGap = opts.minHueGap ?? MIN_HUE_GAP;
  const colours = new Map<number, Bucket>();
  const inks = new Map<number, Bucket>();
  let opaque = 0;
  let white = 0;
  let black = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const r = rgba[i]!;
    const g = rgba[i + 1]!;
    const b = rgba[i + 2]!;
    if (rgba[i + 3]! < minAlpha) continue;
    opaque += 1;
    if (r > NEAR_WHITE && g > NEAR_WHITE && b > NEAR_WHITE) {
      white += 1;
      continue;
    }
    const dark = r < NEAR_BLACK && g < NEAR_BLACK && b < NEAR_BLACK;
    if (dark) black += 1;
    const key = ((r >> BUCKET_SHIFT) << (2 * (8 - BUCKET_SHIFT))) | ((g >> BUCKET_SHIFT) << (8 - BUCKET_SHIFT)) | (b >> BUCKET_SHIFT);
    const into = dark ? inks : colours;
    const bucket = into.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.n += 1;
    into.set(key, bucket);
  }
  if (opaque === 0) throw new Error('This image has no visible pixels. Try a logo that is not fully transparent.');
  // A black (or grey) logo still has a colour: its ink.
  const pool = colours.size > 0 ? colours : inks;
  if (pool.size === 0) throw new Error('This image is all white. Try a logo with some colour in it.');
  const buckets = [...pool.values()].map((c) => {
    const r = c.r / c.n;
    const g = c.g / c.n;
    const b = c.b / c.n;
    const { s, h } = hsv(r, g, b);
    return { r, g, b, n: c.n, s, h, hex: toHex(r, g, b), score: c.n * (1 + SATURATION_WEIGHT * s) };
  });
  // Group colours into hue families, so a gradient does not split into dozens of
  // near-identical buckets (or blur into its own middle): each family's
  // representative is its single strongest bucket, its weight the family's sum.
  const families = new Map<number, { weight: number; best: (typeof buckets)[number]; h: number }>();
  for (const c of buckets) {
    const key = c.s <= GREY_SATURATION ? -1 : Math.floor(((c.h + FAMILY_WIDTH / 2) % 360) / FAMILY_WIDTH);
    const f = families.get(key);
    if (!f) families.set(key, { weight: c.score, best: c, h: c.h });
    else {
      f.weight += c.score;
      if (c.score > f.best.score) f.best = c;
    }
  }
  const ranked = [...families.entries()]
    // A grey family only leads when the logo has no colour at all.
    .sort(([ka, a], [kb, b]) => (ka === -1) !== (kb === -1) ? (ka === -1 ? 1 : -1) : b.weight - a.weight)
    .map(([key, f]) => ({ grey: key === -1, weight: f.weight, hex: f.best.hex, s: f.best.s, h: f.best.h }));
  const first = ranked[0]!;
  // Greys have no hue worth comparing: a second colour must be a colour, far enough round the wheel and big enough to matter.
  // The second colour is the far tail of the hue spread around the first, so a
  // gradient gives its other end even when its hues sit close together: the
  // last TAIL_SHARE of the saturated pixels on each side, the side that reaches
  // further, averaged. It counts only when it is minHueGap round the wheel.
  const tails = first.grey ? undefined : farTail(buckets, first.h, minHueGap);
  const lead = tails?.first ?? first;
  const second = first.grey ? ranked.find((c) => !c.grey) : tails?.second;
  const scheme = black / opaque > GROUND_SHARE ? 'dark' : white / opaque > GROUND_SHARE ? 'light' : null;
  return { primary: lead.hex, ...(second ? { accent: second.hex } : {}), scheme };
};

/** Colour chroma at which a brand counts as fully saturated (OKLCH). */
const FULL_CHROMA = 0.22;
/** The hue (degrees, OKLCH) that reads warmest: orange. Warmth falls off with distance from it. */
const WARMEST_HUE = 50;
const round2 = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;

/**
 * A design brand from a logo's colours. The style numbers are a first guess
 * from the primary: saturated colours read energetic and playful, muted ones
 * calm and premium, orange-reds warm and blues cool; a second colour makes the
 * brand a little less spare. `name` is kept to 30 characters.
 */
export const brandFromLogoColours = ({ name, primary, accent, secondary, scheme }: { name: string; primary: string; accent?: string; /** @deprecated use `accent` */ secondary?: string; scheme?: 'light' | 'dark' | null }): DesignBrand => {
  const second = accent ?? secondary;
  const { l, c, h } = hexToOklch(primary as `#${string}`);
  const sat = Math.min(1, c / FULL_CHROMA);
  const warm = (1 + Math.cos(((h - WARMEST_HUE) * Math.PI) / 180)) / 2;
  const bright = l > 0.55;
  const vector = {
    energy: round2(0.2 + 0.65 * sat),
    calm: round2(0.85 - 0.6 * sat),
    warmth: round2(0.15 + 0.7 * warm),
    minimalism: round2(second ? 0.45 : 0.65),
    density: 0.4,
    community: 0.4,
    premium: round2(0.3 + 0.45 * (1 - sat) + (bright ? 0 : 0.15)),
    playfulness: round2(0.15 + 0.55 * sat * (bright ? 1 : 0.6)),
  } satisfies Record<(typeof STYLE_DIMS)[number], number>;
  const clean = appNameFromFile(name) || 'My app';
  // Most logos are drawn for a light page: only a logo on a black ground asks for a dark app.
  return { name: clean, primary: primary.toLowerCase(), scheme: scheme ?? 'light', vector };
};

/** Words in a logo's file name that are not the app's name. */
const FILE_NOISE = /\b(logo|logotype|icon|final|copy|new|v\d+|\d+x|\d+px|@\dx|transparent|white|black|colou?r)\b/gi;

/**
 * A readable app name from a logo's file name: no extension, no "logo",
 * "final", "v2" or size suffixes, separators as spaces, each word capitalised
 * ("taskly-logo_v2.png" gives "Taskly"). Kept to 30 characters. A name that is
 * already plain text passes through tidied.
 */
export const appNameFromFile = (file: string): string =>
  file
    .replace(/\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i, '')
    .replace(/[-_.]+/g, ' ')
    .replace(FILE_NOISE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\p{Ll}/gu, (c) => c.toUpperCase())
    .slice(0, 30)
    .trim();

/** The longest side an image is scaled to before its colours are read: plenty for a palette, cheap to scan. */
const SAMPLE_SIZE = 64;

/**
 * Web only: the palette of an image at a URL (an object URL from a dropped
 * file, or a same-origin image). It is drawn small on an offscreen canvas and
 * read back. Rejects with a plain message when it cannot be read (not on the
 * web, a broken image, or another site's image the browser will not share).
 */
export const paletteFromImageUrl = (url: string, opts?: PaletteOptions): Promise<LogoPalette> =>
  new Promise<LogoPalette>((resolve, reject) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      reject(new Error('Reading colours from an image works in a browser only.'));
      return;
    }
    const img = document.createElement('img');
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = SAMPLE_SIZE / Math.max(1, img.naturalWidth, img.naturalHeight);
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no canvas');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(paletteFromPixels(ctx.getImageData(0, 0, w, h).data, opts));
      } catch (e) {
        const plain = e instanceof Error && /no visible pixels|all white/.test(e.message);
        reject(plain ? e : new Error('Could not read the colours of this image. Try another file.'));
      }
    };
    img.onerror = () => reject(new Error('Could not open this image. Try another file.'));
    img.src = url;
  });
