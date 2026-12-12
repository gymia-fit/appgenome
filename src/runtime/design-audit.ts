/**
 * The rendered-layout design rules, in one place for both of their users:
 *  - the dev overlay (DesignCheck), which runs them on the live screen while you work;
 *  - `npm run shots`, which runs them on every screen of every example app in Playwright.
 *
 * `auditDom` is deliberately self-contained (no imports, nothing from module scope in
 * its body) so Playwright can send it to the page as it is: `page.evaluate(auditDom)`.
 */

export type DesignRuleId =
  | 'truncated'
  | 'split-figure'
  | 'offscreen'
  | 'anatomy'
  | 'tap-target'
  | 'font-sizes'
  | 'text-overlap'
  | 'contrast'
  | 'one-primary'
  | 'tiny-text'
  | 'edge-hug';

export type DesignFinding = {
  /** A key of DESIGN_RULES. */
  rule: string;
  /** What is wrong, naming the element: "'Start workout' is cut off". */
  message: string;
  /** How to fix it. From DESIGN_RULES when the rules table is passed (the dev overlay does). */
  fix: string;
  /** A CSS path to the element, to find it again (the overlay's Show). Absent for screen-wide findings. */
  selector?: string;
  /** Where the element was on screen (viewport pixels) when audited. */
  rect?: { x: number; y: number; w: number; h: number };
  /** The short machine-friendly detail the screen QA report prints (label, size, ratio…). */
  detail?: string;
};

export type DesignRule = { title: string; fix: string };

/** Rule id -> title and the fix. The popup and `npm run shots` both read it. */
export const DESIGN_RULES: Readonly<Record<DesignRuleId, DesignRule>> = {
  truncated: { title: 'Text cut off', fix: 'Shorten the text or let it wrap; a box fits its text, not the other way round.' },
  'split-figure': { title: 'Number split over two lines', fix: 'Keep a short figure on one line: give it room, or move the unit under it.' },
  offscreen: { title: 'Content wider than the screen', fix: 'Let the row wrap or shrink (flexShrink / minWidth: 0) so it stays inside the screen.' },
  anatomy: { title: 'Control with the wrong parts', fix: 'A button, chip or tab has one label line and at most one icon (two with a trailing chevron); shorten the label or drop an icon.' },
  'tap-target': { title: 'Tap target under 44 x 44', fix: 'Wrap the control in Tap (or give it minWidth / minHeight ui.hit) so the touch area is at least 44 x 44.' },
  'font-sizes': { title: 'More than 6 text sizes on one screen', fix: 'Use the type roles (Txt variants) instead of custom sizes; one screen needs no more than six.' },
  'text-overlap': { title: 'Text drawn over text', fix: 'Give the two pieces their own space (a row with gap, or stack them); nothing should sit on top of text.' },
  contrast: { title: 'Text below WCAG AA contrast', fix: 'Use a theme text colour on its own surface (text / textMuted on bg or surface, onAccent on accent).' },
  'one-primary': { title: 'More than one main button', fix: 'Keep one main action; make the others secondary or ghost.' },
  'tiny-text': { title: 'Text under 12 px, the smallest any type role gets', fix: 'Use a Txt variant (label, caption or micro is the smallest) instead of a custom font size.' },
  'edge-hug': { title: 'Text touching the screen edge', fix: 'Put the text inside a Page or give its container the gutter (theme.ui.space.gutter) as horizontal padding.' },
};

export type AuditOptions = {
  /** Rule id -> fix text; findings take their `fix` from here. Pass DESIGN_RULES. */
  rules?: Readonly<Record<string, DesignRule>>;
  /** The smallest text size allowed (px). Defaults to 12, the floor every theme's smallest type role keeps (rule min-text). */
  minText?: number;
  /** Rules not to run at all. */
  ignore?: readonly string[];
};

/**
 * Audits what is rendered under `root` against the layout rules and returns what
 * breaks them. Runs in a browser (or a DOM): it reads real layout, so in a DOM
 * without layout (happy-dom, jsdom) only the rules you stub rects for can fire.
 *
 * Silence a rule for a part of the screen with `data-design-ignore="rule-a rule-b"`
 * (or `*`) on an ancestor; `data-design-scope` marks a nested screen (a preview
 * phone) that counts its own main button. Nodes under `data-design-check` (the
 * overlay itself) are never audited.
 */
