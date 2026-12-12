/**
 * Screen QA: opens every screen of every example app at phone size, saves
 * screenshots (scrolling through long screens) and audits the rendered layout.
 *
 *   npm run web            # in another terminal (or any server on BASE)
 *   npm run shots          # -> shots/<app>/<screen>-<n>.png + shots/report.json
 *
 * Checks (rendered, so they catch what token rules cannot):
 *   truncated   text cut off with an ellipsis or clipped by its box
 *   offscreen   content wider than the screen (horizontal overflow)
 *   tap-target  buttons, tabs and links smaller than 44 x 44 (Apple HIG, WCAG 2.5.8 enhanced)
 *   font-sizes  more than 6 distinct text sizes on one screen (Refactoring UI)
 *   text-overlap two pieces of text drawn on top of each other
 *   contrast    text below WCAG AA against the colour behind it (4.5:1, 3:1 for large text)
 *   split-figure a short number-with-unit ("93 / 170 g") broken over two lines
 *   anatomy     a part count or shape a component must not have (engine/anatomy.ts):
 *               a short button label on two lines, a control showing more than two icons
 *   one-primary more than one main (primary) button on one screen or in one sheet
 *   tiny-text   text under 12 px, the floor of every theme's smallest type role
 *   edge-hug    text whose glyphs touch the screen edge (no gutter)
 *
 * …and every other rendered-screen rule in the rulebook (src/rules), at the level
 * the app's rules give it. The checks live in src/runtime/design-audit.ts (auditDom);
 * the dev overlay (DesignCheck) runs the same function on the live screen. Each
 * finding in shots/report.json carries its severity; the run exits 1 on errors
 * (--strict, --max-warnings N, --json, --deep as in scripts/audit-page.ts).
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import { RULEBOOK } from '../src/rules/registry';
import type { ResolvedRules, Severity } from '../src/rules/types';
import { auditPage, finish, focusFindings, loadRules, OPTIONS, preparePage, type Located } from './audit-page';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const OUT = 'shots';
const WIDTH = 390;
const HEIGHT = 844;
const PAGES = Number(process.env.PAGES ?? 3);
const ONLY = process.env.APP;

type Finding = { check: string; detail: string; severity: Severity; message: string; suppressed?: string };

/** The page's design findings, in the report's shape. */
const audit = async (page: Page, rules: ResolvedRules): Promise<Finding[]> =>
  (await auditPage(page, rules)).map((f) => ({ check: f.rule, detail: f.detail ?? f.message, severity: f.severity ?? 'error', message: f.message, ...(f.suppressed ? { suppressed: f.suppressed } : {}) }));

/** The scroll container holding the screen, if any. */
const scrollBy = async (page: Page, dy: number): Promise<boolean> =>
  page.evaluate((d) => {
    const scrollers = Array.from(document.querySelectorAll('div')).filter((el) => {
      const cs = getComputedStyle(el);
      return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4;
    });
    const main = scrollers.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
    if (!main) return false;
    const before = main.scrollTop;
    main.scrollTop += d;
    return main.scrollTop > before;
  }, dy);

const main = async () => {
  const specs = readdirSync('src/apps')
    .filter((f) => f.endsWith('.spec.json'))
    .map((f) => JSON.parse(readFileSync(join('src/apps', f), 'utf8')) as { brand: { id: string }; screens: Record<string, unknown>; navigation: { archetype: string } })
    .filter((s) => !ONLY || s.brand.id === ONLY);
  const rules = await loadRules();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  // The __name shim tsx needs, the overlay out of the screenshots, the audit installed.
  await preparePage(page);
  const report: Record<string, Record<string, Finding[]>> = {};
  for (const spec of specs) {
    const id = spec.brand.id;
    mkdirSync(join(OUT, id), { recursive: true });
    report[id] = {};
    // Every screen, then the component gallery (all of the genome's components, long page).
    for (const screen of [...Object.keys(spec.screens), 'gallery']) {
      await page.goto(`${BASE}/?app=${id}&screen=${screen}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      const findings: Finding[] = [];
      for (let n = 1; n <= (screen === 'gallery' ? PAGES * 4 : PAGES); n++) {
        await page.screenshot({ path: join(OUT, id, `${screen}-${n}.png`) });
        findings.push(...(await audit(page, rules)));
        if (!(await scrollBy(page, HEIGHT - 160))) break;
        await page.waitForTimeout(500);
      }
      if (OPTIONS.deep) findings.push(...(await focusFindings(page, rules)).map((f) => ({ check: f.rule, detail: f.detail ?? f.message, severity: f.severity ?? 'error', message: f.message })));
      const seen = new Set<string>();
      report[id]![screen] = findings.filter((f) => (seen.has(f.check + f.detail) ? false : (seen.add(f.check + f.detail), true)));
      process.stdout.write(`${id}/${screen}: ${report[id]![screen]!.length} findings\n`);
    }
    // The navigation's own surface: the menu or the More sheet, opened.
    await page.goto(`${BASE}/?app=${id}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const opener = page.getByRole('button', { name: 'Open menu' }).or(page.getByRole('tab', { name: 'More' }));
    if (await opener.count()) {
      await opener.first().click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(OUT, id, `nav-open-1.png`) });
      report[id]!['nav-open'] = await audit(page, rules);
    }
  }
  // One contact sheet per app: every screenshot in a grid, for a quick visual pass.
  for (const id of Object.keys(report)) {
    const files = readdirSync(join(OUT, id)).filter((f) => f.endsWith('.png')).sort();
    const cells = files
      .map((f) => `<figure><img src="data:image/png;base64,${readFileSync(join(OUT, id, f)).toString('base64')}"><figcaption>${f.replace('.png', '')}</figcaption></figure>`)
      .join('');
    const sheet = await browser.newPage({ viewport: { width: 6 * 200 + 70, height: 800 } });
    await sheet.setContent(`<style>body{margin:10px;background:#222;font:12px sans-serif;color:#ddd;display:grid;grid-template-columns:repeat(6,200px);gap:10px}figure{margin:0}img{width:200px;display:block}</style>${cells}`);
    await sheet.screenshot({ path: join(OUT, `${id}-sheet.png`), fullPage: true });
    await sheet.close();
  }
  await browser.close();
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  const located: Located[] = [];
  for (const [app, screens] of Object.entries(report))
    for (const [screen, list] of Object.entries(screens))
      for (const f of list) located.push({ rule: f.check, message: f.message, fix: '', detail: f.detail, severity: f.severity, where: `${app}/${screen}`, ...(f.suppressed ? { suppressed: f.suppressed } : {}) });
  finish(located, (rule) => RULEBOOK[rule]?.fix ?? '');
};

void main();
