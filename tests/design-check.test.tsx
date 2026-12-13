// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppgenomeProvider, auditDom, Button, DESIGN_RULES, skeletonDesign, type DesignFinding } from '../src/ui';
import { DesignCheck } from '../src/runtime/DesignCheck';
import { createDesignRegistry } from '../src/runtime/design-registry';
import { resolveRules } from '../src/rules/config';

const noTapTarget = resolveRules({ app: { rules: { 'tap-target': { level: 'off', reason: 'happy-dom has no real sizes' } } } });
import { mount, settle } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * happy-dom has no layout: every element reports the rect of its nearest
 * `data-r="x y w h"` ancestor (the viewport otherwise), and hit-testing returns
 * the elements under a point. Only the layout-free part of the rules is asserted.
 */
const rectOf = (el: Element): DOMRect => {
  const at = el.closest('[data-r]');
  if (!at) return new DOMRect(0, 0, window.innerWidth, window.innerHeight);
  const [x, y, w, h] = at.getAttribute('data-r')!.split(' ').map(Number);
  return new DOMRect(x, y, w, h);
};

const primary = (label: string, r: string) => `<div role="button" data-kind="primary" aria-label="${label}" data-r="${r}" style="opacity:1"><span>${label}</span></div>`;

let restore: (() => void)[] = [];
beforeEach(() => {
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rectOf(this);
  });
  const doc = document as Document & { elementsFromPoint: (x: number, y: number) => Element[] };
  const before = doc.elementsFromPoint;
  doc.elementsFromPoint = (x, y) =>
    Array.from(document.querySelectorAll('[data-r]'))
      .filter((el) => {
        const r = rectOf(el);
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      })
      .reverse();
  restore = [() => rect.mockRestore(), () => (doc.elementsFromPoint = before)];
});
afterEach(() => {
  restore.forEach((r) => r());
  document.body.innerHTML = '';
});

const onePrimary = (root: ParentNode = document): DesignFinding[] => auditDom(root, { rules: DESIGN_RULES }).filter((f) => f.rule === 'one-primary');

