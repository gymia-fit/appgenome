/**
 * The rendered-layout design rules, in one place for all of their users:
 *  - the dev overlay (DesignCheck), which runs them on the live screen while you work;
 *  - `npm run design-check`, which runs them in Playwright.
 *
 * `auditDom` is deliberately self-contained (no imports, nothing from module scope in
 * its body) so Playwright can send it to the page as it is. Its configuration comes in
 * as plain JSON (`{ resolved }`, from resolveRules), never as functions.
 */
import { RUNTIME_RULES } from '../rules/catalogue';
import type { ResolvedRules, Severity } from '../rules/types';

type DomRules = { [K in keyof typeof RUNTIME_RULES]: (typeof RUNTIME_RULES)[K] extends { where: readonly (infer W)[] } ? ('dom' extends W ? ((typeof RUNTIME_RULES)[K] extends { deep: true } ? never : K) : never) : never }[keyof typeof RUNTIME_RULES];

/** The rules auditDom checks on a rendered screen. */
export type DesignRuleId = DomRules;

export type DesignFinding = {
  /** A rule id (RULEBOOK). */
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
  /** The rule's level after configuration (present when `resolved` was passed). */
  severity?: Severity;
  /** Silenced by a scope (data-design-ignore / RuleScope): the reason. Reported, never counted. */
  suppressed?: string;
};

export type DesignRule = { title: string; fix: string };

/** Rule id -> title and fix, for every rule auditDom checks. Derived from the rulebook. */
export const DESIGN_RULES: Readonly<Record<DesignRuleId, DesignRule>> = Object.fromEntries(
  Object.entries(RUNTIME_RULES)
    .filter(([, m]) => (m.where as readonly string[]).includes('dom') && !('deep' in m))
    .map(([id, m]) => [id, { title: m.title, fix: m.fix }]),
) as Record<DesignRuleId, DesignRule>;

/** The rules auditDom implements (the rulebook test checks the two lists agree). */
export const DOM_RULE_IDS = Object.keys(DESIGN_RULES) as DesignRuleId[];

export type AuditOptions = {
  /** Rule id -> fix text; findings take their `fix` from here. Pass DESIGN_RULES. */
  rules?: Readonly<Record<string, DesignRule>>;
  /** The smallest text size allowed (px), when no `resolved` is given. Defaults to 12. */
  minText?: number;
  /** Rules not to run at all. */
  ignore?: readonly string[];
  /**
   * The resolved rule configuration (resolveRules). With it every rule in it runs at
   * its level and params, findings carry their severity, and scope suppressions are
   * checked (locked and protected rules) and reported. Without it: the eleven original
   * layout rules with their library params, as before.
   */
  resolved?: ResolvedRules;
};

/**
 * Audits what is rendered under `root` against the layout rules and returns what
 * breaks them. Runs in a browser (or a DOM): it reads real layout, so in a DOM
 * without layout (happy-dom, jsdom) only the rules you stub rects for can fire.
 *
 * Silence a rule for a part of the screen with `data-design-ignore="rule-a rule-b"`
 * (or `*`) on an ancestor, with `data-design-reason="…"` for accessibility rules;
 * `data-design-scope` marks a nested screen (a preview phone) that counts its own
 * main button and its own type budget (sizes, weights, faces). Nodes under `data-design-check` (the overlay itself) are never audited.
 */
