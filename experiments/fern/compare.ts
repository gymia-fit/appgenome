/**
 * Compares the two Fern builds the same way: code size and hand-typed design
 * values, then every surface in Chrome (the app as iOS, Android and web at
 * phone size, the web app on a desktop, the landing page, the promo page)
 * through appgenome's own design check, and the exported PNGs against the
 * sizes the prompt asked for.
 *
 *   cd /home/claude/appgenome && npx tsx /home/claude/experiment2/compare.ts
 */
import { chromium, type Page } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { auditDom, DESIGN_RULES } from '/home/claude/appgenome/src/runtime/design-audit';
import { resolveRules } from '/home/claude/appgenome/src/rules/config';
import { literalsIn } from '/home/claude/appgenome/src/rules/static';

const ROOT = '/home/claude/experiment2';
const SHOTS = join(ROOT, 'shots');
const TABS = ['Today', 'Plants', 'Week', 'Settings'];
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.json': 'application/json' };
/** What the prompt asked for: size -> count. */
const ASKED: Record<string, number> = { '1320x2868': 3, '1080x1920': 6, '1024x500': 1, '1080x1350': 2 };
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };

type Finding = { rule: string; severity: string; message: string };

const serve = (dir: string, port: number) =>
  new Promise<() => void>((done) => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent((req.url ?? '/').split('?')[0]!);
      let file = join(dir, path);
      if (!existsSync(file) || path === '/') file = join(dir, 'index.html');
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(readFileSync(file));
    }).listen(port, () => done(() => server.close()));
  });

const files = (dir: string, skip: (p: string) => boolean): string[] =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        if (skip(p)) return [];
        return statSync(p).isDirectory() ? files(p, skip) : /\.(tsx?|mts)$/.test(n) ? [p] : [];
      })
    : [];

