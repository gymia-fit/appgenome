/**
 * The dev overlay's design check, run headless over the website and the two example apps (every tab), at phone and desktop
 * width, scrolling through each page. Same rules as the overlay (auditDom).
 *
 *   npm run web                 # or any server on BASE
 *   npm run design-check        # prints each finding with its fix; exit 1 on errors
 *   npm run design-check -- --strict | --max-warnings 0 | --json | --deep
 *
 * Rules come from the page's own provider (its brand, theme and app rules), else
 * appgenome.rules.ts (RULES=… for another file). See scripts/audit-page.ts.
 */
import { chromium, type Page } from 'playwright';
import { RULEBOOK } from '../src/rules/registry';
import type { ResolvedRules } from '../src/rules/types';
import { auditPage as auditScreen, finish, focusFindings, loadRules, OPTIONS, preparePage, type Located } from './audit-page';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 900 },
] as const;
// Remixed looks too (&seed=): a colour pair that holds on the site's own brand can fail on another.
const ROUTES = ['/', '/?p=docs/introduction', '/?p=docs/installation', '/?p=docs/rules', '/?p=docs/concepts', '/?p=docs/ai-test', '/?p=docs/ai-test-fern', '/?seed=4', '/?p=docs/installation&seed=4', '/?p=docs/introduction&seed=5', '/?p=docs/installation&seed=7', '/?app=todo', '/?app=shop', '/?app=marketing', '/?app=promo', '/?app=todo&os=android', '/?app=shop&os=ios', '/?os=ios', '/?os=android', ...(process.env.ROUTES?.split(',') ?? [])];
const PAGES = Number(process.env.PAGES ?? 12);

const scrollBy = async (page: Page, dy: number): Promise<boolean> =>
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

const auditPage = async (page: Page, height: number, into: Map<string, Located>, where: string, rules: ResolvedRules) => {
  for (let n = 1; n <= PAGES; n++) {
    const found = await auditScreen(page, rules);
    for (const f of found) {
      const key = `${f.rule}|${f.detail ?? f.message}`;
      if (!into.has(key)) into.set(key, { ...f, where });
    }
    if (!(await scrollBy(page, height - 160))) break;
    await page.waitForTimeout(400);
  }
};

const main = async () => {
  const rules = await loadRules();
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const all = new Map<string, Located>();
  const keep = (where: string) => (f: Located | Omit<Located, 'where'>) => {
    const key = `${f.rule}|${f.detail ?? f.message}`;
    if (!all.has(key)) all.set(key, { ...f, where });
  };
  for (const size of SIZES) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    await preparePage(page);
    for (const route of ROUTES) {
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      await auditPage(page, size.height, all, `${size.name} ${route}`, rules);
      if (OPTIONS.deep) (await focusFindings(page, rules)).forEach(keep(`${size.name} ${route}`));
      // The landing's token network: opened, so its drawing (connector-hidden) is checked too.
      if (route === '/') {
        const wired = page.getByRole('button', { name: 'How it is wired' }).first();
        if (await wired.count()) {
          await wired.click();
          await page.waitForTimeout(1200);
          await page.evaluate(() => Array.from(document.querySelectorAll('svg')).sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]?.scrollIntoView({ block: 'start' }));
          await page.waitForTimeout(400);
          (await auditScreen(page, rules)).forEach(keep(`${size.name} / network`));
        }
      }
      // Example apps: every tab of the tab bar.
      if (route.includes('app=')) {
        const tabs = await page.getByRole('tab').all();
        for (let i = 0; i < tabs.length; i++) {
          const tab = page.getByRole('tab').nth(i);
          const name = (await tab.getAttribute('aria-label')) ?? (await tab.innerText()).trim();
          await tab.click();
          await page.waitForTimeout(800);
          await auditPage(page, size.height, all, `${size.name} ${route} tab ${name}`, rules);
        }
      }
    }
    await page.close();
  }
  await browser.close();
  finish([...all.values()], (rule) => RULEBOOK[rule]?.fix ?? '');
};

void main();
