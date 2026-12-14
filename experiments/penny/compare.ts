/**
 * Compares the two Penny builds: serves each dist/, opens every tab at phone
 * size, screenshots it and runs the same design check (appgenome's auditDom
 * with its default rules) on the rendered page.
 *
 *   npx tsx compare.ts
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { auditDom, DESIGN_RULES } from '../../src/runtime/design-audit';
import { resolveRules } from '../../src/rules/config';

/** The folder holding haiku-library/ and opus-plain/, each with its dist/ (EXPERIMENT=..., default: this folder). */
const ROOT = process.env.EXPERIMENT ?? __dirname;

const TABS = ['Overview', 'Activity|Transactions', 'Budgets', 'Accounts', 'Settings'];
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.json': 'application/json' };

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

const run = async (name: string, port: number) => {
  const dist = join(ROOT, name, 'dist');
  if (!existsSync(dist)) return { name, error: 'no dist/' };
  const stop = await serve(dist, port);
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(`window.__name = (f) => f; window.__auditDom = ${auditDom.toString()};`);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const resolved = resolveRules({});
  const results: { tab: string; findings: { rule: string; severity: string; message: string }[] }[] = [];
  for (const tab of TABS) {
    const target = page.getByRole('tab', { name: new RegExp(tab, 'i') }).or(page.getByRole('button', { name: new RegExp(`^${tab}`, 'i') })).or(page.getByRole('link', { name: new RegExp(`^${tab}`, 'i') })).first();
    if (await target.count()) {
      await target.click().catch(() => undefined);
      await page.waitForTimeout(800);
    }
    await page.screenshot({ path: join(ROOT, 'shots', `${name}-${tab.split('|')[0]!.toLowerCase()}.png`) });
    const findings = await page.evaluate(
      ([rules, res]) => {
        const w = window as unknown as { __auditDom: typeof auditDom };
        return w.__auditDom(document, { rules: rules as never, resolved: res as never }).map((f) => ({ rule: f.rule, severity: f.severity, message: f.message }));
      },
      [DESIGN_RULES, resolved] as const,
    );
    results.push({ tab, findings });
  }
  await browser.close();
  stop();
  return { name, errors, results };
};

const main = async () => {
  const out = [];
  for (const [name, port] of [['haiku-library', 8201], ['opus-plain', 8202]] as const) if (!process.env.ONLY || process.env.ONLY === name) out.push(await run(name, port));
  writeFileSync(join(ROOT, 'compare.json'), JSON.stringify(out, null, 2));
  for (const r of out) {
    if ('error' in r) {
      console.log(r.name, r.error);
      continue;
    }
    const all = r.results.flatMap((t) => t.findings);
    const by = (s: string) => all.filter((f) => f.severity === s).length;
    console.log(`${r.name}: ${by('error')} errors, ${by('warn')} warnings, page errors ${r.errors.length}`);
    const rules = new Map<string, number>();
    for (const f of all) rules.set(`${f.severity} ${f.rule}`, (rules.get(`${f.severity} ${f.rule}`) ?? 0) + 1);
    for (const [k, n] of [...rules].sort((a, b) => b[1] - a[1])) console.log(`  ${n}  ${k}`);
  }
};
void main();
