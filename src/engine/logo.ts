import { hashString as hashOf } from './vector';
import { hexToOklch, oklchToHex, shift, type Hex, ensureContrast } from './color';
import type { StyleVector } from './vector';

/**
 * Logo marks grown from a brand: pure geometry on a 48-unit grid, built by
 * recipes the logo trade uses (overlapping circles, radial symmetry from one
 * module, interlocking rings, a form cut by stripes, an isometric fold, an
 * emblem with a cut-out counter, a crescent with a satellite, nested
 * chevrons). The brand's style vector picks the recipe family, its
 * fingerprint the variant; colours are roles (primary, second, mix, light,
 * dark) the renderer maps to the palette. `checkLogo` holds every mark to
 * the rules a designer would: a shape budget, at most three colours, details
 * that survive at 16 px, a balanced and centred form with a clear margin.
 */

export const LOGO_GRID = 48;
const C = LOGO_GRID / 2;

export type Pt = readonly [number, number];
export type LogoShape =
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'poly'; pts: readonly Pt[] }
  | { kind: 'ring'; cx: number; cy: number; r: number; w: number };
export type LogoTone = 'primary' | 'second' | 'mix' | 'light' | 'dark';
export type LogoLayer = { shape: LogoShape; tone: LogoTone; cuts?: readonly LogoShape[] };

export const LOGO_RECIPES = ['overlap', 'radial', 'rings', 'stripes', 'fold', 'emblem', 'crescent', 'chevrons'] as const;
export type LogoRecipe = (typeof LOGO_RECIPES)[number];

export type LogoMark = {
  recipe: LogoRecipe;
  layers: readonly LogoLayer[];
  /** Distinct primitives a person reads (a repeated module counts once). */
  modules: number;
  /** The thinnest stroke and the narrowest gap or cut, in grid units. */
  minStroke: number;
  minGap: number;
};

/* ------------------------------ geometry ------------------------------ */

const TAU = Math.PI * 2;
const SAMPLES = 72;
const rot = ([x, y]: Pt, a: number, c: Pt = [C, C]): Pt => {
  const dx = x - c[0];
  const dy = y - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
const circlePts = (cx: number, cy: number, r: number, n = SAMPLES): Pt[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * TAU), cy + r * Math.sin((i / n) * TAU)] as Pt);
const quad = (a: Pt, c: Pt, b: Pt, n = 16): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const t = i / n;
    return [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]] as Pt;
  });
/** An annular sector (a band of a ring between two angles), as a polygon. */
const band = (cx: number, cy: number, r: number, w: number, a0: number, a1: number, n = 24): Pt[] => {
  const arc = (rr: number) => Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n).map((a) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)] as Pt);
  return [...arc(r + w / 2), ...arc(r - w / 2).reverse()];
};

const inPoly = (pts: readonly Pt[], x: number, y: number): boolean => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
export const inShape = (s: LogoShape, x: number, y: number): boolean => {
  if (s.kind === 'circle') return (x - s.cx) ** 2 + (y - s.cy) ** 2 <= s.r ** 2;
  if (s.kind === 'ring') {
    const d = Math.hypot(x - s.cx, y - s.cy);
    return d <= s.r + s.w / 2 && d >= s.r - s.w / 2;
  }
  return inPoly(s.pts, x, y);
};
/** The lens two circles share, as a polygon (the overlap a multiply blend would darken). */
const lens = (a: { cx: number; cy: number; r: number }, b: { cx: number; cy: number; r: number }): Pt[] => {
  const ca = { kind: 'circle', ...a } as const;
  const cb = { kind: 'circle', ...b } as const;
  const onA = circlePts(a.cx, a.cy, a.r, 180).filter(([x, y]) => inShape(cb, x, y));
  const onB = circlePts(b.cx, b.cy, b.r, 180).filter(([x, y]) => inShape(ca, x, y));
  const all = [...onA, ...onB];
  const mx = all.reduce((s, p) => s + p[0], 0) / all.length;
  const my = all.reduce((s, p) => s + p[1], 0) / all.length;
  return all.sort((p, q) => Math.atan2(p[1] - my, p[0] - mx) - Math.atan2(q[1] - my, q[0] - mx));
};

/* ------------------------------- recipes ------------------------------ */

