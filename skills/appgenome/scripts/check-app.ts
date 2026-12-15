/**
 * The design check for an app built with appgenome: opens the exported web
 * build in Chrome at phone and desktop size, visits every tab, scrolls each
 * screen, opens every sheet and dialog a button on it leads to, and runs the
 * library's own rules (auditDom) on what is drawn. Prints every finding with
 * its fix; exits 1 while any error is left.
 *
 *   npx expo export --platform web --dev --output-dir dist   (a dev build: production carries no checks)
 *   npx tsx skills/appgenome/scripts/check-app.ts            # from the app's root
 *   npx tsx skills/appgenome/scripts/check-app.ts --dist web-build --json
 *
 * Needs `playwright` and `tsx` (dev dependencies) and Chrome or Chromium
 * (CHROME=/path/to/chrome, else Playwright's own browser).
 *
 * Content ledger: the first run writes how often each tab shows every word and
 * figure to .appgenome/content.json. Later runs fail with `content-removed` when
 * one is gone or shown half as often (a subtitle dropped from every row), so a
 * finding is never "fixed" by deleting what the screen said. A removal the
 * person wanted goes in .appgenome/content-waivers.json as { "word": "why" }.
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

const CHROMES = [
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ...(process.env.LOCALAPPDATA ? [`${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`] : []),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
/** The whole check stops after this many minutes. */
const GIVE_UP_MIN = 10;
/** The app's screens: the side menu's links on a wide window (AppNav), else the tabs. */
const NAV_SIDE = '[data-testid=ag-side-nav] [role=link]';
const navItems = async (page: Page) => {
  const side = page.locator(NAV_SIDE);
  return (await side.count()) > 0 ? side : page.getByRole('tab');
};

type Finding = { rule: string; severity: string; message: string; fix: string; selector?: string };

const LEDGER = resolve('.appgenome/content.json');
const WAIVERS = resolve('.appgenome/content-waivers.json');
/** Shown at most per tab in a content-removed finding. */
const LIST_MAX = 12;
/** A word shown this share as often as before (or less), and at least DROP_MIN times fewer, counts as removed. */
const DROP_SHARE = 0.5;
const DROP_MIN = 2;
/** Words that change on their own between runs (the clock, relative dates): never counted. */
const VOLATILE = /^(\d{1,2}:\d{2}(:\d{2})?|now|today|yesterday|ago|am|pm|min|mins|sec|secs|hour|hours|day|days)$/i;