export function auditDom(root: ParentNode = document, options: AuditOptions = {}): DesignFinding[] {
  const out: DesignFinding[] = [];
  const rules = options.rules ?? {};
  const skip = new Set(options.ignore ?? []);
  const minText = options.minText ?? 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const ignored = (el: Element, rule: string): boolean => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      if (n.hasAttribute('data-design-check')) return true;
      const v = n.getAttribute('data-design-ignore');
      if (v !== null && v.split(/\s+/).some((r) => r === rule || r === '*')) return true;
    }
    return false;
  };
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
  /** A CSS path from the document's body, exact enough to find the element again. */
  const selectorOf = (el: Element): string => {
    const parts: string[] = [];
    for (let n: Element | null = el; n && n.parentElement && n !== document.body; n = n.parentElement) {
      const parent: Element = n.parentElement!;
      parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${Array.prototype.indexOf.call(parent.children, n) + 1})`);
    }
    return ['body', ...parts].join(' > ');
  };
  const rectOf = (r: DOMRect | null) => (r ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : undefined);
  const add = (rule: string, el: Element | null, message: string, detail: string) => {
    if (skip.has(rule)) return;
    if (el && ignored(el, rule)) return;
    const f: DesignFinding = { rule, message, fix: rules[rule]?.fix ?? '', detail };
    if (el) {
      f.selector = selectorOf(el);
      const r = rectOf(shown(el) ?? el.getBoundingClientRect());
      if (r) f.rect = r;
    }
    out.push(f);
  };
  const q = (text: string) => `'${text}'`;

  /** The app's own element at a point: the dev overlay's nodes do not count as covering anything. */
  const hitAt = (x: number, y: number): Element | null => {
    const all = typeof document.elementsFromPoint === 'function' ? document.elementsFromPoint(x, y) : null;
    if (all) return all.find((n) => !n.closest('[data-design-check]')) ?? null;
    return document.elementFromPoint(x, y);
  };
  /** Text under a sheet or menu is not what the member sees: hit-test its centre. */
  const onTop = (el: Element) => {
    const r = shown(el);
    if (!r) return false;
    const hit = hitAt(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (el.contains(hit) || hit.contains(el));
  };
  const texts = Array.from(root.querySelectorAll('div[dir], span, div')).filter(
    (el) => !el.closest('[data-design-check]') && visible(el) && Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim().length > 0) && onTop(el),
  ) as HTMLElement[];

  for (const el of texts) {
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 1 && (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.whiteSpace === 'nowrap')) {
      add('truncated', el, `${q(label(el))} is cut off`, label(el));
    } else if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2) {
      add('truncated', el, `${q(label(el))} is cut off at its last line`, `${label(el)} (line clamp)`);
    }
    const text = (el.innerText || '').trim();
    const fontSize = parseFloat(cs.fontSize);
    const lh = parseFloat(cs.lineHeight) || fontSize * 1.3;
    if (text.length <= 16 && /\d/.test(text) && el.getBoundingClientRect().height > lh * 1.5) add('split-figure', el, `${q(text)} breaks over two lines`, text);
    const r = shown(el)!;
    if (r.right > vw + 1 || r.left < -1) add('offscreen', el, `${q(label(el))} runs past the edge of the screen`, `${label(el)} spans ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (fontSize > 0 && fontSize < minText) add('tiny-text', el, `${q(label(el))} is ${fontSize}px, under the smallest type role (${minText}px)`, `${label(el)} ${fontSize}px`);
  }

  // Edge hug: the glyphs themselves (not their box) start or end at the screen edge.
  for (const el of texts) {
    let scrolled = false;
    for (let n = el.parentElement; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 1) scrolled = true;
    }
    if (scrolled) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const g = range.getBoundingClientRect?.();
    if (!g || g.width <= 0 || g.height <= 0) continue;
    if (g.left < -1 || g.right > vw + 1) {
      // Glyphs past the screen edge, cut there by a clipping ancestor (the check above sees only the clipped box).
      const r = shown(el);
      if (r && r.right <= vw + 1 && r.left >= -1 && (r.right >= vw - 1 || r.left <= 1))
        add('offscreen', el, `${q(label(el))} runs past the edge of the screen and is cut off`, `${label(el)} spans ${Math.round(g.left)}..${Math.round(g.right)}`);
      continue;
    }
    // Text that reaches the edge with no gutter.
    if (g.left < 2 || g.right > vw - 2) add('edge-hug', el, `${q(label(el))} touches the ${g.left < 2 ? 'left' : 'right'} edge of the screen`, label(el));
  }

  for (const el of Array.from(root.querySelectorAll('[role=button],[role=tab],[role=link],button,a'))) {
    if (el.closest('[data-design-check]') || !visible(el) || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    // Anatomy: a compact control (button, chip, tab) has one label line and at most one icon.
    // Cards and rows are pressable too; only compact controls are held to this.
    const compact = r.height <= 64 && el.querySelectorAll('[dir=auto]').length <= 1;
    if (compact) {
      const icons = el.querySelectorAll('svg').length;
      if (icons > 2) add('anatomy', el, `${q(label(el))} shows ${icons} icons`, `${label(el)}: ${icons} icons`);
      for (const t of Array.from(el.querySelectorAll('[dir=auto]'))) {
        const cs = getComputedStyle(t);
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
        if ((t.textContent ?? '').trim().length <= 24 && t.getBoundingClientRect().height > lh * 1.5) add('anatomy', el, `${q(label(el))} has its label on two lines`, `${label(el)}: label on two lines`);
      }
    }
    if ((r.width < 44 || r.height < 44) && r.width * r.height > 0) {
      const name = label(el) || el.getAttribute('role') || el.tagName.toLowerCase();
      add('tap-target', el, `${q(name)} is ${Math.round(r.width)} x ${Math.round(r.height)}, under 44 x 44`, `${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
  }

  const sized = texts.filter((el) => !ignored(el, 'font-sizes'));
  const sizes = new Set(sized.map((el) => getComputedStyle(el).fontSize));
  if (sizes.size > 6) {
    const list = [...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)).join(' ');
    add('font-sizes', null, `This screen uses ${sizes.size} text sizes (${list})`, list);
  }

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
      if (w > 4 && h > 4 && getComputedStyle(a.el).position !== 'absolute' && getComputedStyle(b.el).position !== 'absolute')
        add('text-overlap', b.el, `${q(label(a.el))} and ${q(label(b.el))} are drawn on top of each other`, `${label(a.el)} / ${label(b.el)}`);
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
    if (ratio < (large ? 3 : 4.5)) add('contrast', el, `${q(label(el))} has ${ratio.toFixed(2)}:1 contrast, under ${large ? 3 : 4.5}:1`, `${label(el)} ${ratio.toFixed(2)}:1`);
  }

  // One main action per screen: the page, or the topmost overlay, or a nested screen (data-design-scope).
  const scopes = new Map<Element | null, Element[]>();
  for (const el of Array.from(root.querySelectorAll('[data-kind="primary"]'))) {
    if (el.closest('[data-design-check]') || !visible(el)) continue;
    const r = shown(el);
    // On screen: inside the viewport, not under a sheet or a scrim.
    if (!r || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh || !onTop(el)) continue;
    const scope = el.closest('[aria-modal="true"],[role=dialog],[role=alertdialog],[data-design-scope]');
    scopes.set(scope, [...(scopes.get(scope) ?? []), el]);
  }
  for (const [scope, buttons] of scopes) {
    const counted = buttons.filter((b) => !ignored(b, 'one-primary'));
    if (counted.length < 2) continue;
    const names = counted.map((b) => label(b));
    const where = scope ? (scope.getAttribute('aria-label') ? `in ${q(scope.getAttribute('aria-label')!)}` : 'in this panel') : 'on this screen';
    add('one-primary', counted[1]!, `${counted.length} main buttons ${where}: ${names.map(q).join(', ')}`, names.join(' / '));
  }

  const seen = new Set<string>();
  return out.filter((f) => (seen.has(f.rule + f.detail) ? false : (seen.add(f.rule + f.detail), true)));
}