type Rng = () => number;
const rngOf = (seed: number): Rng => {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return (s >>> 8) / 0x1000000;
  };
};
const pick = <T,>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length) % xs.length]!;

type Build = (rng: Rng, v: StyleVector) => LogoMark;

/** Two circles overlapping by about 40%, the shared lens in the colour a multiply blend makes (Mastercard), side by side, stacked or on a diagonal. */
const overlap: Build = (rng, v) => {
  const r = 12.5;
  const d = r * 1.15;
  const angle = v.energy > 0.6 ? -Math.PI / 4 : pick(rng, [0, 0, Math.PI / 2, -Math.PI / 4]);
  const [ax, ay] = rot([C - d / 2, C], angle);
  const [bx, by] = rot([C + d / 2, C], angle);
  const a = { cx: ax, cy: ay, r };
  const b = { cx: bx, cy: by, r };
  const layers: LogoLayer[] = [
    { shape: { kind: 'circle', ...a }, tone: 'primary' },
    { shape: { kind: 'circle', ...b }, tone: 'second' },
    { shape: { kind: 'poly', pts: lens(a, b) }, tone: 'mix' },
  ];
  return { recipe: 'overlap', layers, modules: 2, minStroke: r, minGap: r };
};

/** One module turned n times about the centre: petals for calm brands, blades for technical ones. */
const radial: Build = (rng, v) => {
  const n = v.calm > 0.6 ? 6 : v.playfulness > 0.6 ? 5 : v.energy > 0.6 ? 3 : pick(rng, [4, 6, 8]);
  const len = 19;
  const width = n >= 6 ? 7.5 : n >= 4 ? 9 : 13;
  const blade = v.energy > 0.55;
  const base: Pt = [C, C - 3];
  const tip: Pt = [C, C - len];
  const petal = blade
    ? [base, ...quad(base, [C + width * 1.5, C - len * 0.55], tip), ...quad(tip, [C - width * 0.3, C - len * 0.5], base)]
    : [...quad(base, [C + width, C - len * 0.6], tip), ...quad(tip, [C - width, C - len * 0.6], base)];
  const layers: LogoLayer[] = Array.from({ length: n }, (_, i) => ({
    shape: { kind: 'poly', pts: petal.map((p) => rot(p, (i / n) * TAU)) },
    tone: i % 2 === 0 || n % 2 === 1 ? 'primary' : 'second',
  }));
  return { recipe: 'radial', layers, modules: 1, minStroke: 4, minGap: 2 * 3 * Math.sin(Math.PI / n) };
};

/** Three rings woven over and under each other (each is cut where the next one crosses on top). */
const rings: Build = (rng) => {
  const r = 8.6;
  const w = 3.6;
  const gap = 2.6;
  const spin = rng() * TAU;
  const centres = [0, 1, 2].map((i) => rot([C, C - 5.6], (i / 3) * TAU + spin));
  const tones: LogoTone[] = ['primary', 'second', 'dark'];
  const layers: LogoLayer[] = centres.map(([cx, cy], i) => {
    const [nx, ny] = centres[(i + 1) % 3]!;
    // The next ring passes over this one on the half that faces this ring's centre.
    const towards = Math.atan2(cy - ny, cx - nx);
    return { shape: { kind: 'ring', cx, cy, r, w }, tone: tones[i]!, cuts: [{ kind: 'poly', pts: band(nx, ny, r, w + gap * 2, towards - Math.PI / 2, towards + Math.PI / 2) }] };
  });
  return { recipe: 'rings', layers, modules: 1, minStroke: w, minGap: gap };
};

/** A solid form cut by bars of equal gap (Rand's IBM): a circle, a rounded square or a shield, one colour. */
const stripes: Build = (rng, v) => {
  const k = pick(rng, [5, 6]);
  const gap = 2.6;
  const form: LogoShape = v.premium > 0.6 ? { kind: 'poly', pts: shield() } : v.calm > 0.55 || rng() > 0.5 ? { kind: 'circle', cx: C, cy: C, r: 18 } : { kind: 'poly', pts: rounded(8, 40, 7) };
  const slant = v.energy > 0.6 ? 0.35 : 0;
  const pitch = 36 / k;
  const cuts: LogoShape[] = Array.from({ length: k - 1 }, (_, i) => {
    const y = 6 + pitch * (i + 1);
    const y0 = y - gap / 2;
    const y1 = y + gap / 2;
    const tilt = slant * 22;
    return { kind: 'poly', pts: [[0, y0 + tilt], [LOGO_GRID, y0 - tilt], [LOGO_GRID, y1 - tilt], [0, y1 + tilt]] };
  });
  return { recipe: 'stripes', layers: [{ shape: form, tone: 'primary', cuts }], modules: 2, minStroke: pitch - gap, minGap: gap };
};