/** The words (3+ letters) and figures a screen shows, lower case. */
const tokensOf = (text: string): string[] =>
  (text.toLowerCase().match(/[\p{L}][\p{L}'’-]{2,}|[-+]?[\p{Sc}]?\d[\d.,:]*[%\p{Sc}]?/gu) ?? []).filter((t) => !VOLATILE.test(t));

const readJson = <T,>(file: string, fallback: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback);

const main = async () => {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error(`${DIST}/index.html not found: run npx expo export --platform web --dev --output-dir dist first`);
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
  if (!executablePath && !existsSync(chromium.executablePath())) {
    console.error('check-app: no browser found. Install Chrome or Edge, set CHROME=/path/to/chrome, or run `npx playwright install chromium`.');
    process.exit(2);
  }
  const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), timeout: 60_000 });
  // A stuck page must not hang the agent that runs this: give up loudly instead.
  setTimeout(() => {
    console.error(`check-app: gave up after ${GIVE_UP_MIN} minutes (a page never settled). Fix crashes first, then run it again.`);
    process.exit(3);
  }, GIVE_UP_MIN * 60_000).unref();
  const found = new Map<string, Finding & { where: string }>();
  const crashes: string[] = [];
  /** How often each tab showed each word this run (phone size, outside sheets), for the content ledger. */
  const shown = new Map<string, Map<string, number>>();
  const record = async (page: Page, tab: string) => {
    // Each text element once, however many scroll steps it stays on screen for.
    const texts = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of Array.from(document.querySelectorAll('body *'))) {
        if (el.hasAttribute('data-ag-ledger') || el.closest('[role=dialog],[aria-modal="true"]')) continue;
        const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '').join(' ').trim();
        const r = el.getBoundingClientRect();
        if (!own || r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
        el.setAttribute('data-ag-ledger', '1');
        out.push(own);
      }
      return out;
    });
    const counts = shown.get(tab) ?? new Map<string, number>();
    for (const t of texts.flatMap(tokensOf)) counts.set(t, (counts.get(t) ?? 0) + 1);
    shown.set(tab, counts);
  };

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
    const nav = await navItems(page);
    const tabs = await nav.all();
    const names = tabs.length > 0 ? await Promise.all(tabs.map(async (t) => (await t.getAttribute('aria-label')) ?? (await t.innerText()).trim())) : ['(only screen)'];
    for (const [i, name] of names.entries()) {
      if (tabs.length > 0) {
        await nav.nth(i).click();
        await page.waitForTimeout(700);
      }
      for (let s = 0; s < SCROLLS; s++) {
        await audit(page, `${size.name} / ${name}`);
        if (size.name === 'phone') await record(page, name);
        if (!(await scroll(page))) break;
        await page.waitForTimeout(300);
      }
      // Sheets and dialogs: press each button on the screen; whatever opens is checked too.
      const backToTab = async () => {
        if (tabs.length > 0) await nav.nth(i).click().catch(() => undefined);
        await page.waitForTimeout(400);
      };
      await backToTab();
      const buttons = await page.locator('[role=button],[data-kind]').evaluateAll((els, risky) =>
        els
          .filter((el) => !el.closest('[role=tablist],[role=dialog],[aria-modal="true"],[data-testid=ag-side-nav]') && (el as HTMLElement).offsetParent !== null)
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

  // The content ledger: what a tab said before must still be said, unless the person waived it.
  const ledger = readJson<Record<string, Record<string, number>>>(LEDGER, {});
  const waived = readJson<Record<string, string>>(WAIVERS, {});
  const first = Object.keys(ledger).length === 0;
  for (const [tab, words] of Object.entries(ledger)) {
    const now = shown.get(tab);
    if (!now) continue; // a renamed tab is not a removal of its content
    const gone = Object.entries(words)
      .filter(([w, before]) => !(w in waived) && before - (now.get(w) ?? 0) >= Math.min(before, DROP_MIN) && (now.get(w) ?? 0) <= before * DROP_SHARE)
      .map(([w, before]) => (now.has(w) ? `${w} (${before} → ${now.get(w)})` : w));
    if (gone.length > 0)
      found.set(`content-removed|${tab}`, {
        rule: 'content-removed',
        severity: 'error',
        where: `phone / ${tab}`,
        message: `${gone.length} things the screen said before are gone: ${gone.slice(0, LIST_MAX).join(', ')}${gone.length > LIST_MAX ? ', …' : ''}`,
        fix: 'Put the information back and fix the finding another way (shorter wording, a second line, another tone, a library component that holds it). If the person asked for it to go, list each word in .appgenome/content-waivers.json with the reason.',
      });
  }
  const next: Record<string, Record<string, number>> = { ...ledger };
  // Now's counts, but never below what was there before without a waiver (so the finding stays until it is back).
  for (const [tab, counts] of shown) {
    const merged: Record<string, number> = {};
    for (const [w, n] of Object.entries(ledger[tab] ?? {})) if (!(w in waived)) merged[w] = n;
    for (const [w, n] of counts) merged[w] = Math.max(n, merged[w] ?? 0);
    next[tab] = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)));
  }
  mkdirSync(resolve('.appgenome'), { recursive: true });
  writeFileSync(LEDGER, `${JSON.stringify(next, null, 2)}\n`);
  if (first && !JSON_OUT) console.log(`content ledger saved: ${[...shown.values()].reduce((s, w) => s + w.size, 0)} different words and figures over ${shown.size} tabs (${LEDGER})`);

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
