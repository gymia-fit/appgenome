// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { derivePalette } from '../src/engine/color';
import { resolveRules } from '../src/rules/config';
import type { ResolvedRules } from '../src/rules/types';
import { auditDom, DESIGN_RULES } from '../src/runtime/design-audit';
import { createDesignRegistry, TREE_CHECKS } from '../src/runtime/design-registry';

/** happy-dom has no layout: elements report the rect of their nearest `data-r="x y w h"` ancestor, else the viewport. */
const rectOf = (el: Element): DOMRect => {
  const at = el.closest('[data-r]');
  if (!at) return new DOMRect(0, 0, window.innerWidth, window.innerHeight);
  const [x, y, w, h] = at.getAttribute('data-r')!.split(' ').map(Number);
  return new DOMRect(x, y, w, h);
};

let restore: () => void = () => undefined;
beforeEach(() => {
  const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rectOf(this);
  });
  // Hit-testing: the elements under a point, topmost first.
  const doc = document as Document & { elementsFromPoint: (x: number, y: number) => Element[] };
  const before = doc.elementsFromPoint;
  doc.elementsFromPoint = (x, y) =>
    Array.from(document.body.querySelectorAll('*'))
      .filter((el) => {
        const r = rectOf(el);
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      })
      .reverse();
  restore = () => {
    spy.mockRestore();
    doc.elementsFromPoint = before;
  };
});
afterEach(() => {
  restore();
  document.body.innerHTML = '';
});

const ALL = resolveRules({});
const audit = (html: string, resolved: ResolvedRules | null = ALL, rule?: string) => {
  // happy-dom computes no opacity by default; the audit skips anything it reads as invisible.
  document.body.innerHTML = `<style>* { opacity: 1 }</style>${html}`;
  const found = auditDom(document, { rules: DESIGN_RULES, ...(resolved ? { resolved } : {}) });
  return rule ? found.filter((f) => f.rule === rule) : found;
};