/** An isometric fold: three faces of a cube in light, mid and dark, one corner taken out (negative space). */
const fold: Build = (rng) => {
  const s = 17;
  const h = s * Math.sin(Math.PI / 3);
  const top: Pt = [C, C - s];
  const right: Pt = [C + h, C - s / 2];
  const rb: Pt = [C + h, C + s / 2];
  const bottom: Pt = [C, C + s];
  const lb: Pt = [C - h, C + s / 2];
  const left: Pt = [C - h, C - s / 2];
  const mid: Pt = [C, C];
  const cutCorner = rng() > 0.35;
  const notch: LogoShape = { kind: 'poly', pts: [mid, [C + h / 2.2, C - s / 4.4], [C, C - s / 2.2], [C - h / 2.2, C - s / 4.4]] };
  return {
    recipe: 'fold',
    layers: [
      { shape: { kind: 'poly', pts: [top, right, mid, left] }, tone: 'light', cuts: cutCorner ? [notch] : undefined },
      { shape: { kind: 'poly', pts: [left, mid, bottom, lb] }, tone: 'primary' },
      { shape: { kind: 'poly', pts: [mid, right, rb, bottom] }, tone: rng() > 0.5 ? 'second' : 'dark' },
    ],
    modules: 2,
    minStroke: s / 2,
    minGap: 4,
  };
};

/** A badge: a container with an inner ring and a small radial module cut out of it (one colour, all negative space). */
const emblem: Build = (rng, v) => {
  const hex = v.energy > 0.5 || rng() > 0.5;
  const outer: LogoShape = hex ? { kind: 'poly', pts: Array.from({ length: 6 }, (_, i) => rot([C, C - 21], (i / 6) * TAU)) } : { kind: 'circle', cx: C, cy: C, r: 20 };
  const n = pick(rng, [3, 4, 6]);
  const spoke = (i: number): LogoShape => ({ kind: 'poly', pts: ([[C - 1.8, C - 1], [C + 1.8, C - 1], [C + 3.2, C - 9], [C - 3.2, C - 9]] as Pt[]).map((p) => rot(p, (i / n) * TAU)) });
  return {
    recipe: 'emblem',
    layers: [
      { shape: outer, tone: 'primary', cuts: [{ kind: 'ring', cx: C, cy: C, r: 14.5, w: 2.6 }, ...Array.from({ length: n }, (_, i) => spoke(i))] },
      { shape: { kind: 'circle', cx: C, cy: C, r: 2.8 }, tone: 'second' },
    ],
    modules: 3,
    minStroke: 3,
    minGap: 2.6,
  };
};

/** A crescent and its satellite: a circle with a bite out of it, a small disc in the second tone. */
const crescent: Build = (rng) => {
  const a = rng() * TAU;
  const [bx, by] = rot([C + 10.5, C - 7], a);
  const [sx, sy] = rot([C + 14, C - 9.5], a);
  return {
    recipe: 'crescent',
    layers: [
      { shape: { kind: 'circle', cx: C, cy: C, r: 18 }, tone: 'primary', cuts: [{ kind: 'circle', cx: bx, cy: by, r: 13 }] },
      { shape: { kind: 'circle', cx: sx, cy: sy, r: 5 }, tone: 'second' },
    ],
    modules: 2,
    minStroke: 5,
    minGap: 3,
  };
};

