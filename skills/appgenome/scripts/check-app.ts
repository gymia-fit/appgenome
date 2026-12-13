/**
 * The design check for an app built with appgenome: opens the exported web
 * build in Chrome at phone and desktop size, visits every tab, scrolls each
 * screen, opens every sheet and dialog a button on it leads to, and runs the
 * library's own rules (auditDom) on what is drawn. Prints every finding with
 * its fix; exits 1 while any error is left.
 *
 *   npx expo export --platform web --output-dir dist
 *   npx tsx skills/appgenome/scripts/check-app.ts            # from the app's root
 *   npx tsx skills/appgenome/scripts/check-app.ts --dist web-build --json
 *
 * Needs `playwright` and `tsx` (dev dependencies) and Chrome or Chromium
 * (CHROME=/path/to/chrome, else Playwright's own browser).
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Page } from 'playwright';

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback;
};
const DIST = resolve(arg('--dist', 'dist'));
const JSON_OUT = process.argv.includes('--json');
const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 900 },
] as const;
const SCROLLS = 6;
/** Buttons pressed per screen to find its sheets and dialogs. */
const PRESSES = 14;
/** Never pressed while exploring: they change or lose data. */
const RISKY = /delete|remove|sign out|log out|pay|buy|reset|clear|discard/i;
const OVERLAY = '[role=dialog],[aria-modal="true"]';
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };

/** The library inside the app (src/appgenome) or the library repo itself (src). */
const libraryRoot = (): string => {
  for (const dir of ['src/appgenome', 'src']) if (existsSync(join(dir, 'runtime/design-audit.ts'))) return resolve(dir);
  throw new Error('appgenome not found: run this from the app root (src/appgenome) or the library repo');
};

const CHROMES = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];

type Finding = { rule: string; severity: string; message: string; fix: string; selector?: string };