describe('auditDom with the app rules', () => {
  it('flags a header with too many things to press, and counts a control inside another once', () => {
    const btn = (t: string) => `<button>${t}</button>`;
    const crowded = `<header>${['Logo', 'Sky', 'Remix', 'iOS', 'Android', 'Web', 'Try it', 'Docs', 'Components', 'GitHub'].map(btn).join('')}</header>`;
    expect(audit(crowded, ALL, 'crowded-bar')).toHaveLength(1);
    const calm = `<div role="banner">${['Logo', 'Remix', 'Try it', 'Docs', 'Components', 'GitHub'].map(btn).join('')}<a href="#"><span role="button">x</span></a></div>`;
    expect(audit(calm, ALL, 'crowded-bar')).toEqual([]);
    const loose = resolveRules({ app: { rules: { 'crowded-bar': ['warn', { max: 12 }] } } });
    expect(audit(crowded, loose, 'crowded-bar')).toEqual([]);
  });

  it('flags a sticky top bar that covers too much of a phone screen', () => {
    const viewport = (window as unknown as { happyDOM: { setViewport: (v: { width: number; height: number }) => void } }).happyDOM;
    viewport.setViewport({ width: 390, height: 844 });
    try {
      const bar = (h: number, sticky = true) =>
        `<div style="position:${sticky ? 'sticky' : 'static'}"><div role="banner" data-r="0 0 390 ${h}"><a href="#">Home</a><a href="#">Docs</a></div></div><main data-r="0 ${h} 390 2000">Page</main>`;
      expect(audit(bar(210), ALL, 'bar-height')).toHaveLength(1);
      expect(audit(bar(210), ALL, 'bar-height')[0]!.message).toContain('210 px tall, 25% of the screen');
      expect(audit(bar(104), ALL, 'bar-height')).toEqual([]);
      // A header that scrolls away with the page is not held to it.
      expect(audit(bar(210, false), ALL, 'bar-height')).toEqual([]);
      // Wider screens are held to the share alone.
      viewport.setViewport({ width: 1280, height: 900 });
      expect(audit(bar(130), ALL, 'bar-height')).toEqual([]);
      expect(audit(bar(150), ALL, 'bar-height')).toHaveLength(1);
    } finally {
      viewport.setViewport({ width: 1024, height: 768 });
    }
  });

  it('flags a top bar that scrolls sideways', () => {
    const bar = (inner: string) => `<div role="banner" data-r="0 0 390 52"><a href="#">Home</a>${inner}</div>`;
    expect(audit(bar('<div style="overflow-x:auto"><a href="#">Try it</a><a href="#">Docs</a></div>'), ALL, 'bar-scroll')).toHaveLength(1);
    expect(audit(bar('<div><a href="#">Docs</a><a href="#">Components</a></div>'), ALL, 'bar-scroll')).toEqual([]);
  });

  it('target-spacing: buttons and fields stacked with no space between them', () => {
    const btn = (t: string, y: number) => `<div role="button" data-kind="primary" aria-label="${t}" data-r="0 ${y} 300 44">${t}</div>`;
    expect(audit(`<div>${btn('Save', 0)}${btn('Delete', 44)}</div>`, ALL, 'target-spacing')).toHaveLength(1);
    expect(audit(`<div>${btn('Save', 0)}${btn('Delete', 60)}</div>`, ALL, 'target-spacing')).toEqual([]);
  });

  it('label-proximity: a label no nearer its own field than the one above', () => {
    const form = (labelY: number, fieldY: number) =>
      `<div><input aria-label="Amount" data-r="0 0 300 44"><div data-ag-text="label" data-r="0 ${labelY} 300 16">Category</div><div role="combobox" aria-label="Category" data-r="0 ${fieldY} 300 44">Dining out</div></div>`;
    expect(audit(form(52, 76), ALL, 'label-proximity')).toHaveLength(1);
    expect(audit(form(68, 88), ALL, 'label-proximity')).toEqual([]);
  });

  // The theme's roles reach the audit through the resolved rules: a blue brand.
  const BLUE = resolveRules({}, { colors: derivePalette('#2563eb', 'light') });

  it('off-palette: a painted colour none of the brand palettes has', () => {
    expect(audit('<div style="background-color: rgb(37, 99, 235)">Save</div>', BLUE, 'off-palette')).toEqual([]);
    expect(audit('<div style="color: rgb(80, 80, 80)">Grey text</div>', BLUE, 'off-palette')).toEqual([]);
    expect(audit('<div style="background-color: rgb(192, 38, 211)">Sale</div>', BLUE, 'off-palette')).toHaveLength(1);
    // Chart series walk the hue circle on purpose.
    expect(audit('<div data-ag-series="1"><div style="background-color: rgb(192, 38, 211)">Food</div></div>', BLUE, 'off-palette')).toEqual([]);
    // Without the theme's colours there is nothing to compare with.
    expect(audit('<div style="background-color: rgb(192, 38, 211)">Sale</div>', ALL, 'off-palette')).toEqual([]);
  });

  it('colour-share (60-30-10): a screen flooded with the brand colour', () => {
    const doc = document as Document & { elementsFromPoint: (x: number, y: number) => Element[]; elementFromPoint: (x: number, y: number) => Element | null };
    const before = doc.elementFromPoint;
    doc.elementFromPoint = (x, y) => doc.elementsFromPoint(x, y)[0] ?? null;
    try {
      const W = window.innerWidth, H = window.innerHeight;
      const flooded = `<div style="background-color: rgb(37, 99, 235)" data-r="0 0 ${W} ${H}">Hero</div>`;
      expect(audit(flooded, BLUE, 'colour-share')).toHaveLength(1);
      const calm = `<div style="background-color: rgb(255, 255, 255)" data-r="0 0 ${W} ${H}"><div style="background-color: rgb(37, 99, 235)" data-r="0 0 ${W} ${Math.round(H * 0.08)}">Save</div></div>`;
      expect(audit(calm, BLUE, 'colour-share')).toEqual([]);
    } finally {
      doc.elementFromPoint = before;
    }
  });

  it('promo-safe-zone: text under TikTok\'s own buttons and captions', () => {
    // A 1080 × 1920 TikTok frame drawn at its size; TikTok covers 220 / 140 / 480 / 60 px.
    const frame = (inner: string) => `<div data-ag-promo="tiktok" data-ag-promo-width="1080" data-ag-promo-safe="220 140 480 60" data-ag-promo-words="8" data-r="0 0 1080 1920">${inner}</div>`;
    const inside = frame('<div data-r="100 300 800 120" style="font-size: 96px">Three rooms, one bag</div>');
    expect(audit(inside, ALL, 'promo-safe-zone')).toEqual([]);
    const caption = frame('<div data-r="100 1600 800 60" style="font-size: 96px">Shop now</div>');
    expect(audit(caption, ALL, 'promo-safe-zone')).toHaveLength(1);
    // A screen in a phone mock-up is a picture: its own text is not held to the safe zone.
    const device = frame('<div data-r="100 300 800 120" style="font-size: 96px">Title</div><div data-ag-device="ios"><div data-r="100 1700 800 40">Tab bar</div></div>');
    expect(audit(device, ALL, 'promo-safe-zone')).toEqual([]);
  });

  it('promo-headline: a headline too long to read while scrolling', () => {
    const frame = (text: string) => `<div data-ag-promo="tiktok" data-ag-promo-width="1080" data-ag-promo-safe="220 140 480 60" data-ag-promo-words="8" data-r="0 0 1080 1920"><div data-r="100 300 800 120" style="font-size: 96px">${text}</div></div>`;
    expect(audit(frame('Three rooms, one bag'), ALL, 'promo-headline')).toEqual([]);
    expect(audit(frame('Everything you need for every single room of your home in one bag'), ALL, 'promo-headline')).toHaveLength(1);
  });

  it('without rules it runs only the original layout rules, as before', () => {
    expect(audit('<div role="button"></div>', null, 'a11y-name')).toEqual([]);
    expect(audit('<div role="button"></div>', ALL, 'a11y-name')).toHaveLength(1);
  });

  it('each finding carries the level the rules give it', () => {
    const [f] = audit('<div role="button"></div>', ALL, 'a11y-name');
    expect(f!.severity).toBe('error');
    const warned = resolveRules({ app: { rules: { 'a11y-name': { level: 'warn', reason: 'Icon grid in review' } } } });
    expect(audit('<div role="button"></div>', warned, 'a11y-name')[0]!.severity).toBe('warn');
  });

  it('a rule switched off in the app rules does not run', () => {
    const off = resolveRules({ app: { rules: { 'raw-value': 'off' } } });
    expect(audit('<div dir="auto">Total: undefined</div>', off, 'raw-value')).toEqual([]);
  });

  it('a scope silences an unlocked rule: the finding comes back marked, with its reason', () => {
    const [f] = audit('<section data-design-ignore="raw-value" data-design-reason="Debug panel"><div dir="auto">NaN</div></section>', ALL, 'raw-value');
    expect(f!.suppressed).toBe('Debug panel');
  });

  it('a scope cannot silence a rule the app locked: the finding stays and the refusal is reported', () => {
    const locked = resolveRules({ app: { rules: { 'raw-value': { level: 'error', lock: true } } } });
    const found = audit('<section data-design-ignore="raw-value"><div dir="auto">NaN</div></section>', locked);
    expect(found.filter((f) => f.rule === 'raw-value' && !f.suppressed)).toHaveLength(1);
    expect(found.some((f) => f.rule === 'refused-override')).toBe(true);
  });

  it('an accessibility rule is silenced only with data-design-reason', () => {
    const bare = audit('<section data-design-ignore="a11y-name"><div role="button"></div></section>');
    expect(bare.filter((f) => f.rule === 'a11y-name' && !f.suppressed)).toHaveLength(1);
    expect(bare.some((f) => f.rule === 'refused-override')).toBe(true);
    const why = audit('<section data-design-ignore="a11y-name" data-design-reason="Canvas game"><div role="button"></div></section>', ALL, 'a11y-name');
    expect(why[0]!.suppressed).toBe('Canvas game');
  });

  it('ignoreSelectors leave whole parts of the page out', () => {
    const r = resolveRules({ app: { ignoreSelectors: ['.legacy'] } });
    expect(audit('<div class="legacy"><div role="button"></div></div>', r, 'a11y-name')).toEqual([]);
  });
});

