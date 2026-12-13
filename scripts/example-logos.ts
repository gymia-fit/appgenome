/**
 * npm run logos
 *
 * Draws the example brands' logos (examples/todo/brands/<id>.png) with the
 * logo engine, so the "logo in" of the demo is a mark a designer would sign
 * off: each brand's colours, a recipe that fits its style, held to checkLogo.
 * The brand files beside them were read from these pictures.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { checkLogo, logoFor, logoSvg, logoTones, type LogoRecipe } from '../src/engine/logo';
import type { Hex } from '../src/engine/color';
import type { StyleVector } from '../src/engine/vector';

const DIR = join(__dirname, '..', 'examples', 'todo', 'brands');
const SIZE = 512;

type Example = { id: string; recipe: LogoRecipe; second?: Hex; tile?: Hex };
/** Still Water: six calm petals. Night Shift: nested chevrons on a black app tile. Pip & Co: three overlapping circles. */
const EXAMPLES: readonly Example[] = [
  { id: 'calm', recipe: 'radial', second: '#8fb8c2' },
  { id: 'bold', recipe: 'chevrons', second: '#ffb199', tile: '#111111' },
  { id: 'playful', recipe: 'overlap', second: '#ffc629' },
];

const main = async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  for (const e of EXAMPLES) {
    const brand = JSON.parse(readFileSync(join(DIR, `${e.id}.json`), 'utf8')) as { name: string; primary: Hex; vector: StyleVector };
    const mark = logoFor(brand.name, brand.vector, e.recipe);
    const problems = checkLogo(mark);
    if (problems.length) throw new Error(`${e.id}: ${problems.join('; ')}`);
    const inner = e.tile ? Math.round(SIZE * 0.72) : Math.round(SIZE * 0.9);
    const svg = logoSvg(mark, logoTones(brand.primary, e.second), inner);
    const bg = e.tile ? `background:${e.tile};border-radius:${SIZE * 0.06}px;width:${SIZE * 0.88}px;height:${SIZE * 0.88}px;` : `width:${SIZE}px;height:${SIZE}px;`;
    await page.setContent(`<body style="margin:0;display:grid;place-items:center;width:${SIZE}px;height:${SIZE}px;background:transparent"><div style="display:grid;place-items:center;${bg}">${svg}</div></body>`);
    writeFileSync(join(DIR, `${e.id}.png`), await page.screenshot({ omitBackground: true }));
    console.log(`${e.id}: ${mark.recipe}`);
  }
  await browser.close();
};

void main();