describe('auditDom: one primary per screen', () => {
  it('fires with two main buttons on screen, naming both, with the fix', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}${primary('Publish', '0 60 200 48')}</div>`;
    const found = onePrimary();
    expect(found).toHaveLength(1);
    expect(found[0]!.message).toContain("'Save'");
    expect(found[0]!.message).toContain("'Publish'");
    expect(found[0]!.fix).toBe("Keep one high-emphasis action; give the others emphasis 'medium' or 'low'.");
    expect(found[0]!.selector).toBeTruthy();
    expect(document.querySelector(found[0]!.selector!)?.getAttribute('aria-label')).toBe('Publish');
  });

  it('does not fire with one main button and a secondary', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}<div role="button" data-kind="secondary" data-r="0 60 200 48">Cancel</div></div>`;
    expect(onePrimary()).toEqual([]);
  });

  it('does not count a main button off screen or under an overlay', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}${primary('Below', '0 2000 200 48')}${primary('Covered', '0 100 200 48')}<div data-r="0 90 400 200" style="opacity:1"></div></div>`;
    expect(onePrimary()).toEqual([]);
  });

  it('counts an open dialog and a nested preview (data-design-scope) as their own screens', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}<div data-design-scope>${primary('Start', '0 60 200 48')}</div><div role="dialog" aria-modal="true">${primary('Confirm', '300 0 200 48')}</div></div>`;
    expect(onePrimary()).toEqual([]);
  });

  it('data-design-ignore on an ancestor silences the rule there', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}<div data-design-ignore="contrast one-primary">${primary('Publish', '0 60 200 48')}</div></div>`;
    expect(onePrimary()).toEqual([]);
    document.body.innerHTML = `<div data-design-ignore="*">${primary('Save', '0 0 200 48')}${primary('Publish', '0 60 200 48')}</div>`;
    expect(onePrimary()).toEqual([]);
  });

  it('options.ignore skips a rule everywhere', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}${primary('Publish', '0 60 200 48')}</div>`;
    expect(auditDom(document, { ignore: ['one-primary'] }).filter((f) => f.rule === 'one-primary')).toEqual([]);
  });

  it('is self-contained: it still runs rebuilt from its source, as Playwright sends it', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}${primary('Publish', '0 60 200 48')}</div>`;
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const rebuilt = new Function(`return (${auditDom.toString()})`)() as typeof auditDom;
    expect(rebuilt().filter((f) => f.rule === 'one-primary')).toHaveLength(1);
  });

  it('every rule it can report is in DESIGN_RULES (one table for the overlay and shots)', () => {
    const source = readFileSync('src/runtime/design-audit.ts', 'utf8');
    const emitted = new Set([...source.matchAll(/add\('([a-z0-9-]+)'/g)].map((m) => m[1]!));
    expect([...emitted].sort()).toEqual(Object.keys(DESIGN_RULES).sort());
    for (const rule of Object.values(DESIGN_RULES)) expect(rule.fix.length).toBeGreaterThan(10);
  });
});

describe('Button marks its kind on the web', () => {
  it('renders data-kind', async () => {
    const { el, root } = await mount(
      <AppgenomeProvider brand={skeletonDesign()}>
        <Button label="Save" onPress={() => undefined} />
        <Button label="Cancel" kind="secondary" onPress={() => undefined} />
      </AppgenomeProvider>,
    );
    expect(el.querySelectorAll('[data-kind="primary"]')).toHaveLength(1);
    expect(el.querySelectorAll('[data-kind="secondary"]')).toHaveLength(1);
    root.unmount();
  });
});

describe('DesignCheck overlay', () => {
  it('shows a pill, opens a panel with the finding and its fix, outlines the element, closes on Escape', async () => {
    document.body.innerHTML = `<div id="app">${primary('Save', '0 0 200 48')}${primary('Publish', '0 200 200 48')}</div>`;
    const { el, root } = await mount(<DesignCheck delay={5} resolved={noTapTarget} />);
    await settle(120);
    const pill = Array.from(el.querySelectorAll('button')).find((b) => /error/.test(b.textContent ?? ''));
    expect(pill?.textContent).toContain('1 error');
    await act(async () => pill!.click());
    const panel = el.querySelector('[role="dialog"][aria-label="Design check"]');
    expect(panel).not.toBeNull();
    expect(panel!.textContent).toContain('More than one main action');
    expect(panel!.textContent).toContain("'Publish'");
    expect(panel!.textContent).toContain("Keep one high-emphasis action; give the others emphasis 'medium' or 'low'.");
    // Its own nodes are never audited.
    expect(el.querySelector('[data-design-check]')).not.toBeNull();
    const show = Array.from(panel!.querySelectorAll('button')).find((b) => b.textContent === 'Show');
    await act(async () => show!.click());
    const box = Array.from(el.querySelectorAll<HTMLElement>('[data-design-check][aria-hidden]')).find((n) => n.style.position === 'fixed');
    expect(box?.style.top).toBe('198px');
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(el.querySelector('[role="dialog"][aria-label="Design check"]')).toBeNull();
    root.unmount();
  });

  it('shows nothing on a clean screen', async () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}</div>`;
    const { el, root } = await mount(<DesignCheck delay={5} resolved={noTapTarget} />);
    await settle(120);
    expect(el.querySelector('[data-design-check]')).toBeNull();
    root.unmount();
  });

  it('renders nothing in production (__DEV__ false): the provider never starts it', async () => {
    expect(__DEV__).toBe(false);
    document.body.innerHTML = `<div>${primary('Save', '0 0 200 48')}${primary('Publish', '0 60 200 48')}</div>`;
    const { root } = await mount(
      <AppgenomeProvider brand={skeletonDesign()}>
        <Button label="Go" onPress={() => undefined} />
      </AppgenomeProvider>,
    );
    await settle(600);
    expect(document.querySelector('[data-design-check]')).toBeNull();
    root.unmount();
  });
});