const code = (name: string) => {
  const dir = join(ROOT, name);
  const skip = (p: string) => /node_modules|src\/appgenome|\/dist|\/\.|skills/.test(p);
  const all = [...files(join(dir, 'src'), skip), ...files(join(dir, 'scripts'), skip), ...['App.tsx'].map((f) => join(dir, f)).filter(existsSync)];
  const text = all.map((f) => readFileSync(f, 'utf8'));
  const lines = text.reduce((s, t) => s + t.split('\n').filter((l) => l.trim() !== '').length, 0);
  const literals = text.reduce((s, t) => s + literalsIn(t).length, 0);
  const hex = text.reduce((s, t) => s + (t.match(/['"`]#[0-9a-fA-F]{3,8}['"`]/g) ?? []).length, 0);
  return { files: all.map((f) => relative(dir, f)), lines, literals, hex };
};

const pngSize = (file: string) => {
  const b = readFileSync(file);
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
};

const promoFiles = (name: string) => {
  const dir = join(ROOT, name, 'promo');
  const pngs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.png')) : [];
  const sizes: Record<string, number> = {};
  for (const f of pngs) sizes[pngSize(join(dir, f))] = (sizes[pngSize(join(dir, f))] ?? 0) + 1;
  const missing = Object.entries(ASKED).filter(([s, n]) => (sizes[s] ?? 0) < n).map(([s, n]) => `${n - (sizes[s] ?? 0)} × ${s}`);
  return { count: pngs.length, sizes, missing };
};

const audit = async (page: Page): Promise<Finding[]> =>
  page.evaluate(
    ([rules, res]) =>
      (window as unknown as { __auditDom: typeof auditDom })
        .__auditDom(document, { rules: rules as never, resolved: res as never })
        .filter((f) => !f.suppressed)
        .map((f) => ({ rule: f.rule, severity: f.severity, message: f.message })),
    [DESIGN_RULES, resolveRules({})] as const,
  );

const scrollAll = async (page: Page, where: string, out: Map<string, Finding & { where: string }>) => {
  for (let i = 0; i < 8; i++) {
    for (const f of await audit(page)) out.set(`${f.rule}|${f.message}`, { ...f, where });
    const moved = await page.evaluate(() => {
      const els = [document.scrollingElement, ...Array.from(document.querySelectorAll('div'))].filter((e): e is Element => !!e && e.scrollHeight > e.clientHeight + 4 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowY) || e === document.scrollingElement);
      const box = els.sort((a, b) => b.clientHeight - a.clientHeight).find((e) => e.scrollHeight > e.clientHeight + 4);
      if (!box) return false;
      const before = box.scrollTop;
      box.scrollTop += box.clientHeight * 0.8;
      return box.scrollTop > before;
    });
    if (!moved) break;
    await page.waitForTimeout(250);
  }
};

const surfaces = async (name: string, port: number) => {
  const dist = join(ROOT, name, 'dist');
  if (!existsSync(join(dist, 'index.html'))) return { error: 'no dist/' };
  const stop = await serve(dist, port);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const crashes: string[] = [];
  const found = new Map<string, Finding & { where: string }>();
  const open = async (route: string, size: { width: number; height: number }) => {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => crashes.push(`${route}: ${e.message}`));
    await page.addInitScript(`window.__name = (f) => f; window.__auditDom = ${auditDom.toString()};`);
    await page.goto(`http://localhost:${port}${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    return page;
  };
  for (const [os, size] of [['ios', PHONE], ['android', PHONE], ['web', PHONE], ['web', DESKTOP]] as const) {
    const label = `${os}-${size === PHONE ? 'phone' : 'desktop'}`;
    const page = await open(`/?os=${os}`, size);
    for (const tab of TABS) {
      const target = page.getByRole('tab', { name: new RegExp(tab, 'i') }).or(page.getByRole('link', { name: new RegExp(`^${tab}`, 'i') })).or(page.getByRole('button', { name: new RegExp(`^${tab}$`, 'i') })).first();
      if (await target.count()) {
        await target.click().catch(() => undefined);
        await page.waitForTimeout(700);
      }
      await page.screenshot({ path: join(SHOTS, `${name}-${label}-${tab.toLowerCase()}.png`) });
      await scrollAll(page, `${label} ${tab}`, found);
    }
    await page.close();
  }
  for (const [size, label] of [[PHONE, 'phone'], [DESKTOP, 'desktop']] as const) {
    const page = await open('/?page=landing', size);
    await page.screenshot({ path: join(SHOTS, `${name}-landing-${label}.png`), fullPage: true });
    await scrollAll(page, `landing ${label}`, found);
    await page.close();
  }
  const promo = await open('/?promo', { width: 1400, height: 1000 });
  for (const f of await audit(promo)) found.set(`${f.rule}|${f.message}`, { ...f, where: 'promo' });
  await promo.close();
  await browser.close();
  stop();
  const all = [...found.values()];
  const by = (s: string) => all.filter((f) => f.severity === s).length;
  const rules: Record<string, number> = {};
  for (const f of all) rules[`${f.severity} ${f.rule}`] = (rules[`${f.severity} ${f.rule}`] ?? 0) + 1;
  return { errors: by('error'), warnings: by('warn'), crashes, rules, findings: all };
};

const main = async () => {
  mkdirSync(SHOTS, { recursive: true });
  const out: Record<string, unknown> = {};
  for (const [name, port] of [['haiku', 8301], ['opus', 8302]] as const) {
    out[name] = { code: code(name), promo: promoFiles(name), check: await surfaces(name, port) };
  }
  writeFileSync(join(ROOT, 'compare.json'), JSON.stringify(out, null, 2));
  for (const [name, r] of Object.entries(out) as [string, { code: ReturnType<typeof code>; promo: ReturnType<typeof promoFiles>; check: Awaited<ReturnType<typeof surfaces>> }][]) {
    console.log(`\n${name}: ${r.code.lines} lines in ${r.code.files.length} files, ${r.code.literals} literal design values (${r.code.hex} hex colours)`);
    console.log(`  promo: ${r.promo.count} PNGs ${JSON.stringify(r.promo.sizes)}${r.promo.missing.length ? ` missing ${r.promo.missing.join(', ')}` : ''}`);
    if ('error' in r.check) console.log(`  ${r.check.error}`);
    else {
      console.log(`  design check: ${r.check.errors} errors, ${r.check.warnings} warnings, ${r.check.crashes.length} crashes`);
      for (const [k, n] of Object.entries(r.check.rules).sort((a, b) => b[1] - a[1])) console.log(`    ${n}  ${k}`);
    }
  }
};
void main();
