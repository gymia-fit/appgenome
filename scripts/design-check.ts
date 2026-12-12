/**
 * The dev overlay's design check, run headless over the pages shots does not
 * cover: the website and the two example apps (every tab), at phone and desktop
 * width, scrolling through each page. Same rules as the overlay and shots (auditDom).
 *
 *   npm run web                 # or any server on BASE
 *   npm run design-check        # prints each finding with its fix; exit 1 if any
 */
import { chromium, type Page } from 'playwright';
import { auditDom, DESIGN_RULES, type DesignFinding, type DesignRuleId } from '../src/runtime/design-audit';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 900 },
] as const;
const ROUTES = ['/', '/?p=docs/introduction', '/?app=todo', '/?app=shop', ...(process.env.ROUTES?.split(',') ?? [])];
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

const auditPage = async (page: Page, height: number, into: Map<string, DesignFinding & { where: string }>, where: string) => {
  for (let n = 1; n <= PAGES; n++) {
    const found = await page.evaluate(auditDom as () => DesignFinding[]);
    for (const f of found) {
      const key = `${f.rule}|${f.detail ?? f.message}`;
      if (!into.has(key)) into.set(key, { ...f, where });
    }
    if (!(await scrollBy(page, height - 160))) break;
    await page.waitForTimeout(400);
  }
};

const main = async () => {
  const browser = await chromium.launch();
  const all = new Map<string, DesignFinding & { where: string }>();
  for (const size of SIZES) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    await page.addInitScript('window.__name = (f) => f; window.__APPGENOME_DESIGN_CHECK__ = false;');
    for (const route of ROUTES) {
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      await auditPage(page, size.height, all, `${size.name} ${route}`);
      // Example apps: every tab of the tab bar.
      if (route.includes('app=')) {
        const tabs = await page.getByRole('tab').all();
        for (let i = 0; i < tabs.length; i++) {
          const tab = page.getByRole('tab').nth(i);
          const name = (await tab.getAttribute('aria-label')) ?? (await tab.innerText()).trim();
          await tab.click();
          await page.waitForTimeout(800);
          await auditPage(page, size.height, all, `${size.name} ${route} tab ${name}`);
        }
      }
    }
    await page.close();
  }
  await browser.close();
  const findings = [...all.values()];
  for (const f of findings) {
    console.log(`[${f.rule}] ${f.where}: ${f.message}\n    fix: ${DESIGN_RULES[f.rule as DesignRuleId]?.fix ?? ''}${f.selector ? `\n    at ${f.selector}` : ''}`);
  }
  const totals: Record<string, number> = {};
  for (const f of findings) totals[f.rule] = (totals[f.rule] ?? 0) + 1;
  console.log('\ntotals', totals);
  process.exitCode = findings.length ? 1 : 0;
};

void main();