describe('native: the tree registry', () => {
  it('reports once per set of labels when one screen has two main buttons (an error)', async () => {
    const warn = vi.fn();
    const registry = createDesignRegistry({ error: warn, delay: 1 });
    const screen = {};
    registry.add(screen, 'Save');
    const off = registry.add(screen, 'Publish');
    registry.add({}, 'Elsewhere');
    await new Promise((r) => setTimeout(r, 10));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("'Save', 'Publish'");
    expect(warn.mock.calls[0]![0]).toContain("give the others emphasis 'medium' or 'low'");
    off();
    registry.add(screen, 'Publish');
    await new Promise((r) => setTimeout(r, 10));
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('respects ignore', async () => {
    const warn = vi.fn();
    const registry = createDesignRegistry({ warn, error: warn, delay: 1, ignore: ['one-primary'] });
    registry.add(null, 'A');
    registry.add(null, 'B');
    await new Promise((r) => setTimeout(r, 10));
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('emphasis budget: distinct actions by emphasis', () => {
  const action = (label: string, emphasis: string, r: string, id = '') =>
    `<div role="button" data-kind="x" data-emphasis="${emphasis}"${id ? ` data-action="${id}"` : ''} aria-label="${label}" data-r="${r}" style="opacity:1"><span>${label}</span></div>`;
  const budget = resolveRules({ app: { rules: { 'tap-target': { level: 'off', reason: 'happy-dom has no real sizes' }, 'medium-budget': 'warn', 'one-primary': 'error' } } });
  const found = (rule: string) => auditDom(document, { rules: DESIGN_RULES, resolved: budget }).filter((f) => f.rule === rule);

  it('the same action repeated (one data-action) counts once', () => {
    document.body.innerHTML = `<div>${action('Join now', 'high', '0 0 200 48', 'join')}${action('Join today', 'high', '0 300 200 48', 'join')}</div>`;
    expect(found('one-primary')).toEqual([]);
  });

  it('two different high actions break one-primary', () => {
    document.body.innerHTML = `<div>${action('Join', 'high', '0 0 200 48', 'join')}${action('Delete', 'high', '0 300 200 48', 'delete')}</div>`;
    expect(found('one-primary')).toHaveLength(1);
  });

  it('three medium actions break medium-budget; two do not', () => {
    document.body.innerHTML = `<div>${action('Share', 'medium', '0 0 200 48')}${action('Save', 'medium', '0 60 200 48')}</div>`;
    expect(found('medium-budget')).toEqual([]);
    document.body.innerHTML = `<div>${action('Share', 'medium', '0 0 200 48')}${action('Save', 'medium', '0 60 200 48')}${action('Copy', 'medium', '0 120 200 48')}</div>`;
    const f = found('medium-budget');
    expect(f).toHaveLength(1);
    expect(f[0]!.message).toContain("'Copy'");
  });

  it('low actions never count', () => {
    document.body.innerHTML = `<div>${['A', 'B', 'C', 'D'].map((l, i) => action(l, 'low', `0 ${i * 60} 200 48`)).join('')}</div>`;
    expect(found('medium-budget')).toEqual([]);
    expect(found('one-primary')).toEqual([]);
  });

  it('Button marks emphasis, tone and action on the web', async () => {
    const { root } = await mount(
      <AppgenomeProvider brand={skeletonDesign()} designCheck={false}>
        <Button label="Join" action="join" emphasis="high" onPress={() => undefined} />
        <Button label="Cancel" kind="secondary" onPress={() => undefined} />
        <Button label="Remove" emphasis="low" tone="danger" onPress={() => undefined} />
      </AppgenomeProvider>,
    );
    const join = document.querySelector('[aria-label="Join"]')!;
    expect([join.getAttribute('data-emphasis'), join.getAttribute('data-tone'), join.getAttribute('data-action'), join.getAttribute('data-kind')]).toEqual(['high', 'brand', 'join', 'primary']);
    const cancel = document.querySelector('[aria-label="Cancel"]')!;
    expect([cancel.getAttribute('data-emphasis'), cancel.getAttribute('data-tone'), cancel.getAttribute('data-kind')]).toEqual(['medium', 'neutral', 'secondary']);
    const remove = document.querySelector('[aria-label="Remove"]')!;
    expect([remove.getAttribute('data-emphasis'), remove.getAttribute('data-tone'), remove.getAttribute('data-action')]).toEqual(['low', 'danger', 'Remove']);
    root.unmount();
  });

  it('native: counts distinct high and medium actions per screen', async () => {
    const say = vi.fn();
    const registry = createDesignRegistry({ warn: say, error: say, delay: 1 });
    const screen = {};
    registry.add(screen, 'Join now', 'high', 'join');
    registry.add(screen, 'Join today', 'high', 'join');
    registry.add(screen, 'A', 'medium');
    registry.add(screen, 'B', 'medium');
    await new Promise((r) => setTimeout(r, 10));
    expect(say).not.toHaveBeenCalled();
    registry.add(screen, 'C', 'medium');
    await new Promise((r) => setTimeout(r, 10));
    expect(say).toHaveBeenCalledTimes(1);
    expect(say.mock.calls[0]![0]).toContain('[medium-budget]');
  });
});

const ruleFindings = (id: string): DesignFinding[] => auditDom(document, { rules: DESIGN_RULES, resolved: noTapTarget }).filter((f) => f.rule === id);

describe('auditDom: layout and navigation patterns', () => {
  it('adjacent-primary: two main buttons side by side, not when far apart', () => {
    document.body.innerHTML = `<div>${primary('Save', '0 0 120 48')}${primary('Publish', '132 0 120 48')}</div>`;
    expect(ruleFindings('adjacent-primary')).toHaveLength(1);
    document.body.innerHTML = `<div>${primary('Save', '0 0 120 48')}${primary('Publish', '0 400 120 48')}</div>`;
    expect(ruleFindings('adjacent-primary')).toHaveLength(0);
  });

  it('stacked-banners: a banner straight under another', () => {
    document.body.innerHTML = `<div><div data-ag-block="banner" aria-label="Sale" style="opacity:1" data-r="0 0 300 80"><span>Sale</span></div><div data-ag-block="banner" aria-label="News" style="opacity:1" data-r="0 92 300 80"><span>News</span></div></div>`;
    expect(ruleFindings('stacked-banners')).toHaveLength(1);
    document.body.innerHTML = `<div><div data-ag-block="banner" style="opacity:1" data-r="0 0 300 80"><span>Sale</span></div><p style="opacity:1" data-r="0 92 300 200">Body</p><div data-ag-block="banner" style="opacity:1" data-r="0 400 300 80"><span>News</span></div></div>`;
    expect(ruleFindings('stacked-banners')).toHaveLength(0);
  });

  it('list-leading-gap: tiles that touch across rows', () => {
    const row = (y: number) => `<div data-ag-lead="row" style="opacity:1" data-r="0 ${y} 60 60"><div style="opacity:1" data-r="0 ${y} 60 60"><span>i</span></div></div>`;
    document.body.innerHTML = `<div>${row(0)}${row(60)}</div>`;
    expect(ruleFindings('list-leading-gap')).toHaveLength(1);
    const padded = (y: number) => `<div data-ag-lead="row" style="opacity:1" data-r="0 ${y} 60 68"><div style="opacity:1" data-r="0 ${y + 4} 60 60"><span>i</span></div></div>`;
    document.body.innerHTML = `<div>${padded(0)}${padded(68)}</div>`;
    expect(ruleFindings('list-leading-gap')).toHaveLength(0);
  });

  it('nav-current-marked: one current item per menu', () => {
    document.body.innerHTML = `<nav aria-label="Docs"><a href="#a" aria-current="page" style="opacity:1" data-r="0 0 100 40">A</a><a href="#b" aria-current="page" style="opacity:1" data-r="0 40 100 40">B</a></nav>`;
    expect(ruleFindings('nav-current-marked')).toHaveLength(1);
  });

  it('bar-actions-trailing: an action at the leading edge of the top bar', () => {
    document.body.innerHTML = `<div data-ag-bar="top" style="opacity:1" data-r="0 0 390 56"><div role="button" aria-label="Search" style="opacity:1" data-r="16 6 44 44"><span>S</span></div></div>`;
    expect(ruleFindings('bar-actions-trailing')).toHaveLength(1);
    document.body.innerHTML = `<div data-ag-bar="top" style="opacity:1" data-r="0 0 390 56"><div role="button" aria-label="Back" style="opacity:1" data-r="16 6 44 44"><span>B</span></div><div role="button" aria-label="Search" style="opacity:1" data-r="330 6 44 44"><span>S</span></div></div>`;
    expect(ruleFindings('bar-actions-trailing')).toHaveLength(0);
  });
});