const main = async () => {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error(`${DIST}/index.html not found: run npx expo export --platform web --output-dir dist first`);
  const lib = libraryRoot();
  // Loaded from the library inside the app, so the check always matches the library's own rules.
  type AuditFn = (root: Document, options: { rules: unknown; resolved: unknown }) => Finding[];
  const { auditDom, DESIGN_RULES } = (await import(pathToFileURL(join(lib, 'runtime/design-audit.ts')).href)) as { auditDom: AuditFn; DESIGN_RULES: unknown };
  const { resolveRules } = (await import(pathToFileURL(join(lib, 'rules/config.ts')).href)) as { resolveRules: (config: object) => unknown };
  const resolved = resolveRules({});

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
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const found = new Map<string, Finding & { where: string }>();
  const crashes: string[] = [];

  const audit = async (page: Page, where: string) => {
    const list = (await page.evaluate(
      ([rules, res]) => (window as unknown as { __audit: AuditFn }).__audit(document, { rules, resolved: res }),
      [DESIGN_RULES, resolved] as const,
    )) as Finding[];
    for (const f of list) {
      const key = `${f.rule}|${f.message}`;
      if (!found.has(key)) found.set(key, { ...f, where });
    }
  };

  /** Scroll the page's main scroller by one screen; false at the end. */
  const scroll = (page: Page) =>
    page.evaluate(() => {
      const els = [document.scrollingElement as HTMLElement, ...Array.from(document.querySelectorAll('div'))].filter((el) => {
        if (!el) return false;
        const cs = getComputedStyle(el);
        return (el === document.scrollingElement || cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4;
      });
      const main = els.sort((a, b) => b.clientHeight - a.clientHeight)[0];
      if (!main) return false;
      const before = main.scrollTop;
      main.scrollTop += main.clientHeight * 0.8;
      return main.scrollTop > before;
    });

  for (const size of SIZES) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, isMobile: size.name === 'phone', hasTouch: size.name === 'phone' });
    page.on('pageerror', (e) => crashes.push(`${size.name}: ${e.message}`));
    await page.addInitScript(`window.__name = (f) => f; window.__audit = ${auditDom.toString()};`);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const tabs = await page.getByRole('tab').all();
    const names = tabs.length > 0 ? await Promise.all(tabs.map(async (t) => (await t.getAttribute('aria-label')) ?? (await t.innerText()).trim())) : ['(only screen)'];
    for (const [i, name] of names.entries()) {
      if (tabs.length > 0) {
        await page.getByRole('tab').nth(i).click();
        await page.waitForTimeout(700);
      }
      for (let s = 0; s < SCROLLS; s++) {
        await audit(page, `${size.name} / ${name}`);
        if (!(await scroll(page))) break;
        await page.waitForTimeout(300);
      }
      // Sheets and dialogs: press each button on the screen; whatever opens is checked too.
      const backToTab = async () => {
        if (tabs.length > 0) await page.getByRole('tab').nth(i).click().catch(() => undefined);
        await page.waitForTimeout(400);
      };
      await backToTab();
      const buttons = await page.locator('[role=button],[data-kind]').evaluateAll((els, risky) =>
        els
          .filter((el) => !el.closest('[role=tablist],[role=dialog],[aria-modal="true"]') && (el as HTMLElement).offsetParent !== null)
          .map((el, k) => ({ k, label: (el.getAttribute('aria-label') || (el as HTMLElement).innerText || '').trim() }))
          .filter((b) => b.label && !new RegExp(risky, 'i').test(b.label)),
        RISKY.source,
      );
      const seen = new Set<string>();
      for (const b of buttons.slice(0, PRESSES * 2)) {
        if (seen.size >= PRESSES || seen.has(b.label)) continue;
        seen.add(b.label);
        // Find it again by the same label (the screen may have re-rendered) and mark it for the click.
        const marked = await page.evaluate((label) => {
          document.querySelectorAll('[data-ag-probe]').forEach((el) => el.removeAttribute('data-ag-probe'));
          const el = Array.from(document.querySelectorAll('[role=button],[data-kind]')).find(
            (e) => (e.getAttribute('aria-label') || (e as HTMLElement).innerText || '').trim() === label && !e.closest('[role=dialog],[aria-modal="true"]'),
          );
          el?.setAttribute('data-ag-probe', '1');
          return !!el;
        }, b.label);
        if (!marked) continue;
        const target = page.locator('[data-ag-probe="1"]');
        await target.scrollIntoViewIfNeeded().catch(() => undefined);
        await target.click({ timeout: 1500 }).catch(() => undefined);
        await page.waitForTimeout(700);
        if (await page.locator(OVERLAY).count()) {
          for (let s = 0; s < SCROLLS; s++) {
            await audit(page, `${size.name} / ${name} / ${b.label.split('\n')[0]}`);
            const moved = await page.evaluate((sel) => {
              const box = Array.from(document.querySelectorAll(`${sel} div`)).find((el) => {
                const cs = getComputedStyle(el);
                return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4;
              });
              if (!box) return false;
              const before = box.scrollTop;
              box.scrollTop += box.clientHeight * 0.8;
              return box.scrollTop > before;
            }, OVERLAY);
            if (!moved) break;
            await page.waitForTimeout(300);
          }
          await page.keyboard.press('Escape');
          await page.waitForTimeout(500);
          if (await page.locator(OVERLAY).count()) {
            const close = page.locator(OVERLAY).getByRole('button', { name: /close|cancel|done|back/i }).first();
            if (await close.count()) await close.click().catch(() => undefined);
            await page.waitForTimeout(500);
          }
        }
        await backToTab();
      }
    }
    await page.close();
  }
  await browser.close();
  server.close();

  const all = [...found.values()];
  const errors = all.filter((f) => f.severity === 'error');
  if (JSON_OUT) console.log(JSON.stringify({ errors: errors.length, crashes, findings: all }, null, 2));
  else {
    for (const f of all) console.log(`${f.severity} [${f.rule}] ${f.where}: ${f.message}\n    fix: ${f.fix}${f.selector ? `\n    at ${f.selector}` : ''}`);
    for (const c of crashes) console.log(`crash ${c}`);
    console.log(`\n${errors.length} errors, ${all.length - errors.length} warnings or advice, ${crashes.length} crashes`);
  }
  if (errors.length > 0 || crashes.length > 0) process.exitCode = 1;
};

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
