/**
 * The full runtime scan: every page of the website (each guide and each
 * component page), every example app and each of its tabs, at phone, tablet and
 * desktop width, in light and dark. On each it collects what a visitor could
 * hit: uncaught errors, console errors and warnings (React, the library's own
 * runtime warnings), failed requests, and every design-check finding (errors,
 * warnings and advice). Done when it reports nothing.
 *
 *   npm run web                      # or any server on BASE
 *   npm run runtime-scan             # exit 1 on any problem
 *   ONLY=docs/button,app=shop npm run runtime-scan
 */
import { chromium, type Page } from 'playwright';
import { COMPONENTS } from '../src/engine/components';
import { RULEBOOK } from '../src/rules/registry';
import type { ResolvedRules } from '../src/rules/types';
import { auditPage as auditScreen, loadRules, preparePage } from './audit-page';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 900 },
].filter((s) => !process.env.SIZES || process.env.SIZES.split(',').includes(s.name));
const SCHEMES = (process.env.SCHEMES?.split(',') ?? ['light', 'dark']) as ('light' | 'dark')[];
const GUIDES = ['introduction', 'installation', 'generate', 'provider', 'variants', 'theming', 'rules', 'ai-test'];
const APPS = ['todo', 'shop', 'marketing', 'skeleton', 'todo&os=android', 'shop&os=ios', 'shop&os=android'];
const ROUTES = [
  '/',
  '/?os=ios',
  '/?os=android',
  '/?seed=4',
  '/?seed=7',
  ...GUIDES.map((g) => `/?p=docs/${g}`),
  ...COMPONENTS.map((c) => `/?p=docs/${c.id}`),
  ...APPS.map((a) => `/?app=${a}`),
].filter((r) => !process.env.ONLY || process.env.ONLY.split(',').some((o: string) => r.includes(o)));
const SCREENS = Number(process.env.SCREENS ?? 10);

type Problem = { kind: string; where: string; message: string };

/** The page's main scroller, scrolled by one screen; false at the end. */
const scrollOn = (page: Page, dy: number): Promise<boolean> =>
  page.evaluate((d) => {
    const scrollers = [document.scrollingElement as HTMLElement, ...Array.from(document.querySelectorAll('div'))].filter((el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      return (el === document.scrollingElement || cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4;
    });
    const main = scrollers.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
    if (!main) return false;
    const before = main.scrollTop;
    main.scrollTop += d;
    return main.scrollTop > before;
  }, dy);

const main = async () => {
  const rules: ResolvedRules = await loadRules();
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const problems = new Map<string, Problem>();
  const add = (p: Problem) => {
    const key = `${p.kind}|${p.message}`;
    if (!problems.has(key)) problems.set(key, p);
  };
  let where = '';
  for (const scheme of SCHEMES)
    for (const size of SIZES) {
      const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, colorScheme: scheme });
      page.on('pageerror', (e) => add({ kind: 'crash', where, message: e.message }));
      page.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') add({ kind: `console.${m.type()}`, where, message: m.text().slice(0, 400) });
      });
      page.on('requestfailed', (r) => add({ kind: 'request', where, message: `${r.failure()?.errorText ?? 'failed'} ${r.url()}` }));
      page.on('response', (r) => {
        if (r.status() >= 400) add({ kind: 'http', where, message: `${r.status()} ${r.url()}` });
      });
      await preparePage(page);
      const audit = async (at: string) => {
        // Proportions no rule sees (nothing overflows or is cut): a side column must never
        // be wider than the page it sits beside (a ScrollView that grew once took 536 px).
        const sides = await page.evaluate(() => {
          const out: string[] = [];
          for (const nav of Array.from(document.querySelectorAll('[role=navigation]'))) {
            const label = nav.getAttribute('aria-label') ?? '';
            if (label !== 'Documentation' && label !== 'On this page') continue;
            const heading = document.querySelector('[role=heading][aria-level="1"], h1');
            if (!heading) continue;
            const side = nav.getBoundingClientRect();
            const pageCol = heading.parentElement!.getBoundingClientRect();
            // Side by side only: on a phone the index sits in a sheet or after the page.
            if (side.right <= pageCol.left + 1 || side.left >= pageCol.right - 1) {
              if (side.width > pageCol.width) out.push(`${label} column ${Math.round(side.width)}px is wider than the page ${Math.round(pageCol.width)}px`);
            }
          }
          return out;
        });
        for (const m of sides) add({ kind: 'layout.error', where: at, message: m });
        for (let n = 1; n <= SCREENS; n++) {
          for (const f of await auditScreen(page, rules))
            if (!f.suppressed) add({ kind: `design.${f.severity ?? 'error'}`, where: at, message: `[${f.rule}] ${f.detail ?? f.message}${f.selector ? ` at ${f.selector}` : ''}` });
          if (!(await scrollOn(page, size.height - 160))) break;
          await page.waitForTimeout(250);
        }
      };
      for (const [n, route] of ROUTES.entries()) {
        where = `${scheme} ${size.name} ${route}`;
        process.stderr.write(`[${n + 1}/${ROUTES.length}] ${where}\n`);
        await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(1200);
        await audit(where);
        if (route.includes('app=')) {
          const count = await page.getByRole('tab').count();
          for (let i = 0; i < count; i++) {
            const tab = page.getByRole('tab').nth(i);
            const name = (await tab.getAttribute('aria-label')) ?? (await tab.innerText()).trim();
            where = `${scheme} ${size.name} ${route} tab ${name}`;
            await tab.click().catch(() => undefined);
            await page.waitForTimeout(700);
            await audit(where);
          }
        }
      }
      await page.close();
      process.stderr.write(`scanned ${scheme} ${size.name}: ${problems.size} problems so far\n`);
    }
  await browser.close();
  const list = [...problems.values()];
  for (const p of list) console.log(`${p.kind} @ ${p.where}\n    ${p.message}${p.kind.startsWith('design.') ? `\n    fix: ${RULEBOOK[p.message.slice(1, p.message.indexOf(']'))]?.fix ?? ''}` : ''}`);
  const totals: Record<string, number> = {};
  for (const p of list) totals[p.kind] = (totals[p.kind] ?? 0) + 1;
  console.log('\ntotals', totals, `\n${list.length} problems over ${ROUTES.length} routes x ${SIZES.length} sizes x ${SCHEMES.length} schemes`);
  process.exitCode = list.length ? 1 : 0;
};

void main();
