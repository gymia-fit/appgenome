/**
 * Saves every promo image as a PNG in promo/.
 *
 *   npx expo export --platform web --output-dir dist
 *   npx tsx scripts/capture-promo.ts
 *
 * Serves dist/ on a local port, opens `?promo` to read the manifest, then opens
 * `?promo=<id>` for each image at its logical size and device pixel ratio so the
 * PNG comes out at the exact pixel size each store or network asks for.
 */
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(__dirname, '..');
const dist = join(root, 'dist');
const out = join(root, 'promo');
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';

type Entry = { id: string; file: string; width: number; height: number; dpr: number };

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
};

function serve(): Promise<{ url: string; close: () => void }> {
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    let file = normalize(join(dist, path));
    if (!file.startsWith(dist)) {
      res.writeHead(403).end();
      return;
    }
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(dist, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      ok({ url: `http://127.0.0.1:${port}/`, close: () => server.close() });
    });
  });
}

async function main() {
  if (!existsSync(join(dist, 'index.html'))) {
    throw new Error('dist/ is missing: run `npx expo export --platform web --output-dir dist` first.');
  }
  mkdirSync(out, { recursive: true });
  const { url, close } = await serve();
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--font-render-hinting=none'] });
  try {
    const index = await browser.newPage();
    await index.goto(`${url}?promo`);
    await index.waitForFunction(() => Array.isArray(window.__FERN_PROMOS), null, { timeout: 30_000 });
    const entries = (await index.evaluate(() => window.__FERN_PROMOS)) as Entry[];
    await index.close();

    const only = process.argv.slice(2);
    for (const e of entries) {
      if (only.length && !only.includes(e.id)) continue;
      const context = await browser.newContext({ viewport: { width: e.width, height: e.height }, deviceScaleFactor: e.dpr });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto(`${url}?promo=${e.id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#promo-root', { timeout: 30_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      const file = join(out, e.file);
      await page.screenshot({ path: file, clip: { x: 0, y: 0, width: e.width, height: e.height } });
      console.log(`${e.file}  ${Math.round(e.width * e.dpr)}×${Math.round(e.height * e.dpr)}${errors.length ? `  errors: ${errors.join('; ')}` : ''}`);
      await context.close();
    }
  } finally {
    await browser.close();
    close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