/** Nested chevrons pointing up, the last in the second tone: energy, progress. */
const chevrons: Build = (rng) => {
  const k = pick(rng, [2, 3]);
  const t = 5.4;
  const gap = 3;
  const span = 17;
  const total = k * t + (k - 1) * gap + span * 0.7;
  const top = C - total / 2 + span * 0.7;
  const layers: LogoLayer[] = Array.from({ length: k }, (_, i) => {
    const y = top + i * (t + gap);
    return {
      shape: { kind: 'poly', pts: [[C - span, y + span * 0.7], [C, y], [C + span, y + span * 0.7], [C + span, y + span * 0.7 + t], [C, y + t], [C - span, y + span * 0.7 + t]] },
      tone: i === 0 ? 'second' : 'primary',
    };
  });
  return { recipe: 'chevrons', layers, modules: 1, minStroke: t, minGap: gap };
};

const shield = (): Pt[] => [[C - 17, C - 18], [C + 17, C - 18], [C + 17, C + 2], ...quad([C + 17, C + 2], [C + 15, C + 15], [C, C + 21]), ...quad([C, C + 21], [C - 15, C + 15], [C - 17, C + 2])];
const rounded = (x0: number, x1: number, r: number): Pt[] => {
  const corner = (cx: number, cy: number, a0: number) => Array.from({ length: 9 }, (_, i) => [cx + r * Math.cos(a0 + (i / 8) * (Math.PI / 2)), cy + r * Math.sin(a0 + (i / 8) * (Math.PI / 2))] as Pt);
  return [...corner(x1 - r, x1 - r, 0), ...corner(x0 + r, x1 - r, Math.PI / 2), ...corner(x0 + r, x0 + r, Math.PI), ...corner(x1 - r, x0 + r, Math.PI * 1.5)];
};

const BUILD: Readonly<Record<LogoRecipe, Build>> = { overlap, radial, rings, stripes, fold, emblem, crescent, chevrons };

/** How well each recipe fits each side of a brand (the research's personality table). */
const FIT: Readonly<Record<LogoRecipe, Partial<StyleVector>>> = {
  overlap: { playfulness: 1, community: 1, minimalism: 0.6, warmth: 0.5 },
  radial: { calm: 1, warmth: 0.8, playfulness: 0.6 },
  rings: { community: 1, premium: 0.8, calm: 0.6 },
  stripes: { premium: 0.8, energy: 0.7, density: 0.7 },
  fold: { density: 1, energy: 0.6, minimalism: 0.3 },
  emblem: { premium: 1, energy: 0.5, density: 0.4 },
  crescent: { calm: 0.9, minimalism: 0.8, playfulness: 0.4 },
  chevrons: { energy: 1, minimalism: 0.4 },
};

/** The recipes ranked for a brand: best fit first. */
export const recipesFor = (v: StyleVector): LogoRecipe[] => {
  const score = (r: LogoRecipe) => Object.entries(FIT[r]).reduce((s, [k, w]) => s + (v[k as keyof StyleVector] ?? 0.5) * (w ?? 0), 0) / Object.values(FIT[r]).reduce((s, w) => s + (w ?? 0), 0);
  return [...LOGO_RECIPES].sort((a, b) => score(b) - score(a));
};

/**
 * The brand's mark: one of its three best-fitting recipes (the fingerprint
 * picks), in a variant from the fingerprint. The same brand always gets the
 * same mark; a variant that fails checkLogo is redrawn with the next seed.
 */
export const logoFor = (fingerprint: string, vector: StyleVector, recipe?: LogoRecipe): LogoMark => {
  const h = hashOf(fingerprint);
  const chosen = recipe ?? recipesFor(vector)[h % 3]!;
  for (let attempt = 0; attempt < 8; attempt++) {
    const mark = balance(BUILD[chosen](rngOf(h + attempt * 7919), vector));
    if (checkLogo(mark).length === 0) return mark;
  }
  return balance(BUILD[chosen](rngOf(h), vector));
};

const moved = (sh: LogoShape, dx: number, dy: number): LogoShape =>
  sh.kind === 'poly' ? { kind: 'poly', pts: sh.pts.map(([x, y]) => [x + dx, y + dy] as Pt) } : { ...sh, cx: sh.cx + dx, cy: sh.cy + dy };

