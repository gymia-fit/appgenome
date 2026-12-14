/**
 * Colour maths in OKLCH (perceptually uniform), with WCAG contrast clamping.
 *
 * Tokens are derived from one brand colour. Every text/background pair is
 * pushed to its contrast target by moving lightness only, so the hue the gym
 * chose survives while text stays readable.
 */

export type Hex = `#${string}`;
export type Oklch = { l: number; c: number; h: number };
type Rgb = { r: number; g: number; b: number };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const isHex = (value: string): value is Hex => /^#[0-9a-fA-F]{6}$/.test(value);

const hexToRgb = (hex: Hex): Rgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
};

const rgbToHex = ({ r, g, b }: Rgb): Hex => {
  const to = (v: number) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
};

const toLinear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number): number =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055;

export const hexToOklch = (hex: Hex): Oklch => {
  const { r, g, b } = hexToRgb(hex);
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.sqrt(A * A + B * B), h: h < 0 ? h + 360 : h };
};

const oklchToRgb = ({ l, c, h }: Oklch): Rgb => {
  const hr = (h * Math.PI) / 180;
  const A = c * Math.cos(hr);
  const B = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: fromLinear(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    g: fromLinear(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    b: fromLinear(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  };
};

const inGamut = ({ r, g, b }: Rgb): boolean =>
  [r, g, b].every((v) => v >= -0.0005 && v <= 1.0005);

/** Converts to hex, reducing chroma until the colour fits in sRGB. */
export const oklchToHex = (color: Oklch): Hex => {
  let c = color.c;
  let rgb = oklchToRgb({ ...color, c });
  while (!inGamut(rgb) && c > 0) {
    c = Math.max(0, c - 0.005);
    rgb = oklchToRgb({ ...color, c });
  }
  return rgbToHex(rgb);
};

const relativeLuminance = (hex: Hex): number => {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

export const contrastRatio = (a: Hex, b: Hex): number => {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/**
 * Moves `fg` lightness away from `bg` until the pair reaches `min` contrast.
 * Hue and chroma intent are kept; only lightness changes.
 */
export const ensureContrast = (fg: Hex, bg: Hex, min: number): Hex => {
  if (contrastRatio(fg, bg) >= min) return fg;
  const base = hexToOklch(fg);
  const bgIsDark = hexToOklch(bg).l < 0.6;
  const step = bgIsDark ? 0.01 : -0.01;
  let candidate = fg;
  for (let l = base.l; l >= 0 && l <= 1; l += step) {
    candidate = oklchToHex({ ...base, l });
    if (contrastRatio(candidate, bg) >= min) return candidate;
  }
  return bgIsDark ? '#ffffff' : '#000000';
};

export const shift = (hex: Hex, change: Partial<Oklch>): Hex => {
  const base = hexToOklch(hex);
  return oklchToHex({
    l: clamp(change.l ?? base.l, 0, 1),
    c: clamp(change.c ?? base.c, 0, 0.37),
    h: ((change.h ?? base.h) + 360) % 360,
  });
};

export type Scheme = 'dark' | 'light';

/**
 * The colour roles (specVersion 2, docs/architecture/engine-layers.md L3).
 * Named for what they are, never "primary/secondary": `brand` is the brand
 * colour, `accent` the optional second one, neutrals carry the rest. Every
 * `on*` role is the text or icon colour that reads on its partner.
 */
export type ColorTokens = {
  bg: Hex;
  surface: Hex;
  /** A layer above the surface (sheets, menus, cards on cards). */
  surfaceRaised: Hex;
  /** A layer below the surface (wells, inputs, quiet fills). */
  surfaceSunken: Hex;
  onSurface: Hex;
  onSurfaceMuted: Hex;
  /** Decorative edge: dividers, card borders. */
  outline: Hex;
  /** An edge that must be seen (input borders, outline buttons): 3:1 on the page and the surface. */
  outlineStrong: Hex;
  /** The focus ring: 3:1 on the page and the surface. */
  focus: Hex;
  /** Behind sheets and dialogs, drawn with opacity. */
  scrim: Hex;
  /** The brand colour as a fill (3:1 on the page): filled buttons, selection, graphics. */
  brand: Hex;
  onBrand: Hex;
  /** A soft fill in the brand hue: tonal buttons, chips, selected rows. */
  brandContainer: Hex;
  onBrandContainer: Hex;
  /** The brand colour as text or a small glyph: links, labels. 4.5:1 on the page, the surface and the container. */
  brandText: Hex;
  /** The second brand colour (the brand's own when there is none): 3:1 on the page, for graphics. */
  accent: Hex;
  onAccent: Hex;
  accentContainer: Hex;
  onAccentContainer: Hex;
  /** Status colours are read as text ("-3.4 kg"): they meet the text bar on the surface. */
  success: Hex;
  onSuccess: Hex;
  successContainer: Hex;
  onSuccessContainer: Hex;
  warning: Hex;
  onWarning: Hex;
  warningContainer: Hex;
  onWarningContainer: Hex;
  danger: Hex;
  onDanger: Hex;
  dangerContainer: Hex;
  onDangerContainer: Hex;
};

/** Every role, in the order the spec lists them. */
export const COLOR_ROLES = [
  'bg', 'surface', 'surfaceRaised', 'surfaceSunken', 'onSurface', 'onSurfaceMuted', 'outline', 'outlineStrong', 'focus', 'scrim',
  'brand', 'onBrand', 'brandContainer', 'onBrandContainer', 'brandText',
  'accent', 'onAccent', 'accentContainer', 'onAccentContainer',
  'success', 'onSuccess', 'successContainer', 'onSuccessContainer',
  'warning', 'onWarning', 'warningContainer', 'onWarningContainer',
  'danger', 'onDanger', 'dangerContainer', 'onDangerContainer',
] as const satisfies readonly (keyof ColorTokens)[];

/** Contrast targets the validator enforces (WCAG AA). */
export const CONTRAST_RULES: ReadonlyArray<{ fg: keyof ColorTokens; bg: keyof ColorTokens; min: number }> = [
  { fg: 'onSurface', bg: 'bg', min: 4.5 },
  { fg: 'onSurface', bg: 'surface', min: 4.5 },
  { fg: 'onSurfaceMuted', bg: 'bg', min: 4.5 },
  { fg: 'onSurfaceMuted', bg: 'surface', min: 4.5 },
  { fg: 'outlineStrong', bg: 'bg', min: 3 },
  { fg: 'outlineStrong', bg: 'surface', min: 3 },
  { fg: 'focus', bg: 'bg', min: 3 },
  { fg: 'focus', bg: 'surface', min: 3 },
  { fg: 'onBrand', bg: 'brand', min: 4.5 },
  { fg: 'brand', bg: 'bg', min: 3 },
  { fg: 'onBrandContainer', bg: 'brandContainer', min: 4.5 },
  { fg: 'brandText', bg: 'bg', min: 4.5 },
  { fg: 'brandText', bg: 'surface', min: 4.5 },
  { fg: 'brandText', bg: 'brandContainer', min: 4.5 },
  { fg: 'accent', bg: 'bg', min: 3 },
  { fg: 'onAccent', bg: 'accent', min: 4.5 },
  { fg: 'onAccentContainer', bg: 'accentContainer', min: 4.5 },
  { fg: 'success', bg: 'surface', min: 4.5 },
  { fg: 'onSuccess', bg: 'success', min: 4.5 },
  { fg: 'onSuccessContainer', bg: 'successContainer', min: 4.5 },
  { fg: 'warning', bg: 'surface', min: 4.5 },
  { fg: 'onWarning', bg: 'warning', min: 4.5 },
  { fg: 'onWarningContainer', bg: 'warningContainer', min: 4.5 },
  { fg: 'danger', bg: 'surface', min: 4.5 },
  { fg: 'onDanger', bg: 'danger', min: 4.5 },
  { fg: 'onDangerContainer', bg: 'dangerContainer', min: 4.5 },
];

/** Moves `fg` until it reaches `min` against every background in `bgs` (all on the same side of mid-grey). */
export const ensureContrastAll = (fg: Hex, bgs: readonly Hex[], min: number): Hex => {
  let out = fg;
  for (let pass = 0; pass < 3; pass += 1) for (const bg of bgs) out = ensureContrast(out, bg, min);
  return out;
};

/**
 * APCA lightness contrast (Lc), the method in the WCAG 3 draft (SAPC 0.0.98G
 * constants). Positive = dark text on light, negative = light on dark.
 * Black on white ≈ 106, white on black ≈ −108.
 * https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html
 */
export const apcaContrast = (text: Hex, background: Hex): number => {
  const y = (hex: Hex) => {
    const { r, g, b } = hexToRgb(hex);
    const lum = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
    return lum < 0.022 ? lum + (0.022 - lum) ** 1.414 : lum;
  };
  const yt = y(text);
  const yb = y(background);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const sapc = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }
  const sapc = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
};

/** Moves `fg` lightness away from `bg` until |APCA Lc| reaches `minLc`. */
export const ensureApca = (fg: Hex, bg: Hex, minLc: number): Hex => {
  if (Math.abs(apcaContrast(fg, bg)) >= minLc) return fg;
  const base = hexToOklch(fg);
  const step = hexToOklch(bg).l < 0.6 ? 0.01 : -0.01;
  for (let l = base.l; l >= 0 && l <= 1; l += step) {
    const candidate = oklchToHex({ ...base, l });
    if (Math.abs(apcaContrast(candidate, bg)) >= minLc) return candidate;
  }
  return step > 0 ? '#ffffff' : '#000000';
};

/** Euclidean distance in OKLab (≈0.02 is a just-noticeable difference). */
export const oklabDistance = (a: Hex, b: Hex): number => {
  const p = hexToOklch(a);
  const q = hexToOklch(b);
  const ax = p.c * Math.cos((p.h * Math.PI) / 180);
  const ay = p.c * Math.sin((p.h * Math.PI) / 180);
  const bx = q.c * Math.cos((q.h * Math.PI) / 180);
  const by = q.c * Math.sin((q.h * Math.PI) / 180);
  return Math.hypot(p.l - q.l, ax - bx, ay - by);
};

/**
 * Error hue chosen from the brand hue, so a red or orange brand never
 * swallows "danger". Breakpoints and hues from Material's 2025 dynamic
 * scheme (HCT hue; applied here to OKLCH hue, which is close in the reds).
 * https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/dynamic_scheme.ts
 */
const ERROR_BREAKS = [0, 3, 13, 23, 33, 43, 153, 273, 360];
const ERROR_HUES = [12, 22, 32, 12, 22, 32, 22, 12];
export const errorHueFor = (brandHue: number): number => {
  const h = ((brandHue % 360) + 360) % 360;
  for (let i = 0; i < ERROR_HUES.length; i += 1) if (h >= ERROR_BREAKS[i]! && h < ERROR_BREAKS[i + 1]!) return ERROR_HUES[i]!;
  return 25;
};

/** A status colour must differ visibly from the accent, not just by a few degrees of hue. */
export const MIN_STATUS_DISTANCE = 0.1;

const hueDistance = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/**
 * Minimum hue separation between the brand accent and the success colour.
 * Heuristic (no published number): wide enough that green never reads as
 * the brand when the brand itself is green.
 */
export const STATUS_HUE_GAP = 30;

/**
 * Moves a status hue away from the accent until they are STATUS_HUE_GAP
 * apart, staying on the side it already sits on, so "danger" stays red-ish
 * and never reads as the brand (and vice versa).
 */
export const separateHue = (statusHue: number, accentHue: number, gap = STATUS_HUE_GAP): number => {
  const d = hueDistance(statusHue, accentHue);
  if (d >= gap) return statusHue;
  const signed = ((statusHue - accentHue + 540) % 360) - 180;
  const direction = signed >= 0 ? 1 : -1;
  return (accentHue + direction * gap + 360) % 360;
};

/**
 * Accent + the text drawn on it. Mid-lightness colours (e.g. saturated
 * orange or green around L 0.6) can reach 4.5:1 with neither white nor
 * black text, so the accent's lightness is nudged (darker on light themes,
 * lighter on dark) until one of them does, keeping 3:1 against the page.
 */
const accentPair = (seed: Hex, bg: Hex, ink: Hex, scheme: Scheme): { accent: Hex; onAccent: Hex } => {
  const base = hexToOklch(seed);
  const step = scheme === 'light' ? -0.01 : 0.01;
  for (let l = base.l; l >= 0.05 && l <= 0.98; l += step) {
    const accent = l === base.l ? seed : oklchToHex({ ...base, l });
    if (contrastRatio(accent, bg) < 3) continue;
    const best = contrastRatio('#ffffff', accent) >= contrastRatio(ink, accent) ? '#ffffff' : ink;
    if (contrastRatio(best, accent) >= 4.5) return { accent, onAccent: best };
  }
  const accent = ensureContrast(seed, bg, 3);
  return { accent, onAccent: contrastRatio('#ffffff', accent) >= contrastRatio('#000000', accent) ? '#ffffff' : '#000000' };
};

/**
 * If a status colour is still too close to the accent (e.g. orange brand vs
 * red danger), separate them by lightness as well, toward more contrast with
 * the page so it stays readable. Colour is never the only signal (WCAG 1.4.1);
 * this only keeps the two from being mistaken for each other.
 */
const distinctFrom = (status: Hex, accent: Hex, bg: Hex, scheme: Scheme): Hex => {
  const base = hexToOklch(status);
  const step = scheme === 'light' ? -0.02 : 0.02;
  let candidate = status;
  for (let i = 0; i < 20 && oklabDistance(candidate, accent) < MIN_STATUS_DISTANCE; i += 1) {
    candidate = oklchToHex({ ...base, l: Math.min(0.95, Math.max(0.05, base.l + step * (i + 1))) });
  }
  return contrastRatio(candidate, bg) >= 3 ? candidate : ensureContrast(candidate, bg, 3);
};

export type PaletteOptions = {
  /** How surfaces separate from the background; 'border' keeps the classic gap. */
  elevation?: 'border' | 'tone' | 'shadow';
  /** A second brand colour (the accent roles). Absent = the brand's own. */
  accent?: Hex;
  /** WCAG level: AA (text 4.5:1) or AAA (text 7:1). Absent = AA. */
  contrast?: 'AA' | 'AAA';
};

/** The text contrast a level asks for (WCAG 1.4.3 AA, 1.4.6 AAA). */
export const textContrastFor = (level: 'AA' | 'AAA' | undefined): number => (level === 'AAA' ? 7 : 4.5);

/** Lightness gap a borderless surface needs to read as a separate layer. */
export const TONE_STEP = 0.04;

/**
 * Derives a full palette from one brand colour.
 * `warmth` (0..1) tints the neutrals toward the brand hue; 0 = near-greys.
 *
 * Rules applied (ids match design-rules.ts):
 *  - neutral-tint:     neutrals carry the brand hue at low chroma
 *  - border-or-tone:   without borders, surface and background differ by TONE_STEP
 *  - dark-accent:      in dark themes the accent is lighter and less saturated
 *  - no-pure-black-white
 *  - semantic-distinct: status hues kept STATUS_HUE_GAP from the accent
 *  - contrast:         text 4.5:1, accent and status 3:1, by lightness only
 */
export const derivePalette = (primary: Hex, scheme: Scheme, warmth = 0.3, options: PaletteOptions = {}): ColorTokens => {
  const brand = hexToOklch(primary);
  const T = textContrastFor(options.contrast);
  // APCA follows the level: AAA reads like body text at Lc 90 (secondary 75), AA at Lc 75 (secondary 60).
  const lcBody = options.contrast === 'AAA' ? 90 : 75;
  const lcMuted = options.contrast === 'AAA' ? 75 : 60;
  // Neutrals take the brand hue at low chroma (M3 neutral ≈ HCT chroma 5–6, variant 8–8.5).
  const tint = 0.004 + warmth * 0.014;
  const neutral = (l: number, c = tint) => oklchToHex({ l, c, h: brand.h });
  const borderless = options.elevation === 'tone';

  // Light: off-white page, white cards. Dark: never pure black; surfaces get lighter as they rise.
  const bgL = scheme === 'dark' ? 0.16 : borderless ? 1 - TONE_STEP - 0.005 : 0.975;
  const bg = scheme === 'dark' ? neutral(bgL) : neutral(bgL, tint * 0.6);
  const surface = scheme === 'dark' ? neutral(borderless ? bgL + TONE_STEP + 0.015 : 0.215) : neutral(1, 0);
  const surfaceSunken = scheme === 'dark' ? neutral(0.27) : neutral(0.94, tint * 0.8);
  // Decorative border = M3 outlineVariant / Radix step 6, a touch more chroma than the neutrals.
  const outline = scheme === 'dark' ? neutral(0.32, tint * 1.4) : neutral(0.88, tint * 1.4);

  // Dark themes: a saturated mid-tone brand colour vibrates on near-black, so lift it and cap chroma.
  // (M3: primary tone 40 → 80 in dark, chroma 32 → 26 on phones, i.e. about −20%.)
  const lift = (seed: Oklch): Hex => oklchToHex({ l: Math.max(seed.l, 0.72), c: seed.c * 0.8, h: seed.h });
  const brandSeed = scheme === 'dark' ? lift(brand) : primary;
  const { accent: brandFill, onAccent: onBrand } = accentPair(ensureContrast(brandSeed, bg, 3), bg, neutral(0.18), scheme);
  const brandHue = hexToOklch(brandFill).h;
  const statusL = scheme === 'dark' ? 0.72 : 0.6;
  // A container is a soft fill of a hue; its on-colour is a deep (light) or pale (dark) tone of the same hue.
  const containerOf = (hue: number, chroma: number): { fill: Hex; on: Hex } => {
    const fill = oklchToHex({ l: scheme === 'dark' ? 0.3 : 0.93, c: Math.min(chroma, 0.08), h: hue });
    const on = ensureContrast(oklchToHex({ l: scheme === 'dark' ? 0.9 : 0.3, c: Math.min(chroma, 0.12), h: hue }), fill, T);
    return { fill, on };
  };
  // Text or an icon on a fill: white or near-black, whichever reads better, then pushed to the bar.
  const onFill = (fill: Hex): Hex => {
    const ink = neutral(0.18);
    const best = contrastRatio('#ffffff', fill) >= contrastRatio(ink, fill) ? '#ffffff' : ink;
    return ensureContrast(best, fill, T);
  };
  const brandContainer = containerOf(brand.h, brand.c);
  // The second colour, lifted for dark pages like the brand, and at least 3:1 on the page (a graphic, not text).
  const second = options.accent ? hexToOklch(options.accent) : null;
  const accent = second ? ensureContrast(scheme === 'dark' ? lift(second) : options.accent!, bg, 3) : brandFill;
  const accentContainer = second ? containerOf(second.h, second.c) : brandContainer;
  // Status colours are read as text ("-3.4 kg", "Delete account"), so they meet the text bar, not the 3:1 graphics bar.
  // Text contrast first, then distinctFrom (which only moves toward more contrast) keeps them apart from the brand.
  const status = (hue: number, chroma: number) => {
    const color = distinctFrom(ensureContrastAll(oklchToHex({ l: statusL, c: chroma, h: hue }), [bg, surface], T), brandFill, bg, scheme);
    const container = containerOf(hexToOklch(color).h, chroma);
    return { color, on: onFill(color), container: container.fill, onContainer: container.on };
  };
  const success = status(separateHue(150, brandHue), 0.15);
  const warning = status(separateHue(75, brandHue), 0.15);
  const danger = status(errorHueFor(brandHue), 0.19);

  return {
    bg,
    surface,
    // Light: cards are already white, so a raised layer is the surface (shadow does the lifting). Dark: lighter as it rises.
    surfaceRaised: scheme === 'dark' ? neutral(hexToOklch(surface).l + TONE_STEP) : surface,
    surfaceSunken,
    // Dark text is not pure white (M3 onSurface tone 90).
    // Body text: WCAG 4.5:1 and APCA Lc 75; muted: 4.5:1 and Lc 60 (on both page and card).
    onSurface: ensureApca(
      options.contrast === 'AAA'
        ? ensureContrastAll(scheme === 'dark' ? neutral(0.93, tint * 0.4) : neutral(0.2), [surface, bg], T)
        : ensureContrast(scheme === 'dark' ? neutral(0.93, tint * 0.4) : neutral(0.2), surface, T),
      surface,
      lcBody,
    ),
    onSurfaceMuted: ensureApca(
      ensureApca(
        ensureContrast(ensureContrast(scheme === 'dark' ? neutral(0.74) : neutral(0.48), bg, T), surface, T),
        surface,
        lcMuted,
      ),
      bg,
      lcMuted,
    ),
    outline,
    // WCAG 1.4.11: an edge someone must see to use the control is a graphic, 3:1.
    outlineStrong: ensureContrastAll(scheme === 'dark' ? neutral(0.5, tint * 1.4) : neutral(0.6, tint * 1.4), [bg, surface], 3),
    focus: ensureContrastAll(brandFill, [bg, surface], 3),
    scrim: neutral(0.12, tint * 0.5),
    brand: brandFill,
    onBrand,
    brandContainer: brandContainer.fill,
    onBrandContainer: brandContainer.on,
    brandText: ensureContrastAll(brandFill, [bg, surface, brandContainer.fill], T),
    accent: accent,
    onAccent: onFill(accent),
    accentContainer: accentContainer.fill,
    onAccentContainer: accentContainer.on,
    success: success.color,
    onSuccess: success.on,
    successContainer: success.container,
    onSuccessContainer: success.onContainer,
    warning: warning.color,
    onWarning: warning.on,
    warningContainer: warning.container,
    onWarningContainer: warning.onContainer,
    danger: danger.color,
    onDanger: danger.on,
    dangerContainer: danger.container,
    onDangerContainer: danger.onContainer,
  };
};

/** Hue steps between neighbouring series (the golden angle): any count stays evenly spread. */
const SERIES_HUE_STEP = 137.508;
/** A series colour is a graphic, not text: WCAG 1.4.11 asks 3:1 against what it sits on. */
const SERIES_MIN_CONTRAST = 3;
/** Lightness and chroma of a series colour: vivid enough to tell apart, never neon. */
const SERIES_TONE = { l: 0.62, c: 0.14 };

/**
 * Categorical colours for a breakdown, a legend or a chart's series, derived from
 * the brand: the first is the brand itself, the rest walk round the hue circle at
 * the brand's tone. Each reads at 3:1 on `bg`. Apps never type a hex for a category.
 */
export const seriesColors = (brand: Hex, bg: Hex, count: number): Hex[] => {
  const base = hexToOklch(brand);
  return Array.from({ length: Math.max(0, count) }, (_, i) =>
    ensureContrast(i === 0 ? brand : oklchToHex({ l: SERIES_TONE.l, c: Math.max(SERIES_TONE.c, base.c * 0.8), h: (base.h + i * SERIES_HUE_STEP) % 360 }), bg, SERIES_MIN_CONTRAST),
  );
};