describe('the new rendered-screen rules', () => {
  it('a11y-name: a control with no name, not one with a label or text', () => {
    expect(audit('<div role="button"><svg></svg></div>', ALL, 'a11y-name')).toHaveLength(1);
    expect(audit('<div role="button" aria-label="Close"><svg></svg></div>', ALL, 'a11y-name')).toEqual([]);
    expect(audit('<button>Save</button>', ALL, 'a11y-name')).toEqual([]);
  });

  it('nested-pressable: a control inside a control', () => {
    expect(audit('<div role="button" aria-label="Card"><div role="button" aria-label="Like"></div></div>', ALL, 'nested-pressable')).toHaveLength(1);
    expect(audit('<div><div role="button" aria-label="A"></div><div role="button" aria-label="B"></div></div>', ALL, 'nested-pressable')).toEqual([]);
  });

  it('raw-value: undefined, NaN, null or [object Object] on screen', () => {
    expect(audit('<div dir="auto">Price: NaN</div>', ALL, 'raw-value')).toHaveLength(1);
    expect(audit('<div dir="auto">[object Object]</div>', ALL, 'raw-value')).toHaveLength(1);
    expect(audit('<div dir="auto">Banana bread</div>', ALL, 'raw-value')).toEqual([]);
  });

  it('tabindex-positive and hidden-focusable', () => {
    expect(audit('<div tabindex="2" role="button" aria-label="X"></div>', ALL, 'tabindex-positive')).toHaveLength(1);
    expect(audit('<div tabindex="0" role="button" aria-label="X"></div>', ALL, 'tabindex-positive')).toEqual([]);
    expect(audit('<div aria-hidden="true"><div tabindex="0">Go</div></div>', ALL, 'hidden-focusable')).toHaveLength(1);
    expect(audit('<div aria-hidden="true"><div tabindex="-1">Go</div></div>', ALL, 'hidden-focusable')).toEqual([]);
  });

  it('field-label: an input with only a placeholder', () => {
    expect(audit('<input placeholder="Email">', ALL, 'field-label')).toHaveLength(1);
    expect(audit('<input aria-label="Email" placeholder="you@example.com">', ALL, 'field-label')).toEqual([]);
    expect(audit('<label>Email <input></label>', ALL, 'field-label')).toEqual([]);
  });

  it('tab-count: a tab bar holds 3 to 5 tabs, params from the rules', () => {
    const bar = (n: number) => `<nav data-kind="tab-bar">${Array.from({ length: n }, (_, i) => `<div role="tab" aria-label="T${i}"></div>`).join('')}</nav>`;
    expect(audit(bar(2), ALL, 'tab-count')).toHaveLength(1);
    expect(audit(bar(4), ALL, 'tab-count')).toEqual([]);
    expect(audit(bar(6), ALL, 'tab-count')).toHaveLength(1);
    const six = resolveRules({ app: { rules: { 'tab-count': { params: { max: 6 } } } } });
    expect(audit(bar(6), six, 'tab-count')).toEqual([]);
  });

  it('image-alt: an image needs a description or to be marked decorative', () => {
    expect(audit('<div><img src="/photo.png"></div>', ALL, 'image-alt')).toHaveLength(1);
    expect(audit('<div aria-label="Team photo"><img src="/photo.png" alt=""></div>', ALL, 'image-alt')).toEqual([]);
    expect(audit('<div aria-hidden="true"><img src="/photo.png"></div>', ALL, 'image-alt')).toEqual([]);
  });

  it('placeholder-copy: lorem ipsum and TODO left on screen', () => {
    expect(audit('<div dir="auto">Lorem ipsum dolor sit amet</div>', ALL, 'placeholder-copy')).toHaveLength(1);
    expect(audit('<div dir="auto">Your todo list</div>', ALL, 'placeholder-copy')).toEqual([]);
  });
});