/** Optical centring: the form moves so its weight (not its box) sits in the middle, as a designer would nudge it. */
export const balance = (mark: LogoMark): LogoMark => {
  const n = 48;
  let ink = 0;
  let sx = 0;
  let sy = 0;
  rasterise(mark, n).forEach((row, j) => row.forEach((t, i) => t && ((ink += 1), (sx += i + 0.5), (sy += j + 0.5))));
  if (!ink) return mark;
  const dx = C - (sx / ink) * (LOGO_GRID / n);
  const dy = C - (sy / ink) * (LOGO_GRID / n);
  return { ...mark, layers: mark.layers.map((l) => ({ ...l, shape: moved(l.shape, dx, dy), cuts: l.cuts?.map((c) => moved(c, dx, dy)) })) };
};

/* ------------------------------- colours ------------------------------ */

/** The mark's colours from the brand's: the primary, a second (the brand's, else a hue turned 40°), their deeper mix, a light and a dark tone. */
export const logoTones = (primary: Hex, second?: Hex): Readonly<Record<LogoTone, Hex>> => {
  const p = hexToOklch(primary);
  const s = second && second.toLowerCase() !== primary.toLowerCase() ? second : oklchToHex({ ...p, h: (p.h + 40) % 360, l: Math.min(0.82, p.l + 0.08) });
  const q = hexToOklch(s);
  // The overlap: deeper than either colour, its hue halfway between them the short way round, never muddy (full chroma).
  const dh = ((q.h - p.h + 540) % 360) - 180;
  return {
    primary,
    second: s,
    mix: oklchToHex({ l: Math.max(0.28, Math.min(p.l, q.l) - 0.1), c: Math.max(p.c, q.c), h: (p.h + dh / 2 + 360) % 360 }),
    light: shift(primary, { l: Math.min(0.92, p.l + 0.16) }),
    dark: shift(primary, { l: Math.max(0.18, p.l - 0.16) }),
  };
};

/**
 * The second colour as the logo draws it: the brand's own second colour, or
 * the one the mark derives when the brand has none. Graphics beside the logo
 * (lines, marks, pulses) use it so the page and the mark agree; it is lifted to
 * 3:1 on `bg` (WCAG 1.4.11, non-text contrast).
 */
export const logoSecond = (colors: { accent: string; secondary: string; bg: string }): Hex =>
  ensureContrast(logoTones(colors.accent as Hex, colors.secondary !== colors.accent ? (colors.secondary as Hex) : undefined).second, colors.bg as Hex, 3);

/* ------------------------------- checks ------------------------------- */

/** Rules a generated mark must meet (from Rand, Haviv, Apple's and Material's icon grids). */
export const LOGO_LIMITS = {
  /** Distinct primitives a person reads. */
  maxModules: 3,
  /** Colours, counting the overlap tone. */
  maxTones: 3,
  /** Thinnest stroke: about 1 px when drawn at 16 px (6% of the mark). */
  minStroke: LOGO_GRID * 0.06,
  /** Narrowest gap or cut (5%). */
  minGap: LOGO_GRID * 0.05,
  /** The form's centre of mass this close to the middle (3%). */
  maxOffCentre: LOGO_GRID * 0.03,
  /** The form spans 60–92% of the canvas: a clear margin, no tiny mark. */
  minSpan: 0.6,
  maxSpan: 0.92,
  /** Share of the canvas the ink covers: not a hairline, not a slab. */
  minInk: 0.12,
  maxInk: 0.7,
} as const;

/** Which tone covers a point of the grid (null: empty), painting layers in order. */
export const toneAt = (mark: LogoMark, x: number, y: number): LogoTone | null => {
  let tone: LogoTone | null = null;
  for (const l of mark.layers) if (inShape(l.shape, x, y) && !(l.cuts ?? []).some((c) => inShape(c, x, y))) tone = l.tone;
  return tone;
};

/** The mark sampled on an n×n grid (n = 16 is the favicon test). */
export const rasterise = (mark: LogoMark, n: number): (LogoTone | null)[][] =>
  Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => toneAt(mark, ((i + 0.5) * LOGO_GRID) / n, ((j + 0.5) * LOGO_GRID) / n)));

