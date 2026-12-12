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
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const OUT = 'shots';
const WIDTH = 390;
const HEIGHT = 844;
const PAGES = Number(process.env.PAGES ?? 3);
const ONLY = process.env.APP;

type Finding = { check: string; detail: string };

/** Runs in the page. Plain JS, no imports. */
const audit = (): { check: string; detail: string }[] => {
  const out: { check: string; detail: string }[] = [];
  const vw = window.innerWidth;
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  };
  /** The part of an element actually on screen: clipped by every scrolling or overflow-hidden ancestor. */
  const shown = (el: Element): DOMRect | null => {
    let { left, top, right, bottom } = el.getBoundingClientRect();
    for (let n = el.parentElement; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflow === 'visible' && cs.overflowY === 'visible' && cs.overflowX === 'visible') continue;
      const c = n.getBoundingClientRect();
      left = Math.max(left, c.left);
      top = Math.max(top, c.top);
      right = Math.min(right, c.right);
      bottom = Math.min(bottom, c.bottom);
    }
    return right - left > 1 && bottom - top > 1 ? new DOMRect(left, top, right - left, bottom - top) : null;
  };
  const label = (el: Element) => ((el as HTMLElement).innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 50);

  // Leaf text elements.
  /** Text under a sheet or menu is not what the member sees: hit-test its centre. */
  const onTop = (el: Element) => {
    const r = shown(el);
    if (!r) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (el.contains(hit) || hit.contains(el));
  };
  const texts = Array.from(document.querySelectorAll('div[dir], span, div')).filter(
    (el) => visible(el) && Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim().length > 0) && onTop(el),
  ) as HTMLElement[];

  for (const el of texts) {
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 1 && (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.whiteSpace === 'nowrap')) {
      out.push({ check: 'truncated', detail: label(el) });
    } else if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2) {
      out.push({ check: 'truncated', detail: `${label(el)} (line clamp)` });
    }
    const text = (el.innerText || '').trim();
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
    if (text.length <= 16 && /\d/.test(text) && el.getBoundingClientRect().height > lh * 1.5) out.push({ check: 'split-figure', detail: text });
    const r = shown(el)!;
    if (r.right > vw + 1 || r.left < -1) out.push({ check: 'offscreen', detail: `${label(el)} spans ${Math.round(r.left)}..${Math.round(r.right)}` });
  }

  for (const el of Array.from(document.querySelectorAll('[role=button],[role=tab],[role=link],button,a'))) {
    if (!visible(el) || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    // Anatomy: a compact control (button, chip, tab) has one label line and at most one icon.
    // Cards and rows are pressable too; only compact controls are held to this.
    const compact = r.height <= 64 && el.querySelectorAll('[dir=auto]').length <= 1;
    if (compact) {
      const icons = el.querySelectorAll('svg').length;
      if (icons > 2) out.push({ check: 'anatomy', detail: `${label(el)}: ${icons} icons` });
      for (const t of Array.from(el.querySelectorAll('[dir=auto]'))) {
        const cs = getComputedStyle(t);
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
        if ((t.textContent ?? '').trim().length <= 24 && t.getBoundingClientRect().height > lh * 1.5) out.push({ check: 'anatomy', detail: `${label(el)}: label on two lines` });
      }
    }
    if ((r.width < 44 || r.height < 44) && r.width * r.height > 0) {
      out.push({ check: 'tap-target', detail: `${label(el) || el.getAttribute('role')} ${Math.round(r.width)}x${Math.round(r.height)}` });
    }
  }

  const sizes = new Set(texts.map((el) => getComputedStyle(el).fontSize));
  if (sizes.size > 6) out.push({ check: 'font-sizes', detail: [...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)).join(' ') });

  const rects = texts.flatMap((el) => {
    const r = shown(el);
    return r ? [{ el, r }] : [];
  });
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i]!;
      const b = rects[j]!;
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 4 && h > 4 && getComputedStyle(a.el).position !== 'absolute' && getComputedStyle(b.el).position !== 'absolute') out.push({ check: 'text-overlap', detail: `${label(a.el)} / ${label(b.el)}` });
    }
  }

  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const lum = ([r, g, b]: number[]) => {
    const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
  };
  const media = Array.from(document.querySelectorAll('img, image, [style*="background-image"]')).map((m) => m.getBoundingClientRect());
  const overMedia = (el: Element) => {
    const r = el.getBoundingClientRect();
    return media.some((m) => m.width > 40 && m.left < r.right && m.right > r.left && m.top < r.bottom && m.bottom > r.top);
  };
  const bgOf = (el: Element | null): number[] | 'media' | null => {
    if (el && overMedia(el)) return 'media';
    for (let n = el; n; n = n.parentElement) {
      const c = rgb(getComputedStyle(n).backgroundColor);
      if (c.length >= 3 && (c[3] === undefined || c[3] > 0.9)) return c;
    }
    return null;
  };
  for (const el of texts) {
    if (!shown(el)) continue;
    const bg = bgOf(el);
    if (!bg || bg === 'media') continue;
    const fg = rgb(getComputedStyle(el).color);
    const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
    const cs = getComputedStyle(el);
    const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) out.push({ check: 'contrast', detail: `${label(el)} ${ratio.toFixed(2)}:1` });
  }
  const seen = new Set<string>();
  return out.filter((f) => (seen.has(f.check + f.detail) ? false : (seen.add(f.check + f.detail), true)));
};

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
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  // tsx keeps function names with a __name helper; functions sent to the page need it too.
  await page.addInitScript('window.__name = (f) => f;');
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
        findings.push(...(await page.evaluate(audit)));
        if (!(await scrollBy(page, HEIGHT - 160))) break;
        await page.waitForTimeout(500);
      }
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
      report[id]!['nav-open'] = await page.evaluate(audit);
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
  const totals: Record<string, number> = {};
  for (const app of Object.values(report)) for (const list of Object.values(app)) for (const f of list) totals[f.check] = (totals[f.check] ?? 0) + 1;
  console.log('\ntotals', totals);
};

void main();