describe('component-tree rules (native and web)', () => {
  it('tab-count and badge-count check what the component reports', () => {
    expect(TREE_CHECKS['tab-count']!({ count: 7 }, ALL)).toContain('7');
    expect(TREE_CHECKS['tab-count']!({ count: 4 }, ALL)).toBeNull();
    expect(TREE_CHECKS['badge-count']!({ text: 'Limited edition' }, ALL)).toBeTruthy();
    expect(TREE_CHECKS['badge-count']!({ text: 'New' }, ALL)).toBeNull();
  });

  it('the registry says each finding once, at its level', async () => {
    const warn = vi.fn();
    const error = vi.fn();
    const reg = createDesignRegistry({ warn, error, delay: 0, resolved: ALL });
    reg.report('tab-count', 'a', { count: 7 });
    reg.report('tab-count', 'a', { count: 7 });
    reg.report('badge-count', 'b', { text: 'Limited edition' });
    await new Promise((done) => setTimeout(done, 5));
    expect(error).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('cut-off content and large drawings', () => {
  it('clipped: text cut by a container that hides overflow, not by one that scrolls or a ZoomView', () => {
    const box = (style: string, extra = '') => `<div style="${style}" data-r="0 0 300 100" ${extra}><p data-r="0 80 300 60">The rest of the rules list</p></div>`;
    expect(audit(box('overflow:hidden'), ALL, 'clipped')).toHaveLength(1);
    expect(audit(box('overflow:hidden'), ALL, 'clipped')[0]!.message).toContain('cut 40 px');
    expect(audit(box('overflow-y:auto'), ALL, 'clipped')).toEqual([]);
    expect(audit(box('overflow:hidden', 'data-ag-zoom="frame"'), ALL, 'clipped')).toEqual([]);
    expect(audit(`<div style="overflow:hidden" data-r="0 0 300 100"><p data-r="0 10 300 60">Fits</p></div>`, ALL, 'clipped')).toEqual([]);
  });

  it('pan-zoom: a drawing far wider than its sideways scroller', () => {
    const scroller = (zoom = '') => {
      const el = `<div style="overflow-x:auto" data-r="0 0 390 300" ${zoom}><svg data-r="0 0 1400 300"><text>graph</text></svg></div>`;
      return el;
    };
    document.body.innerHTML = '';
    const run = (html: string) => {
      document.body.innerHTML = `<style>* { opacity: 1 }</style>${html}`;
      const sc = document.querySelector('[style*="overflow-x"]') as HTMLElement | null;
      if (sc) Object.defineProperty(sc, 'scrollWidth', { value: 1400 });
      return auditDom(document, { rules: DESIGN_RULES, resolved: ALL }).filter((f) => f.rule === 'pan-zoom');
    };
    expect(run(scroller())).toHaveLength(1);
    expect(run(scroller('data-ag-zoom="frame"'))).toEqual([]);
  });

  it('zoom-locked: a viewport that blocks pinch-zoom', () => {
    const run = (content: string) => {
      document.head.innerHTML = `<meta name="viewport" content="${content}">`;
      return audit('<p>Hi</p>', ALL, 'zoom-locked');
    };
    try {
      expect(run('width=device-width, initial-scale=1, user-scalable=no')).toHaveLength(1);
      expect(run('width=device-width, maximum-scale=1')).toHaveLength(1);
      expect(run('width=device-width, initial-scale=1')).toEqual([]);
    } finally {
      document.head.innerHTML = '';
    }
  });
});