export function auditDom(root: ParentNode = document, options: AuditOptions = {}): DesignFinding[] {
  const out: DesignFinding[] = [];
  const rules = options.rules ?? {};
  const skip = new Set(options.ignore ?? []);
  const resolved = options.resolved ?? null;
  // Without a configuration: the original rules, as they always ran.
  const LEGACY = ['truncated', 'split-figure', 'offscreen', 'anatomy', 'tap-target', 'font-sizes', 'text-overlap', 'contrast', 'one-primary', 'tiny-text', 'edge-hug'];
  const on = (rule: string): boolean => !skip.has(rule) && (resolved ? (resolved.rules[rule]?.level ?? 'off') !== 'off' : LEGACY.includes(rule));
  const P = <T,>(rule: string, name: string, fallback: T): T => (resolved?.rules[rule]?.params[name] as T | undefined) ?? fallback;
  const minText = resolved ? P('tiny-text', 'min', 12) : (options.minText ?? 12);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const outside = (el: Element): boolean => {
    if (el.closest('[data-design-check]')) return true;
    // A screen inside a promo's phone mock-up is a picture of the app: the app's own check covers it.
    if (el.closest('[data-ag-device]')) return true;
    for (const sel of resolved?.ignoreSelectors ?? []) if (el.closest(sel)) return true;
    return false;
  };
  /** A scope's silencing of a rule at an element: none, honoured (with its reason) or refused (with why). */
  const silencing = (el: Element, rule: string): { state: 'none' } | { state: 'ok'; reason: string } | { state: 'refused'; why: string; at: Element } => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      const v = n.getAttribute('data-design-ignore');
      if (v === null || !v.split(/\s+/).some((r) => r === rule || r === '*')) continue;
      const reason = n.getAttribute('data-design-reason') ?? '';
      const r = resolved?.rules[rule];
      if (r?.locked) return { state: 'refused', why: `'${rule}' is locked in the app rules`, at: n };
      if (r?.protected && !reason) return { state: 'refused', why: `'${rule}' is an accessibility rule: add data-design-reason`, at: n };
      return { state: 'ok', reason: reason || 'data-design-ignore' };
    }
    return { state: 'none' };
  };
  const silenced = (el: Element, rule: string) => silencing(el, rule).state === 'ok';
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
  const refused = new Set<string>();
  const add = (rule: string, el: Element | null, message: string, detail: string) => {
    if (!on(rule)) return;
    if (el && outside(el)) return;
    const f: DesignFinding = { rule, message, fix: rules[rule]?.fix ?? '', detail };
    const level = resolved?.rules[rule]?.level;
    if (level && level !== 'off') f.severity = level;
    if (el) {
      const s = silencing(el, rule);
      if (s.state === 'ok') {
        if (!resolved) return;
        f.suppressed = s.reason;
      } else if (s.state === 'refused') {
        const key = `${rule}|${selectorOf(s.at)}`;
        if (!refused.has(key)) {
          refused.add(key);
          out.push({ rule: 'refused-override', message: `data-design-ignore refused: ${s.why}`, fix: rules['refused-override']?.fix ?? '', detail: key, severity: 'warn', selector: selectorOf(s.at) });
        }
      }
      f.selector = selectorOf(el);
      const r = rectOf(shown(el) ?? el.getBoundingClientRect());
      if (r) f.rect = r;
    }
    out.push(f);
  };
  const q = (text: string) => `'${text}'`;
  const mono = (cs: CSSStyleDeclaration) => /mono|menlo|consolas|courier/i.test(cs.fontFamily);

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
  const ownText = (el: Element) =>
    Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent ?? '')
      .join('')
      .trim();
  const texts = Array.from(root.querySelectorAll('div[dir], span, div')).filter(
    (el) => !outside(el) && visible(el) && Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim().length > 0) && onTop(el),
  ) as HTMLElement[];

  // The width the text needs on one line, measured with its own font: scrollWidth under an
  // ellipsis can report the box, not the text (Chrome), and hide a cut by a pixel.
  const measure = document.createElement('canvas').getContext('2d');
  const needs = (el: HTMLElement, cs: CSSStyleDeclaration): number => {
    if (!measure) return el.scrollWidth;
    measure.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const spacing = parseFloat(cs.letterSpacing) || 0;
    const text = ownText(el);
    return measure.measureText(cs.textTransform === 'uppercase' ? text.toUpperCase() : text).width + spacing * text.length;
  };
  for (const el of texts) {
    const cs = getComputedStyle(el);
    // Held to one line: no wrapping, or an ellipsis with no multi-line clamp (a two-line clamp wraps first).
    const oneLine = cs.whiteSpace === 'nowrap' || (cs.textOverflow === 'ellipsis' && (!cs.webkitLineClamp || cs.webkitLineClamp === 'none' || cs.webkitLineClamp === '1'));
    const wide = Math.max(el.scrollWidth, oneLine && el.childElementCount === 0 ? needs(el, cs) : 0);
    // An inline run ("81.4 <span>kg</span>") has no width of its own (clientWidth 0): the block that
    // holds it decides whether it is cut, and that block is checked with its children counted.
    if (cs.display !== 'inline' && wide > el.clientWidth + 1 && (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.whiteSpace === 'nowrap')) {
      add('truncated', el, `${q(label(el))} is cut off`, label(el));
    } else if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + Math.max(2, (parseFloat(cs.lineHeight) || 0) / 2)) {
      // A hidden line adds a whole line height. A tall face (DM Serif, Anton) only pokes its
      // font box a few px past a tight line height, and no glyph is cut: that is not a clamp.
      add('truncated', el, `${q(label(el))} is cut off at its last line`, `${label(el)} (line clamp)`);
    }
    const text = (el.innerText || '').trim();
    const fontSize = parseFloat(cs.fontSize);
    const lh = parseFloat(cs.lineHeight) || fontSize * 1.3;
    if (text.length <= P('split-figure', 'maxLen', 16) && /\d/.test(text) && el.getBoundingClientRect().height > lh * 1.5) add('split-figure', el, `${q(text)} breaks over two lines`, text);
    const r = shown(el)!;
    if (r.right > vw + 1 || r.left < -1) add('offscreen', el, `${q(label(el))} runs past the edge of the screen`, `${label(el)} spans ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (fontSize > 0 && fontSize < minText) add('tiny-text', el, `${q(label(el))} is ${fontSize}px, under the smallest type role (${minText}px)`, `${label(el)} ${fontSize}px`);
    if (on('max-text-size') && fontSize > P('max-text-size', 'max', 48)) add('max-text-size', el, `${q(label(el))} is ${fontSize}px, over ${P('max-text-size', 'max', 48)}px`, `${label(el)} ${fontSize}px`);
    const own = ownText(el);
    if (on('caps-length') && cs.textTransform === 'uppercase' && own.length > P('caps-length', 'maxChars', 24) && own.toLowerCase() !== own.toUpperCase())
      add('caps-length', el, `${q(label(el))} is ${own.length} characters in capitals`, label(el));
    if (!mono(cs)) {
      if (on('raw-value')) {
        const words = P<readonly string[]>('raw-value', 'words', []);
        const hit = words.find((w) => own === w || ((w === 'NaN' || w.includes(' ') || w.startsWith('[')) && new RegExp(`(^|[^A-Za-z])${w.replace(/[[\]]/g, '\\$&')}([^A-Za-z]|$)`).test(own)));
        if (hit) add('raw-value', el, `${q(label(el))} shows ${q(hit)}`, `${label(el)}: ${hit}`);
      }
      if (on('placeholder-copy')) {
        const words = P<readonly string[]>('placeholder-copy', 'words', []);
        const hit = words.find((w) => (w === w.toUpperCase() ? new RegExp(`\\b${w}\\b`).test(own) : own.toLowerCase().includes(w.toLowerCase())));
        if (hit) add('placeholder-copy', el, `${q(label(el))} contains ${q(hit)}`, `${label(el)}: ${hit}`);
      }
      // Line length: the widest line, in characters, measured from the text's own line boxes.
      if (on('line-length') && own.length > P('line-length', 'maxChars', 75)) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = Array.from(range.getClientRects?.() ?? []).filter((b) => b.width > 0);
        const total = lines.reduce((s, b) => s + b.width, 0);
        const rows = new Set(lines.map((b) => Math.round(b.top)));
        if (rows.size >= 2 && total > 0) {
          const widest = Math.max(...lines.map((b) => b.width));
          const perLine = Math.round((widest * text.length) / total);
          if (perLine > P('line-length', 'maxChars', 75)) add('line-length', el, `${q(label(el))} runs about ${perLine} characters a line`, `${label(el)} ${perLine} chars`);
        }
      }
    }
  }

  // Edge hug: the glyphs themselves (not their box) start or end at the screen edge.
  const hug = P('edge-hug', 'min', 2);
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
    if (g.left < hug || g.right > vw - hug) add('edge-hug', el, `${q(label(el))} touches the ${g.left < hug ? 'left' : 'right'} edge of the screen`, label(el));
  }

  // Wider than its container: text or a control running past the card, panel or clipping box
  // it sits in. offscreen sees only the screen; this sees the box. A part placed on purpose
  // (absolute or fixed) and anything in a sideways scroller are left alone.
  if (on('overflows-container')) {
    const slack = P('overflows-container', 'tolerance', 1);
    const boxed = (cs: CSSStyleDeclaration) =>
      cs.overflowX === 'hidden' || cs.overflowX === 'clip' || parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderRightWidth) > 0 || (cs.backgroundColor !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(cs.backgroundColor));
    const parts = [...texts, ...(Array.from(root.querySelectorAll('[role=button],[role=switch],[role=checkbox],[role=radio],[role=adjustable],[role=slider],button,input')) as HTMLElement[])];
    const seen = new Set<Element>();
    for (const el of parts) {
      if (seen.has(el) || outside(el) || !visible(el)) continue;
      seen.add(el);
      const r = el.getBoundingClientRect();
      let box: Element | null = null;
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.position === 'absolute' || cs.position === 'fixed') break;
        if (n !== el && (cs.overflowX === 'auto' || cs.overflowX === 'scroll')) break;
        if (n !== el && boxed(cs)) {
          box = n;
          break;
        }
      }
      if (!box) continue;
      const b = box.getBoundingClientRect();
      const past = Math.max(r.right - b.right, b.left - r.left);
      if (past > slack) add('overflows-container', el, `${q(label(el) || el.getAttribute('role') || 'An element')} runs ${Math.round(past)}px past its container`, `${label(el) || el.tagName.toLowerCase()} ${Math.round(r.left)}..${Math.round(r.right)} in ${Math.round(b.left)}..${Math.round(b.right)}`);
    }
  }

  // Hidden connector: a long line (an SVG path: a graph edge, a timeline, a chart link)
  // with stretches drawn under an opaque block. Sampled along its length; whatever is on
  // top at a sample point, if it is not the drawing or behind it, hides the line there.
  /** A bar that stays put while the page scrolls (position sticky or fixed): content passes under it by design. */
  const floating = (el: Element): boolean => {
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'sticky' || pos === 'fixed') return true;
    }
    return false;
  };

  if (on('connector-hidden')) {
    const minLength = P('connector-hidden', 'minLength', 48);
    const maxHidden = P('connector-hidden', 'maxHidden', 8);
    const STEP = 4;
    const MAX_SAMPLES = 160;
    const opaque = (n: Element) => {
      const bg = getComputedStyle(n).backgroundColor;
      return bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg);
    };
    for (const path of Array.from(root.querySelectorAll('svg path')) as SVGPathElement[]) {
      const svg = path.ownerSVGElement;
      if (!svg || outside(path) || !visible(svg)) continue;
      const cs = getComputedStyle(path);
      if (cs.stroke === 'none' || cs.fill !== 'none' || Number(cs.strokeOpacity) < 0.05) continue;
      const length = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 0;
      // getScreenCTM misses CSS transforms on the page around the drawing (a ZoomView's scale):
      // map the path to its svg, then the svg to the screen by its drawn box.
      const local = path.getCTM?.();
      const svgBox = svg.getBoundingClientRect();
      const k = svgBox.width / (svg.width?.baseVal?.value || svgBox.width || 1);
      const ctm = local ? { local, k, left: svgBox.left, top: svgBox.top } : null;
      if (length <= 0) continue;
      // Only the part of the drawing on screen: a scroller or clipping box hides the rest anyway.
      const box = shown(svg);
      // Judged on screen: an icon path is long in its own units but small where it is drawn.
      const extent = path.getBoundingClientRect();
      if (Math.max(extent.width, extent.height) < minLength || !ctm || !box) continue;
      const step = Math.max(STEP, length / MAX_SAMPLES);
      let hidden = 0;
      let cover: Element | null = null;
      for (let d = 0; d <= length; d += step) {
        // A line ends on the blocks it joins: its first and last sample touch them by design,
        // and under a zoom the shared edge rounds to either side.
        if (d < step || d > length - step) continue;
        const q0 = path.getPointAtLength(d).matrixTransform(ctm.local);
        const p = { x: ctm.left + q0.x * ctm.k, y: ctm.top + q0.y * ctm.k };
        // A pixel inside the clip: on its edge, elementFromPoint rounds onto whatever is next to the scroller.
        if (p.x < box.left + 1 || p.y < box.top + 1 || p.x >= box.right - 1 || p.y >= box.bottom - 1 || p.x >= vw || p.y >= vh) continue;
        const top = document.elementFromPoint(p.x, p.y);
        if (!top || svg.contains(top) || top.contains(svg) || outside(top) || floating(top)) continue;
        // Something drawn over the line: hidden if it, or a box it sits in above the drawing, is opaque.
        let hides = false;
        for (let n: Element | null = top; n && !n.contains(svg); n = n.parentElement) if (opaque(n)) hides = true;
        if (hides) {
          hidden += step;
          cover = cover ?? top;
        }
      }
      if (hidden > maxHidden && cover) add('connector-hidden', path, `A line runs ${Math.round(hidden)}px under ${q(label(cover) || 'a block')}`, `line ${Math.round(length)}px, ${Math.round(hidden)}px hidden under ${label(cover) || cover.tagName.toLowerCase()}`);
    }
  }

  const INTERACTIVE = '[role=button],[role=tab],[role=link],[role=checkbox],[role=switch],[role=radio],[role=menuitem],button,a[href]';
  const hit = P('tap-target', 'min', 44);
  const maxIcons = P('anatomy', 'maxIcons', 2);
  for (const el of Array.from(root.querySelectorAll('[role=button],[role=tab],[role=link],button,a'))) {
    if (outside(el) || !visible(el) || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    // Anatomy: a compact control (button, chip, tab) has one label line and at most one icon.
    // Cards and rows are pressable too; only compact controls are held to this.
    const compact = r.height <= 64 && el.querySelectorAll('[dir=auto]').length <= 1;
    if (compact) {
      const icons = el.querySelectorAll('svg').length;
      if (icons > maxIcons) add('anatomy', el, `${q(label(el))} shows ${icons} icons`, `${label(el)}: ${icons} icons`);
      for (const t of Array.from(el.querySelectorAll('[dir=auto]'))) {
        const cs = getComputedStyle(t);
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
        if ((t.textContent ?? '').trim().length <= 24 && t.getBoundingClientRect().height > lh * 1.5) add('anatomy', el, `${q(label(el))} has its label on two lines`, `${label(el)}: label on two lines`);
      }
    }
    // Inside a ZoomView a control is drawn smaller at fit and people zoom in to tap it:
    // hold it to the size it has at 1:1 (layout size, before the zoom transform).
    const zoomed = el.closest('[data-ag-zoom]') ? { width: (el as HTMLElement).offsetWidth || r.width, height: (el as HTMLElement).offsetHeight || r.height } : r;
    // Half a pixel of slack: a box moving on a fractional transform measures 43.999 for 44.
    if ((zoomed.width < hit - 0.5 || zoomed.height < hit - 0.5) && r.width * r.height > 0) {
      const name = label(el) || el.getAttribute('role') || el.tagName.toLowerCase();
      add('tap-target', el, `${q(name)} is ${Math.round(zoomed.width)} x ${Math.round(zoomed.height)}, under ${hit} x ${hit}`, `${name} ${Math.round(zoomed.width)}x${Math.round(zoomed.height)}`);
    }
  }

  // Controls: a name, no control inside a control, no positive tab order, nothing focusable hidden.
  for (const el of Array.from(root.querySelectorAll(INTERACTIVE))) {
    if (outside(el) || !visible(el)) continue;
    const name =
      el.getAttribute('aria-label') ||
      (el.getAttribute('aria-labelledby') ?? '')
        .split(/\s+/)
        .map((id) => (id ? document.getElementById(id)?.textContent ?? '' : ''))
        .join(' ')
        .trim() ||
      ((el as HTMLElement).innerText ?? el.textContent ?? '').trim() ||
      el.getAttribute('title') ||
      Array.from(el.querySelectorAll('img[alt]')).map((i) => i.getAttribute('alt')).join(' ').trim();
    if (!name) add('a11y-name', el, `A ${el.getAttribute('role') ?? el.tagName.toLowerCase()} has no name a screen reader can say`, `${el.getAttribute('role') ?? el.tagName.toLowerCase()} without a name`);
    const outer = el.parentElement?.closest(INTERACTIVE);
    if (outer && !outside(outer)) add('nested-pressable', el, `${q(label(el) || 'A control')} sits inside ${q(label(outer) || 'another control')}`, `${label(el)} in ${label(outer)}`);
  }
  for (const el of Array.from(root.querySelectorAll('[tabindex]'))) {
    if (outside(el)) continue;
    const t = Number(el.getAttribute('tabindex'));
    if (t > 0) add('tabindex-positive', el, `${q(label(el) || el.tagName.toLowerCase())} has tabIndex ${t}`, `${label(el)} tabindex ${t}`);
    if (t >= 0 && el.closest('[aria-hidden="true"]') && visible(el)) add('hidden-focusable', el, `${q(label(el) || el.tagName.toLowerCase())} can take focus but is hidden from screen readers`, label(el));
  }

  // Inputs: a name, and text big enough that iOS does not zoom into it.
  for (const el of Array.from(root.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select'))) {
    if (outside(el) || !visible(el)) continue;
    const id = el.getAttribute('id');
    const named =
      el.getAttribute('aria-label') ||
      el.getAttribute('aria-labelledby') ||
      el.getAttribute('title') ||
      el.closest('label') ||
      (id && document.querySelector(`label[for="${id}"]`));
    if (!named) add('field-label', el, `An input${el.getAttribute('placeholder') ? ` (placeholder ${q(el.getAttribute('placeholder')!)})` : ''} has no label`, el.getAttribute('placeholder') ?? 'input');
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size > 0 && size < P('input-font-16', 'min', 16)) add('input-font-16', el, `An input's text is ${size}px; iOS zooms the page into it`, `${el.getAttribute('aria-label') ?? 'input'} ${size}px`);
  }

  // Images: described or decorative, loaded, not stretched. react-native-web draws an
  // Image as a background on a div, with a hidden <img> beside it for its natural size.
  const tolerance = P('image-stretch', 'tolerance', 0.02);
  for (const img of Array.from(root.querySelectorAll('img')) as HTMLImageElement[]) {
    const holder = img.parentElement;
    if (!holder || outside(img)) continue;
    const box = holder.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1 || !visible(holder)) continue;
    const hidden = !!holder.closest('[aria-hidden="true"]') || /^(presentation|none)$/.test(holder.getAttribute('role') ?? '');
    const described = !!(holder.getAttribute('aria-label') || img.getAttribute('alt'));
    if (!hidden && !described) add('image-alt', holder, `An image (${(img.getAttribute('src') ?? '').split('/').pop()?.slice(0, 40)}) has no description and is not marked decorative`, img.getAttribute('src')?.slice(-40) ?? 'image');
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) add('image-broken', holder, `An image did not load (${(img.getAttribute('src') ?? '').slice(-40)})`, img.getAttribute('src')?.slice(-40) ?? 'image');
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const bg = Array.from(holder.children).find((c) => c !== img && getComputedStyle(c).backgroundImage !== 'none');
      const fill = bg ? getComputedStyle(bg).backgroundSize === '100% 100%' : getComputedStyle(img).objectFit === 'fill' && Number(getComputedStyle(img).opacity) > 0.05;
      const ratio = box.width / box.height / (img.naturalWidth / img.naturalHeight);
      if (fill && Math.abs(ratio - 1) > tolerance) add('image-stretch', holder, `An image is stretched ${Math.round(Math.abs(ratio - 1) * 100)}% out of shape`, `${img.getAttribute('src')?.slice(-40)} x${ratio.toFixed(2)}`);
    }
  }

  // A scroller inside another that scrolls the same way (a nested screen or a sheet is its own).
  if (on('nested-scroll')) {
    const scrolls = (n: Element) => {
      const cs = getComputedStyle(n);
      return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && n.scrollHeight > n.clientHeight + 1;
    };
    for (const el of Array.from(root.querySelectorAll('div'))) {
      if (outside(el) || !scrolls(el) || !visible(el)) continue;
      // A side column that stays in view (sticky or fixed: a docs index) is not inside the
      // content's scroll: the page never moves under it, so the two do not fight.
      const pos = getComputedStyle(el).position;
      if (pos === 'sticky' || pos === 'fixed') continue;
      for (let n = el.parentElement; n; n = n.parentElement) {
        if (n.matches('[data-design-scope],[aria-modal="true"],[role=dialog]')) break;
        if (scrolls(n)) {
          add('nested-scroll', el, `${q(label(el).slice(0, 30) || 'A list')} scrolls inside another vertical scroller`, label(el).slice(0, 30));
          break;
        }
      }
    }
  }

  // Tab bars: three to five tabs.
  for (const bar of Array.from(root.querySelectorAll('[data-kind="tab-bar"]'))) {
    if (outside(bar) || !visible(bar)) continue;
    const n = bar.querySelectorAll('[role=tab]').length;
    const lo = P('tab-count', 'min', 3);
    const hi = P('tab-count', 'max', 5);
    if (n < lo || n > hi) add('tab-count', bar, `The tab bar has ${n} tabs; it holds ${lo} to ${hi}`, `${n} tabs`);
  }

  // Type budgets hold per screen: a nested screen (data-design-scope, a preview phone drawn for
  // another platform) has its own sizes, weights and faces, as it would on its own device.
  const byScreen = new Map<Element | null, Element[]>();
  for (const el of texts) {
    const screen = el.closest('[data-design-scope]');
    byScreen.set(screen, [...(byScreen.get(screen) ?? []), el]);
  }
  const where = (screen: Element | null) => (screen ? ` in the ${screen.getAttribute('data-design-scope') ?? 'nested'} screen` : '');
  for (const [screen, own] of byScreen) {
    const counted = own.filter((el) => !silenced(el, 'font-sizes'));
    const sizes = new Set(counted.map((el) => getComputedStyle(el).fontSize));
    if (sizes.size > P('font-sizes', 'max', 6)) {
      const list = [...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)).join(' ');
      add('font-sizes', screen, `This screen${where(screen)} uses ${sizes.size} text sizes (${list})`, list);
    }
    if (on('font-weights')) {
      const weights = new Set(own.filter((el) => !silenced(el, 'font-weights') && !mono(getComputedStyle(el))).map((el) => getComputedStyle(el).fontWeight));
      if (weights.size > P('font-weights', 'max', 4)) {
        const list = [...weights].sort().join(' ');
        add('font-weights', screen, `This screen${where(screen)} uses ${weights.size} font weights (${list})`, list);
      }
    }
    if (on('font-families')) {
      // Expo loads each weight as its own family (Inter_700Bold): count faces, not files.
      const face = (f: string) => (f.split(',')[0] ?? '').replace(/["']/g, '').replace(/_\d+.*$/, '').trim().toLowerCase();
      const faces = new Set(own.filter((el) => !silenced(el, 'font-families') && !mono(getComputedStyle(el))).map((el) => face(getComputedStyle(el).fontFamily)));
      if (faces.size > P('font-families', 'max', 2)) {
        const list = [...faces].sort().join(', ');
        add('font-families', screen, `This screen${where(screen)} uses ${faces.size} typefaces (${list})`, list);
      }
    }
  }

  const rects = texts.flatMap((el) => {
    const r = shown(el);
    return r ? [{ el, r }] : [];
  });
  const overlap = P('text-overlap', 'minOverlap', 4);
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i]!;
      const b = rects[j]!;
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      // A hover card is drawn over what is under it on purpose, and goes when the pointer leaves.
      if (a.el.closest('[role=tooltip]') || b.el.closest('[role=tooltip]')) continue;
      // A sticky header over scrolling content: the content passes under it on purpose.
      if (floating(a.el) !== floating(b.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > overlap && h > overlap && getComputedStyle(a.el).position !== 'absolute' && getComputedStyle(b.el).position !== 'absolute')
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
  const normal = P('contrast', 'normal', 4.5);
  const largeMin = P('contrast', 'large', 3);
  for (const el of on('contrast') ? texts : []) {
    if (!shown(el)) continue;
    const bg = bgOf(el);
    if (!bg || bg === 'media') continue;
    const fg = rgb(getComputedStyle(el).color);
    const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
    const cs = getComputedStyle(el);
    const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
    const min = large ? largeMin : normal;
    if (ratio < min) add('contrast', el, `${q(label(el))} has ${ratio.toFixed(2)}:1 contrast, under ${min}:1`, `${label(el)} ${ratio.toFixed(2)}:1`);
  }

  // Colour concepts. The theme's roles arrive as plain JSON (resolveRules reads them from the theme);
  // without them these two rules have nothing to compare with and stay quiet.
  const oklch = ([r, g, b]: number[]) => {
    const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const [R, G, B] = [f(r!), f(g!), f(b!)];
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s2 = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s2;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s2;
    const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s2;
    return { l: L, c: Math.hypot(A, Bb), h: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
  };
  const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const GREY_C = 0.03;
  /** The hues a set of roles owns: brand, accent and the three status colours. */
  const huesOf = (roles: Readonly<Record<string, string>> | undefined): number[] =>
    Object.values(roles ?? {})
      .filter((h) => /^#[0-9a-f]{6}$/i.test(h))
      .map((h) => oklch(hexRgb(h)))
      .filter((c) => c.c >= GREY_C)
      .map((c) => c.h);
  // Each provider leaves a hidden mark with its roles (data-ag-colours) beside its app: an element belongs to
  // the mark of the nearest ancestor that holds one. The shallowest mark is the page's.
  const marks = Array.from(document.querySelectorAll('[data-ag-colours]'));
  const depth = (n: Element) => {
    let d = 0;
    for (let p = n.parentElement; p; p = p.parentElement) d++;
    return d;
  };
  const pageMark = marks.sort((a, b) => depth(a) - depth(b))[0] ?? null;
  const markOf = new Map<Element, Element | null>();
  const nearestMark = (el: Element): Element | null => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      if (!markOf.has(n)) markOf.set(n, Array.from(n.children).find((c) => c.hasAttribute('data-ag-colours')) ?? null);
      const m = markOf.get(n);
      if (m) return m;
    }
    return null;
  };
  const parseMark = (m: Element | null): Record<string, string> | undefined => {
    try {
      return m ? (JSON.parse(m.getAttribute('data-ag-colours') ?? '') as Record<string, string>) : undefined;
    } catch {
      return undefined;
    }
  };
  const pageHues = huesOf(resolved?.colours ?? parseMark(pageMark));
  const huesByMark = new Map<Element, number[]>();
  const huesAt = (el: Element): number[] => {
    const m = nearestMark(el);
    if (!m) return pageHues;
    if (!huesByMark.has(m)) huesByMark.set(m, huesOf(parseMark(m)));
    return huesByMark.get(m)!;
  };
  /** Whether any palette reached the audit (the resolved rules or a provider's mark). */
  const havePalette = pageHues.length > 0 || pageMark !== null;
  const hueGap = (x: number, y: number) => {
    const d = Math.abs(x - y) % 360;
    return d > 180 ? 360 - d : d;
  };
  const onPalette = (c: { c: number; h: number }, el: Element) => c.c < GREY_C || huesAt(el).some((h) => hueGap(h, c.h) <= P('off-palette', 'hue', 20));
  const drawing = (el: Element) => !!el.closest('svg,img,canvas,video,picture,[data-ag-series],[data-ag-logo],[style*="background-image"]');

  // off-palette: every colour painted on screen is a tone of the brand's palettes (consistency).
  if (on('off-palette') && havePalette) {
    const seen = new Set<string>();
    for (const el of Array.from(root.querySelectorAll('*'))) {
      if (outside(el) || drawing(el) || silenced(el, 'off-palette') || !visible(el) || !shown(el)) continue;
      const cs = getComputedStyle(el);
      const paints: [string, string][] = [['background', cs.backgroundColor]];
      if ((el.textContent ?? '').trim() !== '' && Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '')) paints.push(['text', cs.color]);
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        if (parseFloat(cs.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0) paints.push(['border', cs.getPropertyValue(`border-${side.toLowerCase()}-color`)]);
      }
      for (const [what, value] of paints) {
        const c = rgb(value);
        if (c.length < 3 || (c[3] !== undefined && c[3] < 0.9)) continue;
        const col = oklch(c);
        if (huesAt(el).length === 0 || onPalette(col, el)) continue;
        const key = `${what}:${value}`;
        if (seen.has(key)) continue;
        seen.add(key);
        add('off-palette', el, `${q(label(el) || el.tagName.toLowerCase())} paints its ${what} ${value}, a hue none of the brand's palettes has`, `${what} ${value}`);
      }
    }
  }

  // colour-share (60-30-10): sample the screen; strong colour stays near a tenth, neutrals carry most of it.
  if (on('colour-share') && pageHues.length > 0 && root === document && typeof document.elementFromPoint === 'function') {
    const COLS = 16, ROWS = 28;
    let counted = 0, strong = 0, neutral = 0;
    for (let i = 0; i < COLS; i++)
      for (let j = 0; j < ROWS; j++) {
        const x = ((i + 0.5) / COLS) * vw, y = ((j + 0.5) / ROWS) * vh;
        const hit = document.elementFromPoint(x, y);
        if (!hit || outside(hit) || drawing(hit) || hit.closest('[data-ag-promo]') || silenced(hit, 'colour-share')) continue;
        const bg = bgOf(hit);
        if (bg === 'media') continue;
        counted++;
        const col = oklch(bg ?? [255, 255, 255]);
        // A fill in a palette hue at full strength (soft containers stay under 0.085 chroma).
        if (col.c > 0.085 && col.l > 0.2 && col.l < 0.9) strong++;
        else if (col.c < GREY_C * 2) neutral++;
      }
    if (counted > 40) {
      const strongShare = strong / counted, neutralShare = neutral / counted;
      const maxStrong = P('colour-share', 'accent', 0.15), minNeutral = P('colour-share', 'dominant', 0.5);
      const body = document.body;
      if (strongShare > maxStrong)
        add('colour-share', body, `${Math.round(strongShare * 100)}% of the screen is filled with strong brand colour; 60-30-10 keeps it near ${Math.round(maxStrong * 100)}%`, `${Math.round(strongShare * 100)}% strong colour`);
      else if (neutralShare < minNeutral)
        add('colour-share', body, `Neutrals cover ${Math.round(neutralShare * 100)}% of the screen; 60-30-10 gives them about 60%`, `${Math.round(neutralShare * 100)}% neutral`);
    }
  }

  // Promo images (store screenshots, social posts): everything that speaks sits inside the platform's
  // safe zone, and the headline is big and short enough to read while scrolling. The app screen in a
  // phone mock-up (data-ag-device) is a picture and is left to the app's own rules.
  const frames = on('promo-safe-zone') || on('promo-headline') ? Array.from(root.querySelectorAll('[data-ag-promo]')) : [];
  for (const frame of frames) {
    if (outside(frame) || !visible(frame)) continue;
    const fr = frame.getBoundingClientRect();
    const exportW = Number(frame.getAttribute('data-ag-promo-width')) || fr.width;
    const k = fr.width / exportW;
    const [t, r, b, l] = (frame.getAttribute('data-ag-promo-safe') ?? '0 0 0 0').split(' ').map(Number);
    const safe = { left: fr.left + l! * k, top: fr.top + t! * k, right: fr.right - r! * k, bottom: fr.bottom - b! * k };
    const name = frame.getAttribute('data-ag-promo') ?? 'promo';
    const speaking = Array.from(frame.querySelectorAll('*')).filter(
      (el) =>
        !el.closest('[data-ag-device]') &&
        visible(el) &&
        ((el.childElementCount === 0 && (el.textContent ?? '').trim() !== '') || el.matches('[role=button],button,a[href],img,svg,[data-ag-logo]')) &&
        !(el.parentElement?.closest('[role=button],button,a[href],svg') && !el.matches('[role=button],button,a[href]')),
    );
    if (on('promo-safe-zone'))
      for (const el of speaking) {
        if (silenced(el, 'promo-safe-zone')) continue;
        const e = el.getBoundingClientRect();
        if (e.left < safe.left - 1 || e.top < safe.top - 1 || e.right > safe.right + 1 || e.bottom > safe.bottom + 1)
          add('promo-safe-zone', el, `${q(label(el) || el.tagName.toLowerCase())} in the ${name} image sits where the platform's own buttons or captions cover it`, `${name}: ${label(el)}`);
      }
    if (on('promo-headline')) {
      const words = Array.from(frame.querySelectorAll('*')).filter((el) => !el.closest('[data-ag-device]') && el.childElementCount === 0 && (el.textContent ?? '').trim() !== '' && visible(el));
      const head = words.sort((x, y) => parseFloat(getComputedStyle(y).fontSize) - parseFloat(getComputedStyle(x).fontSize))[0];
      if (head && !silenced(head, 'promo-headline')) {
        // Shown size in the exported image, as a share of its width (getBoundingClientRect includes the frame's scale).
        const lineShare = (parseFloat(getComputedStyle(head).fontSize) * (head.getBoundingClientRect().height / Math.max(1, (head as HTMLElement).offsetHeight || head.getBoundingClientRect().height))) / fr.width;
        const minShare = P('promo-headline', 'size', 0.06);
        const maxWords = Number(frame.getAttribute('data-ag-promo-words')) || P('promo-headline', 'words', 8);
        const count = (head.textContent ?? '').trim().split(/\s+/).length;
        if (lineShare < minShare) add('promo-headline', head, `The ${name} headline ${q(label(head))} is ${Math.round(lineShare * 1000) / 10}% of the image width; under ${Math.round(minShare * 100)}% it is lost in a store or feed thumbnail`, `${name}: small headline`);
        else if (count > maxWords) add('promo-headline', head, `The ${name} headline has ${count} words; ${maxWords} at most read at a glance`, `${name}: ${count} words`);
      }
    }
  }

  // Emphasis budget per screen (the page, the topmost overlay, or a nested screen, data-design-scope):
  // at most one high action (one-primary) and two medium ones (medium-budget). Distinct actions count,
  // not buttons: the same data-action shown twice (a call to action repeated per section) is one.
  // A button marked only with the older data-kind counts by its kind: primary = high, secondary = medium.
  const budgets = [
    { rule: 'one-primary', select: '[data-emphasis="high"],[data-kind="primary"]:not([data-emphasis])', max: P('one-primary', 'max', 1), noun: 'main buttons' },
    { rule: 'medium-budget', select: '[data-emphasis="medium"],[data-kind="secondary"]:not([data-emphasis])', max: P('medium-budget', 'max', 2), noun: 'medium-emphasis buttons' },
  ] as const;
  for (const budget of budgets) {
    if (!on(budget.rule)) continue;
    const scopes = new Map<Element | null, Map<string, Element>>();
    for (const el of Array.from(root.querySelectorAll(budget.select))) {
      if (outside(el) || !visible(el) || silenced(el, budget.rule)) continue;
      const r = shown(el);
      // On screen: inside the viewport, not under a sheet or a scrim.
      if (!r || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh || !onTop(el)) continue;
      const scope = el.closest('[aria-modal="true"],[role=dialog],[role=alertdialog],[data-design-scope]');
      const actions = scopes.get(scope) ?? new Map<string, Element>();
      scopes.set(scope, actions);
      const id = el.getAttribute('data-action') || label(el);
      if (!actions.has(id)) actions.set(id, el);
    }
    for (const [scope, actions] of scopes) {
      const kept = [...actions.values()];
      if (kept.length <= budget.max) continue;
      const names = kept.map((b) => label(b));
      const where = scope ? (scope.getAttribute('aria-label') ? `in ${q(scope.getAttribute('aria-label')!)}` : 'in this panel') : 'on this screen';
      const message = `${kept.length} ${budget.noun} ${where}: ${names.map(q).join(', ')}`;
      // Written out per rule: the rulebook test reads the rules this audit reports from add('…') calls.
      if (budget.rule === 'one-primary') add('one-primary', kept[budget.max]!, message, names.join(' / '));
      else add('medium-budget', kept[budget.max]!, message, names.join(' / '));
    }
  }

  // Two main buttons in one row: a group needs one clear choice (Carbon, Atlassian, GOV.UK).
  if (on('adjacent-primary')) {
    const near = P('adjacent-primary', 'gap', 96);
    const mains = Array.from(root.querySelectorAll('[data-emphasis="high"][data-tone="brand"],[data-kind="primary"]:not([data-emphasis])')).filter((el) => !outside(el) && visible(el) && !silenced(el, 'adjacent-primary'));
    const rects = mains.map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width * r.height > 0);
    for (let i = 0; i < rects.length; i++)
      for (let j = i + 1; j < rects.length; j++) {
        // Only within one screen: previews of other brands side by side are separate apps.
        const SCOPE = '[aria-modal="true"],[role=dialog],[role=alertdialog],[data-design-scope]';
        if (rects[i]!.el.closest(SCOPE) !== rects[j]!.el.closest(SCOPE)) continue;
        const a = rects[i]!.r;
        const b = rects[j]!.r;
        const rowOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        const gapX = Math.max(a.left, b.left) - Math.min(a.right, b.right);
        const colOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const gapY = Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);
        // Beside each other in a row, or stacked straight on top of each other in a button column.
        if ((rowOverlap > Math.min(a.height, b.height) / 2 && gapX < near) || (colOverlap > Math.min(a.width, b.width) / 2 && gapY >= 0 && gapY < near / 3))
          add('adjacent-primary', rects[j]!.el, `${q(label(rects[i]!.el))} and ${q(label(rects[j]!.el))} are both main buttons, side by side`, `${label(rects[i]!.el)} / ${label(rects[j]!.el)}`);
      }
  }

  // Two banners or hero blocks straight on top of each other.
  if (on('stacked-banners')) {
    const near = P('stacked-banners', 'gap', 48);
    const blocks = Array.from(root.querySelectorAll('[data-ag-block]'))
      // An empty marker (PhotoHero's overlay) stands for the block it covers.
      .map((el) => (el.childElementCount === 0 && el.parentElement ? el.parentElement : el))
      .filter((el) => !outside(el) && visible(el) && !silenced(el, 'stacked-banners'))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width * r.height > 0)
      .sort((x, y) => x.r.top - y.r.top);
    for (let i = 1; i < blocks.length; i++) {
      const a = blocks[i - 1]!.r;
      const b = blocks[i]!.r;
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const gap = b.top - a.bottom;
      if (across > Math.min(a.width, b.width) / 2 && gap > -1 && gap < near) add('stacked-banners', blocks[i]!.el, `${q(label(blocks[i]!.el) || 'A banner')} sits straight under ${q(label(blocks[i - 1]!.el) || 'another banner')}`, `${label(blocks[i - 1]!.el)} / ${label(blocks[i]!.el)}`);
    }
  }

  // Leading tiles in neighbouring list rows must not touch.
  if (on('list-leading-gap')) {
    const min = P('list-leading-gap', 'min', 4);
    const leads = Array.from(root.querySelectorAll('[data-ag-lead]')).filter((el) => !outside(el) && visible(el) && !silenced(el, 'list-leading-gap'));
    // The visual itself: the slot's first child (the slot carries the inset that keeps the rows apart).
    const boxes = leads.map((el) => ({ el, r: (el.firstElementChild ?? el).getBoundingClientRect() })).filter(({ r }) => r.height > 0).sort((x, y) => x.r.top - y.r.top);
    for (let i = 1; i < boxes.length; i++) {
      const a = boxes[i - 1]!.r;
      const b = boxes[i]!.r;
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const gap = b.top - a.bottom;
      if (across > 0 && gap >= -1 && gap < min) add('list-leading-gap', boxes[i]!.el, `List icons ${Math.max(0, Math.round(gap))}px apart, under ${min}px`, `leading gap ${Math.round(gap)}px`);
    }
  }

  // Navigation: where you are is marked, announced, and unlike the menu's titles and the other level's mark.
  const NAV = '[role=navigation],nav,[role=banner],header,[role=tablist]';
  const currents = Array.from(root.querySelectorAll('[aria-current]:not([aria-current="false"])')).filter((el) => !outside(el) && visible(el));
  if (on('nav-current-marked')) {
    const byNav = new Map<Element, Element[]>();
    for (const el of currents) {
      const nav = el.parentElement?.closest(NAV);
      if (nav) byNav.set(nav, [...(byNav.get(nav) ?? []), el]);
    }
    for (const [nav, els] of byNav) if (els.length > 1 && !silenced(nav, 'nav-current-marked')) add('nav-current-marked', els[1]!, `${els.length} items marked current in ${q(nav.getAttribute('aria-label') ?? 'one menu')}`, els.map(label).join(' / '));
  }
  /** The text inside an element that carries its look (the deepest node with text). */
  const textOf = (el: Element): Element => {
    for (const n of Array.from(el.querySelectorAll('*'))) if (n.childElementCount === 0 && (n.textContent ?? '').trim()) return n;
    return el;
  };
  const opaqueBg = (el: Element): boolean => {
    for (const n of [el, ...Array.from(el.querySelectorAll('*'))]) {
      const r = n.getBoundingClientRect();
      const t = textOf(el).getBoundingClientRect();
      // A fill that sits behind the label: as wide as it at least.
      const bg = getComputedStyle(n).backgroundColor;
      const m = /rgba?\(([^)]+)\)/.exec(bg);
      const alpha = m ? Number(m[1]!.split(',')[3] ?? 1) : 0;
      if (alpha > 0.1 && r.width >= t.width && r.height >= t.height) return true;
    }
    return false;
  };
  if (on('nav-title-like-current')) {
    for (const cur of currents) {
      const nav = cur.closest('[role=navigation],nav');
      if (!nav || silenced(nav, 'nav-title-like-current')) continue;
      if (opaqueBg(cur)) continue;
      const ct = getComputedStyle(textOf(cur));
      const titles = Array.from(nav.querySelectorAll('*')).filter((n) => n.childElementCount === 0 && (n.textContent ?? '').trim() && !n.closest('a,button,[role=link],[role=button],[role=tab],[aria-current]') && visible(n));
      const twin = titles.find((t) => {
        const ts = getComputedStyle(t);
        const ratio = parseFloat(ts.fontSize) / parseFloat(ct.fontSize);
        return ts.color === ct.color && Math.abs(Number(ts.fontWeight) - Number(ct.fontWeight)) < 200 && ratio > 0.88 && ratio < 1.2 && ts.textTransform === ct.textTransform;
      });
      if (twin) add('nav-title-like-current', cur, `The current page ${q(label(cur))} looks like the group title ${q((twin.textContent ?? '').trim())}`, `${label(cur)} ~ ${(twin.textContent ?? '').trim()}`);
    }
  }
  if (on('nav-levels-same-mark')) {
    const levels = new Map<Element, Element>();
    for (const cur of currents) {
      const nav = cur.parentElement?.closest(NAV);
      if (nav && !levels.has(nav)) levels.set(nav, cur);
    }
    const filled = [...levels.entries()].filter(([nav, cur]) => !silenced(nav, 'nav-levels-same-mark') && opaqueBg(cur));
    if (filled.length > 1) add('nav-levels-same-mark', filled[1]![1], `${filled.map(([, c]) => q(label(c))).join(' and ')} are both marked with a fill, in two levels of navigation`, filled.map(([, c]) => label(c)).join(' / '));
  }

  // Top bar: actions at the trailing edge; the leading edge is for back, menu or the app's mark.
  if (on('bar-actions-trailing')) {
    for (const bar of Array.from(root.querySelectorAll('[data-ag-bar="top"]'))) {
      if (outside(bar) || !visible(bar) || silenced(bar, 'bar-actions-trailing')) continue;
      const br = bar.getBoundingClientRect();
      const LEADING = /back|menu|close|cancel|navigation|home|done/i;
      for (const b of Array.from(bar.querySelectorAll('button,[role=button]'))) {
        if (b.parentElement?.closest('button,[role=button]')) continue;
        const r = b.getBoundingClientRect();
        const name = b.getAttribute('aria-label') ?? label(b);
        if (r.width * r.height === 0 || LEADING.test(name)) continue;
        if (r.right <= br.left + br.width / 3) add('bar-actions-trailing', b, `${q(name)} sits at the leading edge of the top bar`, `${name} leading`);
      }
    }
  }

  // A header or toolbar holds a few things to press, not a control panel.
  const maxInBar = P('crowded-bar', 'max', 7);
  const PRESSABLE = 'a[href],button,[role=button],[role=link],[role=tab],[role=radio],[role=switch],[role=checkbox],[role=menuitem]';
  for (const bar of on('crowded-bar') ? Array.from(root.querySelectorAll('header,[role=banner],[role=toolbar]')) : []) {
    if (outside(bar) || !visible(bar) || silenced(bar, 'crowded-bar')) continue;
    // Count what a person sees as one thing: a control inside another is not counted twice.
    const controls = Array.from(bar.querySelectorAll(PRESSABLE)).filter((el) => visible(el) && !el.parentElement?.closest(PRESSABLE));
    if (controls.length <= maxInBar) continue;
    const names = controls.map((el) => label(el) || el.getAttribute('aria-label') || '?');
    add('crowded-bar', bar, `${controls.length} things to press in one bar (at most ${maxInBar}): ${names.map(q).join(', ')}`, names.join(' / '));
  }

  // Pinch-zoom must stay on: a viewport that locks it fails WCAG 1.4.4 on every phone.
  if (on('zoom-locked') && root === document) {
    const meta = document.querySelector('meta[name="viewport"]');
    const content = (meta?.getAttribute('content') ?? '').toLowerCase().replace(/\s/g, '');
    const max = /maximum-scale=([\d.]+)/.exec(content);
    if (/user-scalable=(no|0)/.test(content) || (max && Number(max[1]) < 2)) add('zoom-locked', meta, `The viewport blocks zooming (${content})`, content);
  }

  // Cut off: content that runs past a container which hides overflow and does not scroll.
  // A ZoomView frame clips on purpose (its content pans and zooms).
  if (on('clipped')) {
    const tol = P('clipped', 'tolerance', 2);
    const clips = (n: Element) => {
      const cs = getComputedStyle(n);
      return (cs.overflow === 'hidden' || cs.overflowY === 'hidden' || cs.overflow === 'clip' || cs.overflowY === 'clip') && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll';
    };
    const seen = new Set<Element>();
    for (const el of Array.from(root.querySelectorAll('*')).filter((n) => n.childElementCount === 0 && (n.textContent ?? '').trim() !== '')) {
      if (outside(el) || !visible(el) || silenced(el, 'clipped') || el.closest('[data-ag-zoom],[role=tooltip]')) continue;
      let box: Element | null = null;
      // Content on the move (a marquee, a carousel track) slides past the edge on purpose.
      let moving = false;
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.overflowY === 'auto' || cs.overflowY === 'scroll' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') break;
        if (!clips(n) && cs.transform && cs.transform !== 'none') moving = true;
        if (clips(n)) {
          box = n;
          break;
        }
      }
      if (!box || moving || seen.has(box)) continue;
      const a = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (b.height === 0 || b.width === 0) continue;
      const cut = Math.max(a.bottom - b.bottom, b.top - a.top, a.right - b.right, b.left - a.left);
      if (cut > tol && a.top < b.bottom && a.bottom > b.top) {
        seen.add(box);
        add('clipped', el, `${q(label(el) || (el.textContent ?? '').trim().slice(0, 40))} is cut ${Math.round(cut)} px by its container`, (el.textContent ?? '').trim().slice(0, 40));
      }
    }
  }

  // A drawing much wider than its sideways scroller: show it whole in a ZoomView instead.
  if (on('pan-zoom')) {
    const ratio = P('pan-zoom', 'ratio', 1.1);
    for (const sc of Array.from(root.querySelectorAll('*')).filter((n) => {
      const cs = getComputedStyle(n);
      return (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && (n as HTMLElement).scrollWidth > n.getBoundingClientRect().width * ratio;
    })) {
      if (outside(sc) || !visible(sc) || silenced(sc, 'pan-zoom') || sc.closest('[data-ag-zoom]')) continue;
      const w = sc.getBoundingClientRect().width;
      const drawing = Array.from(sc.querySelectorAll('svg,canvas,[role=img]')).find((d) => d.getBoundingClientRect().width > w * ratio);
      if (drawing) add('pan-zoom', sc, `A drawing ${Math.round(drawing.getBoundingClientRect().width)} px wide scrolls sideways in a ${Math.round(w)} px frame`, `${Math.round(drawing.getBoundingClientRect().width)} px`);
    }
  }

  // Nothing in a top bar scrolls sideways: links past the edge are invisible and the first can rest cut.
  if (on('bar-scroll')) {
    const BAR = 'header,[role=banner],[data-ag-bar="top"]';
    for (const bar of Array.from(root.querySelectorAll(BAR)).filter((b) => !b.parentElement?.closest(BAR))) {
      if (outside(bar) || !visible(bar) || silenced(bar, 'bar-scroll')) continue;
      const scroller = [bar, ...Array.from(bar.querySelectorAll('*'))].find((n) => {
        const cs = getComputedStyle(n);
        return cs.overflowX === 'auto' || cs.overflowX === 'scroll';
      });
      if (scroller) add('bar-scroll', scroller, `The top bar scrolls sideways${label(scroller) ? `: ${q(label(scroller))}` : ''}`, label(scroller));
    }
  }

  // Controls that can be filled in or pressed, as a person sees them (a field's box, a button).
  const CONTROL = 'input,textarea,select,[role=combobox],[role=radiogroup],[role=switch],[data-kind],button';
  const controls = () =>
    Array.from(root.querySelectorAll(CONTROL))
      .filter((el) => !el.parentElement?.closest(CONTROL) && !outside(el) && visible(el))
      .map((el) => {
        // A text input's visible box is its bordered container, not the bare input.
        let box: Element = el;
        const painted = (n: Element) => {
          const cs = getComputedStyle(n);
          const bg = cs.backgroundColor;
          return parseFloat(cs.borderBottomWidth) > 0 || (!!bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg));
        };
        if (el.matches('input,textarea')) for (let n = el.parentElement, i = 0; n && i < 3; n = n.parentElement, i++) if (painted(n)) { box = n; break; }
        if (box !== el || painted(el)) return { el, r: box.getBoundingClientRect() };
        // Otherwise what is drawn inside it: a radio or a text button keeps a larger touch area
        // around its marks, which a person does not see.
        const parts = [el, ...Array.from(el.querySelectorAll('*'))]
          .filter((n) => visible(n) && (painted(n) || (n.childElementCount === 0 && (n.textContent ?? '').trim() !== '') || n.matches('svg,img')))
          .map((n) => n.getBoundingClientRect())
          .filter((b) => b.width > 0 && b.height > 0);
        if (parts.length === 0) return { el, r: el.getBoundingClientRect() };
        const top = Math.min(...parts.map((b) => b.top)), bottom = Math.max(...parts.map((b) => b.bottom));
        const left = Math.min(...parts.map((b) => b.left)), right = Math.max(...parts.map((b) => b.right));
        return { el, r: new DOMRect(left, top, right - left, bottom - top) };
      })
      .filter((c) => c.r.width > 0 && c.r.height > 0);
  const across = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left);
  // Two things are compared only on the same layer (a sheet, or the page under it) and in the same scroller.
  const LAYER = '[role=dialog],[aria-modal="true"]';
  const scrollerOf = (n: Element) => {
    for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') return p;
    }
    return null;
  };
  const together = (a: Element, b: Element) => a.closest(LAYER) === b.closest(LAYER) && scrollerOf(a) === scrollerOf(b);
  // Not hidden behind something else (a sheet's header it scrolled under, a scrim).
  const uncovered = (n: Element) => {
    if (typeof document.elementFromPoint !== 'function') return true;
    const r = n.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + Math.min(r.width / 2, 8), r.top + r.height / 2);
    return !hit || hit === n || n.contains(hit) || hit.contains(n);
  };

  // Stacked targets need space between them (Material: 8 dp).
  if (on('target-spacing')) {
    const min = P('target-spacing', 'min', 8);
    // Buttons and form fields in the page's flow. List rows touch by design (a table), and a
    // floating button or a bar sits over the content on purpose.
    const list = controls().filter((c) => c.el.matches('[data-kind],input,textarea,select,[role=combobox]') && !c.el.closest('[role=tablist],[role=list],[data-ag-zoom]') && !floating(c.el));
    for (const a of list)
      for (const b of list) {
        if (a === b || b.r.top < a.r.bottom - 1 || !together(a.el, b.el)) continue;
        const gap = b.r.top - a.r.bottom;
        if (gap >= min || across(a.r, b.r) < Math.min(a.r.width, b.r.width) / 2) continue;
        // Only the nearest control below counts.
        if (list.some((c) => c !== a && c !== b && c.r.top >= a.r.bottom - 1 && c.r.bottom <= b.r.top + 1 && across(a.r, c.r) > 0)) continue;
        if (silenced(b.el, 'target-spacing')) continue;
        add('target-spacing', b.el, `${q(label(b.el) || 'A control')} is ${Math.max(0, Math.round(gap))} px under ${q(label(a.el) || 'the control above')}, at least ${min} px apart`, `${label(a.el)} / ${label(b.el)}`);
      }
  }

  // A field's label sits nearer its own control than the one above (Gestalt proximity).
  if (on('label-proximity')) {
    const ratio = P('label-proximity', 'ratio', 1.5);
    const list = controls();
    for (const lab of Array.from(root.querySelectorAll('[data-ag-text="label"]'))) {
      if (outside(lab) || !visible(lab) || silenced(lab, 'label-proximity') || lab.closest('[data-ag-zoom]') || lab.closest(CONTROL) || lab.closest('[role=button],a[href]') || !uncovered(lab)) continue;
      const r = lab.getBoundingClientRect();
      // A bar that stays on screen (sticky, fixed) is not the label's neighbour: content scrolls under it.
      const pinned = floating(lab);
      const mine = list.filter((c) => together(c.el, lab) && across(c.r, r) > 0 && floating(c.el) === pinned);
      const below = mine.filter((c) => c.r.top >= r.bottom - 1).sort((x, y) => x.r.top - y.r.top)[0];
      const above = mine.filter((c) => c.r.bottom <= r.top + 1).sort((x, y) => y.r.bottom - x.r.bottom)[0];
      if (!below || !above) continue;
      const own = below.r.top - r.bottom;
      const prev = r.top - above.r.bottom;
      // Only a label that names the control right under it (within two of its own lines).
      if (own > r.height * 2) continue;
      if (prev < own * ratio || prev < own + 4) add('label-proximity', lab, `${q(label(lab))} is ${Math.round(prev)} px under the control above and ${Math.round(own)} px over its own`, label(lab));
    }
  }

  // A bar that stays on screen costs its height on every screen: at most a share of the
  // viewport, and on a phone no more than an app bar plus one row of tabs.
  if (on('bar-height')) {
    const maxShare = P('bar-height', 'maxShare', 0.15);
    const maxPhone = P('bar-height', 'maxPhone', 120);
    const compact = P('bar-height', 'compactWidth', 600);
    const BAR = 'header,[role=banner],[data-ag-bar="top"]';
    const limit = Math.min(maxShare * vh, window.innerWidth < compact ? maxPhone : Infinity);
    for (const bar of Array.from(root.querySelectorAll(BAR)).filter((b) => !b.parentElement?.closest(BAR))) {
      if (outside(bar) || !visible(bar) || silenced(bar, 'bar-height') || !floating(bar)) continue;
      const h = bar.getBoundingClientRect().height;
      if (h > limit + 1) add('bar-height', bar, `The top bar is ${Math.round(h)} px tall, ${Math.round((h / vh) * 100)}% of the screen (at most ${Math.round(limit)} px here)`, `${Math.round(h)} px`);
    }
  }

  // A top bar holds plain glyphs and words, never a filled button (iOS bar buttons, M3 app-bar
  // icon buttons). The web may keep a quiet filled circle, not a loud one (an accent disc).
  const webContrast = P('bar-filled-action', 'webContrast', 3);
  for (const bar of on('bar-filled-action') ? Array.from(root.querySelectorAll('[data-ag-bar="top"]')) : []) {
    if (outside(bar) || !visible(bar)) continue;
    const platform = bar.getAttribute('data-ag-platform') ?? 'web';
    const barBg = bgOf(bar);
    for (const el of Array.from(bar.querySelectorAll(PRESSABLE)).filter((c) => visible(c) && !c.parentElement?.closest(PRESSABLE))) {
      if (silenced(el, 'bar-filled-action')) continue;
      // The fill may sit on an inner view that fills the button (react-native-web's Pressable wraps it).
      const w = el.getBoundingClientRect().width;
      const painted = [el, ...Array.from(el.querySelectorAll('*'))]
        .filter((n) => n.getBoundingClientRect().width >= w * 0.6)
        .map((n) => rgb(getComputedStyle(n).backgroundColor))
        .find((c) => c.length >= 3 && (c[3] ?? 1) >= 0.1);
      const c = painted ?? [];
      if (c.length < 3 || !Array.isArray(barBg)) continue;
      const ratio = (Math.max(lum(c), lum(barBg)) + 0.05) / (Math.min(lum(c), lum(barBg)) + 0.05);
      const worded = ((el as HTMLElement).innerText ?? '').trim().length > 0;
      const bad = platform === 'web' ? !worded && ratio >= webContrast : ratio > 1.01;
      const name = label(el) || el.getAttribute('aria-label') || 'A button';
      if (bad) add('bar-filled-action', el, `${q(name)} is a filled button in the ${platform === 'web' ? '' : `${platform} `}top bar`, `${name} ${ratio.toFixed(2)}:1 on the bar`);
    }
  }

  // iOS and Android never draw a scrollbar: a scroller on a screen drawn for them shows no bar or gutter.
  const platformAt = (el: Element) => el.closest('[data-ag-platform]')?.getAttribute('data-ag-platform') ?? document.documentElement.getAttribute('data-ag-platform');
  for (const el of on('phone-scrollbar') ? Array.from(root.querySelectorAll('*')) : []) {
    const h = el as HTMLElement;
    if (h.scrollHeight <= h.clientHeight && h.scrollWidth <= h.clientWidth) continue;
    const p = platformAt(el);
    if (p !== 'ios' && p !== 'android') continue;
    const cs = getComputedStyle(h);
    if (!/(auto|scroll)/.test(cs.overflowY + cs.overflowX)) continue;
    const across = h.offsetWidth - h.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    const down = h.offsetHeight - h.clientHeight - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth);
    const gutter = Math.max(across, down);
    // A headless browser hides every scrollbar, so the style decides too: a phone scroller hides its own.
    const styled = (cs as CSSStyleDeclaration & { scrollbarWidth?: string }).scrollbarWidth;
    const shows = gutter > 0 || (styled !== undefined && styled !== '' && styled !== 'none');
    const what = gutter > 0 ? `A ${Math.round(gutter)}px scrollbar` : 'A scrollbar';
    if (shows && !silenced(el, 'phone-scrollbar')) add('phone-scrollbar', el, `${what} on a screen drawn for ${p === 'ios' ? 'iOS' : 'Android'}`, `${label(el) || el.tagName.toLowerCase()} ${Math.round(gutter)}px ${styled ?? ''}`);
  }

  const seen = new Set<string>();
  // Findings from the React tree (usage rules and other tree rules), published by the design check host.
  const tree = (typeof window !== 'undefined' ? (window as { __APPGENOME_TREE__?: readonly { rule: string; message: string; fix: string; severity: Severity; suppressed?: string }[] }).__APPGENOME_TREE__ : undefined) ?? [];
  if (root === document)
    for (const t of tree) {
      // The tree already applied the app's levels and scopes; only a rule this audit switched off is skipped.
      if (resolved && !on(t.rule)) continue;
      out.push({ rule: t.rule, message: t.message, fix: t.fix || (rules[t.rule]?.fix ?? ''), detail: t.message, severity: t.severity, ...(t.suppressed ? { suppressed: t.suppressed } : {}) });
    }
  return out.filter((f) => (seen.has(f.rule + f.detail) ? false : (seen.add(f.rule + f.detail), true)));
}
