/**
 * Step 1 of designing an app: the palette. Prints the brand's tonal palettes,
 * where every colour role comes from, the contrast each pair reaches, and how
 * the colours share a screen (60-30-10).
 *
 * From the app's root (the library in src/appgenome) or the library repo:
 *   npx tsx skills/appgenome/scripts/palette.ts --primary "#0f8b8d" [--accent "#539bc5"] [--warmth 0.4] [--json]
 *   npx tsx skills/appgenome/scripts/palette.ts brand.json   (reads primary, accent/secondary, vector.warmth)
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

type Hex = `#${string}`;
type Roles = Record<string, Hex>;
type Palette = { tones: Record<number, Hex> };
type Trace = { role: string; palette: string; tone: number; hex: Hex; onPalette: boolean };
type ColorModule = {
  CONTRAST_RULES: readonly { fg: string; bg: string; min: number }[];
  contrastRatio: (a: Hex, b: Hex) => number;
  derivePalette: (primary: Hex, scheme: 'light' | 'dark', warmth?: number, options?: { accent?: Hex }) => Roles;
  isHex: (v: string) => v is Hex;
};
type PalettesModule = {
  definePalettes: (brand: { primary: Hex; accent?: Hex; warmth?: number }) => Record<string, Palette>;
  PALETTE_FAMILIES: readonly string[];
  PALETTE_TONES: readonly number[];
  traceRoles: (roles: Roles, palettes: Record<string, Palette>) => Trace[];
};

const libraryRoot = (): string => {
  for (const dir of ['src/appgenome', 'src']) if (existsSync(join(dir, 'engine/palettes.ts'))) return resolve(dir);
  throw new Error('appgenome not found: run this from the app root (src/appgenome) or the library repo');
};

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

/** How a screen shares its colours: 60-30-10, in roles. */
const SHARE = [
  { share: '60%', what: 'dominant: the page and cards', roles: ['bg', 'surface', 'surfaceRaised', 'surfaceSunken'] },
  { share: '30%', what: 'secondary: text, icons, edges, soft brand fills', roles: ['onSurface', 'onSurfaceMuted', 'outline', 'brandContainer', 'accentContainer'] },
  { share: '10%', what: 'accent: the main action, selection, links, charts', roles: ['brand', 'brandText', 'accent', 'focus'] },
];

const main = async (): Promise<void> => {
  const lib = libraryRoot();
  const { CONTRAST_RULES, contrastRatio, derivePalette, isHex } = (await import(pathToFileURL(join(lib, 'engine/color.ts')).href)) as ColorModule;
  const { definePalettes, PALETTE_FAMILIES, PALETTE_TONES, traceRoles } = (await import(pathToFileURL(join(lib, 'engine/palettes.ts')).href)) as PalettesModule;

  type BrandFile = { primary?: string; accent?: string; secondary?: string; vector?: { warmth?: number }; brandJson?: BrandFile };
  const file = args.find((a) => a.endsWith('.json'));
  const fromFile: BrandFile = file ? (JSON.parse(readFileSync(file, 'utf8')) as BrandFile) : {};
  const brand = fromFile.brandJson ?? fromFile;
  const primary = flag('primary') ?? brand.primary;
  const accent = flag('accent') ?? brand.accent ?? (brand.secondary !== brand.primary ? brand.secondary : undefined);
  const warmth = Number(flag('warmth') ?? brand.vector?.warmth ?? 0.3);
  if (!primary || !isHex(primary) || (accent !== undefined && !isHex(accent))) {
    console.error('Give the brand colour: --primary "#rrggbb" [--accent "#rrggbb"] [--warmth 0..1], or a brand.json');
    process.exit(1);
  }
  const second = accent as Hex | undefined;

  const palettes = definePalettes({ primary, ...(second ? { accent: second } : {}), warmth });
  const schemes = (['light', 'dark'] as const).map((scheme) => {
    const roles = derivePalette(primary, scheme, warmth, second ? { accent: second } : {});
    return {
      scheme,
      roles: traceRoles(roles, palettes),
      contrast: CONTRAST_RULES.map((r) => ({ fg: r.fg, bg: r.bg, min: r.min, ratio: Number(contrastRatio(roles[r.fg]!, roles[r.bg]!).toFixed(2)) })),
    };
  });

  if (args.includes('--json')) {
    console.log(JSON.stringify({ palettes, schemes, share: SHARE }, null, 2));
    return;
  }

  const pad = (s: string, n: number) => s.padEnd(n);
  console.log(`\n1. Palettes (tone = lightness ×100)\n`);
  console.log(pad('', 9) + PALETTE_TONES.map((t) => pad(String(t), 8)).join(''));
  for (const f of PALETTE_FAMILIES) console.log(pad(f, 9) + PALETTE_TONES.map((t) => pad(palettes[f]!.tones[t]!, 8)).join(''));
  for (const s of schemes) {
    console.log(`\n2. Roles, ${s.scheme}: each one a tone of its palette\n`);
    for (const r of s.roles) console.log(`  ${pad(r.role, 20)} ${r.hex}  ${pad(r.palette, 8)} ~${pad(String(r.tone), 4)}${r.onPalette ? '' : '  OFF THE PALETTE'}`);
    const failing = s.contrast.filter((c) => c.ratio < c.min);
    console.log(`\n   Contrast: ${s.contrast.length - failing.length}/${s.contrast.length} pairs pass (text 4.5:1, graphics 3:1)`);
    for (const c of failing) console.log(`   FAIL ${c.fg} on ${c.bg}: ${c.ratio}:1, needs ${c.min}:1`);
  }
  console.log(`\n3. How a screen shares them (60-30-10)\n`);
  for (const s of SHARE) console.log(`  ${pad(s.share, 4)} ${pad(s.what, 50)} ${s.roles.join(', ')}`);
  console.log('');
};

void main();
