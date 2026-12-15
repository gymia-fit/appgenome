/**
 * Saves the app's promo images (every PromoFrame on its promo route) as PNGs
 * at the exact size each platform asks for, and checks them with the library's
 * design rules first (safe zones, headline, palette, contrast). Run from the
 * app's root after a web build:
 *
 *   npx expo export --platform web --dev --output-dir dist   (a dev build: production carries no checks)
 *   npx tsx skills/appgenome/scripts/export-promo.ts [--route "/?promo"] [--out promo] [--dist dist]
 *
 * Writes <out>/<format>-<n>.png and <out>/promo.json (each file, its format,
 * size and label). Exits 1 while a design error is left, 2 when no browser is found.
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback;
};
const DIST = resolve(arg('--dist', 'dist'));
const ROUTE = arg('--route', '/?promo');
const OUT = resolve(arg('--out', 'promo'));
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };
const CHROMES = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
/** Wide enough that the largest format (the App Store's 1320 px) is drawn at its own size. */
const VIEWPORT = { width: 1400, height: 1000 };

type Finding = { rule: string; severity: string; message: string; fix: string; suppressed?: string };

const libraryRoot = (): string => {
  for (const dir of ['src/appgenome', 'src']) if (existsSync(join(dir, 'runtime/design-audit.ts'))) return resolve(dir);
  throw new Error('appgenome not found: run this from the app root (src/appgenome) or the library repo');
};

const main = async () => {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error(`${DIST}/index.html not found: run npx expo export --platform web --dev --output-dir dist first`);
  const lib = libraryRoot();
  type AuditFn = (root: Document, options: { rules: unknown; resolved: unknown }) => Finding[];
  const { auditDom, DESIGN_RULES } = (await import(pathToFileURL(join(lib, 'runtime/design-audit.ts')).href)) as { auditDom: AuditFn; DESIGN_RULES: unknown };
  const { resolveRules } = (await import(pathToFileURL(join(lib, 'rules/config.ts')).href)) as { resolveRules: (config: object) => unknown };
  const { PROMO_FORMATS } = (await import(pathToFileURL(join(lib, 'engine/promo.ts')).href)) as { PROMO_FORMATS: Record<string, { width: number; height: number; label: string }> };

  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0]!);
    let file = join(DIST, path);
    if (path === '/' || !existsSync(file)) file = join(DIST, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(0, done));
  const port = (server.address() as { port: number }).port;

  const executablePath = process.env.CHROME ?? CHROMES.find((p) => existsSync(p));
  if (!executablePath && !existsSync(chromium.executablePath())) {
    console.error('export-promo: no browser found. Install Chrome or Edge, set CHROME=/path/to/chrome, or run `npx playwright install chromium`.');
    process.exit(2);
  }
  const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), timeout: 60_000 });
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript('window.__name = (f) => f;');
  await page.addInitScript(`window.__auditDom = ${auditDom.toString()};`);
  await page.goto(`http://localhost:${port}${ROUTE}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);

  const frames = page.locator('[data-ag-promo]');
  const count = await frames.count();
  if (count === 0) {
    console.error(`export-promo: no PromoFrame on ${ROUTE}${errors.length ? ` (page error: ${errors[0]})` : ''}. Draw your promo images on that route.`);
    await browser.close();
    server.close();
    process.exit(1);
  }

  const findings = (await page.evaluate(
    ({ rules, resolved }) => (window as unknown as { __auditDom: AuditFn }).__auditDom(document, { rules, resolved }),
    { rules: DESIGN_RULES, resolved: resolveRules({}) },
  )).filter((f) => !f.suppressed);

  mkdirSync(OUT, { recursive: true });
  const made: { file: string; format: string; width: number; height: number; label: string }[] = [];
  const perFormat = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const frame = frames.nth(i);
    const format = (await frame.getAttribute('data-ag-promo')) ?? 'promo';
    const label = (await frame.getAttribute('aria-label')) ?? '';
    const n = (perFormat.get(format) ?? 0) + 1;
    perFormat.set(format, n);
    const file = `${format}-${n}.png`;
    await frame.scrollIntoViewIfNeeded();
    const box = await frame.boundingBox();
    const spec = PROMO_FORMATS[format];
    if (spec && box && (Math.round(box.width) !== spec.width || Math.round(box.height) !== spec.height))
      findings.push({ rule: 'promo-size', severity: 'error', message: `${file} is ${Math.round(box.width)}×${Math.round(box.height)}, ${spec.label} needs ${spec.width}×${spec.height}`, fix: 'Leave out PromoFrame\'s width prop on the promo route: it draws at the exported size.' });
    await frame.screenshot({ path: join(OUT, file) });
    made.push({ file, format, width: Math.round(box?.width ?? 0), height: Math.round(box?.height ?? 0), label });
  }
  writeFileSync(join(OUT, 'promo.json'), `${JSON.stringify(made, null, 2)}\n`);
  await browser.close();
  server.close();

  for (const e of errors) console.log(`crash ${e}`);
  for (const f of findings) console.log(`${f.severity} [${f.rule}] ${f.message}\n    fix: ${f.fix}`);
  const bad = findings.filter((f) => f.severity === 'error').length;
  console.log(`${made.length} images in ${OUT}; ${bad} errors, ${findings.length - bad} warnings, ${errors.length} crashes`);
  process.exit(bad > 0 || errors.length > 0 ? 1 : 0);
};

void main();