/** What breaks the rules, in words (empty: a sound mark). */
export const checkLogo = (mark: LogoMark): string[] => {
  const out: string[] = [];
  const L = LOGO_LIMITS;
  if (mark.modules > L.maxModules) out.push(`${mark.modules} different shapes (at most ${L.maxModules})`);
  const tones = new Set(mark.layers.map((l) => l.tone));
  if (tones.size > L.maxTones) out.push(`${tones.size} colours (at most ${L.maxTones})`);
  if (mark.minStroke < L.minStroke) out.push(`a ${mark.minStroke.toFixed(1)} stroke vanishes at 16 px (at least ${L.minStroke.toFixed(1)})`);
  if (mark.minGap < L.minGap) out.push(`a ${mark.minGap.toFixed(1)} gap closes up at 16 px (at least ${L.minGap.toFixed(1)})`);
  const n = 64;
  const grid = rasterise(mark, n);
  let ink = 0;
  let sx = 0;
  let sy = 0;
  let x0 = n;
  let x1 = -1;
  let y0 = n;
  let y1 = -1;
  grid.forEach((row, j) =>
    row.forEach((t, i) => {
      if (!t) return;
      ink += 1;
      sx += i;
      sy += j;
      x0 = Math.min(x0, i);
      x1 = Math.max(x1, i);
      y0 = Math.min(y0, j);
      y1 = Math.max(y1, j);
    }),
  );
  if (ink === 0) return [...out, 'nothing is drawn'];
  const share = ink / (n * n);
  if (share < L.minInk || share > L.maxInk) out.push(`ink covers ${Math.round(share * 100)}% of the canvas (${L.minInk * 100}–${L.maxInk * 100}%)`);
  const off = Math.hypot(sx / ink + 0.5 - n / 2, sy / ink + 0.5 - n / 2) * (LOGO_GRID / n);
  if (off > L.maxOffCentre) out.push(`its weight sits ${off.toFixed(1)} off centre (at most ${L.maxOffCentre.toFixed(1)})`);
  const span = Math.max(x1 - x0 + 1, y1 - y0 + 1) / n;
  if (span < L.minSpan || span > L.maxSpan) out.push(`it spans ${Math.round(span * 100)}% of the canvas (${L.minSpan * 100}–${L.maxSpan * 100}%)`);
  return out;
};

/* ------------------------------- drawing ------------------------------ */

const f = (n: number) => Number(n.toFixed(2));
/** SVG path data for a shape (rings as two circles, even-odd). */
export const pathOf = (s: LogoShape): string => {
  if (s.kind === 'poly') return `M${s.pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' L')} Z`;
  const circle = (cx: number, cy: number, r: number) => `M${f(cx - r)},${f(cy)} a${f(r)},${f(r)} 0 1,0 ${f(2 * r)},0 a${f(r)},${f(r)} 0 1,0 ${f(-2 * r)},0 Z`;
  if (s.kind === 'circle') return circle(s.cx, s.cy, s.r);
  return `${circle(s.cx, s.cy, s.r + s.w / 2)} ${circle(s.cx, s.cy, s.r - s.w / 2)}`;
};

/** Mask paint: what a cut keeps (white) and what it removes (black). Luminance, not colour. */
export const MASK_KEEP = '#fff';
export const MASK_CUT = '#000';

/** The mark as a standalone SVG document (a favicon, an app icon source, a file to hand a designer). */
export const logoSvg = (mark: LogoMark, tones: Readonly<Record<LogoTone, Hex>>, size = LOGO_GRID): string => {
  const masks: string[] = [];
  // Mask ids unique to this drawing: several logos on one page must not share them.
  const id = `lg${hashOf(JSON.stringify(mark.layers)).toString(36)}`;
  const paths = mark.layers.map((l, i) => {
    if (!l.cuts?.length) return `<path d="${pathOf(l.shape)}" fill="${tones[l.tone]}" fill-rule="evenodd"/>`;
    masks.push(`<mask id="${id}c${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${LOGO_GRID}" height="${LOGO_GRID}"><rect width="${LOGO_GRID}" height="${LOGO_GRID}" fill="${MASK_KEEP}"/>${l.cuts.map((c) => `<path d="${pathOf(c)}" fill="${MASK_CUT}" fill-rule="evenodd"/>`).join('')}</mask>`);
    return `<path d="${pathOf(l.shape)}" fill="${tones[l.tone]}" fill-rule="evenodd" mask="url(#${id}c${i})"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${LOGO_GRID} ${LOGO_GRID}">${masks.length ? `<defs>${masks.join('')}</defs>` : ''}${paths.join('')}</svg>`;
};
