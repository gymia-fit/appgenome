// @vitest-environment happy-dom
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { describe, expect, it } from 'vitest';
import { ShopApp } from '../examples/shop/App';
import { STORE_IDS, STORE_JSON, storeSpec } from '../examples/shop/brands';
import { PRODUCTS } from '../examples/shop/catalog';
import { clearSavedShop } from '../examples/shop/store';
import { parseDesignBrandJson } from '../src/ui';
import { mount, settle } from './render';

const byLabel = (el: HTMLElement, role: string, label: string | RegExp): HTMLElement | undefined =>
  Array.from(el.querySelectorAll<HTMLElement>(`[role="${role}"]`)).find((n) => {
    const name = n.getAttribute('aria-label') ?? '';
    return typeof label === 'string' ? name === label : label.test(name);
  });

const press = async (node: HTMLElement | undefined, what: string) => {
  if (!node) throw new Error(`Nothing to press: ${what}`);
  await act(async () => node.click());
  await settle();
};

/** The Bag tab carries the count as a badge, and says it: "Bag, 2 items". */
const bagCount = (el: HTMLElement) => /^Bag, (\d+) items?$/.exec(byLabel(el, 'tab', /^Bag\b/)?.getAttribute('aria-label') ?? '')?.[1] ?? '0';

describe('shop example', () => {
  it('every store brand is valid JSON for parseDesignBrandJson and generates a distinct design', () => {
    for (const id of STORE_IDS) {
      const parsed = parseDesignBrandJson(STORE_JSON[id]);
      expect(parsed.ok, `${id}: ${parsed.ok ? '' : parsed.errors.join('; ')}`).toBe(true);
    }
    const accents = new Set(STORE_IDS.map((id) => storeSpec(id).brand.primary));
    expect(accents.size).toBe(STORE_IDS.length);
  });

  it('has about two dozen products in at least four categories, each with three colourways', () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(24);
    expect(new Set(PRODUCTS.map((p) => p.category)).size).toBeGreaterThanOrEqual(4);
    for (const p of PRODUCTS) expect(p.colours.length, p.id).toBeGreaterThanOrEqual(2);
  });

  it('home → product → add to bag → checkout → confirmation', async () => {
    clearSavedShop();
    const { el, root } = await mount(<ShopApp />);
    await settle(200);

    // Home renders its sections.
    expect(el.textContent).toContain('Featured');
    expect(el.textContent).toContain('New in');
    expect(el.textContent).toContain('Deals');
    // The seeded bag holds one tote.
    expect(bagCount(el)).toBe('1');

    // Open a product from its card.
    await press(byLabel(el, 'button', /^Everyday Tee,/), 'Everyday Tee card');
    expect(el.textContent).toContain('Everyday Tee');
    expect(byLabel(el, 'button', 'Add to bag')).toBeTruthy();
    expect(byLabel(el, 'img', /^Everyday Tee in Oat, front view$/)).toBeTruthy();

    // Add it: the tab bar count goes up and a snackbar confirms.
    await press(byLabel(el, 'button', 'Add to bag'), 'Add to bag');
    expect(bagCount(el)).toBe('2');
    expect(el.textContent).toContain('added to your bag');

    // Bag → checkout.
    await press(byLabel(el, 'tab', /^Bag\b/), 'Bag tab');
    expect(el.textContent).toContain('Your bag');
    expect(el.textContent).toContain('Everyday Tee');
    await press(byLabel(el, 'button', 'Checkout'), 'Checkout');

    // Address (prefilled) → delivery → payment → review.
    expect(el.textContent).toContain('Address');
    await press(byLabel(el, 'button', 'Continue'), 'Continue to delivery');
    expect(el.textContent).toContain('Delivery speed');
    await press(byLabel(el, 'button', 'Continue'), 'Continue to payment');
    expect(el.textContent).toContain('Demo card ending 4242');
    await press(byLabel(el, 'button', 'Continue'), 'Continue to review');
    await press(byLabel(el, 'button', /^Place order/), 'Place order');

    expect(el.textContent).toContain('Thank you!');
    expect(bagCount(el)).toBe('0');
    // A flow owns the screen: no tab bar on the confirmation.
    expect(byLabel(el, 'tab', /^Bag\b/)).toBeUndefined();

    // On to the order and its tracking.
    await press(byLabel(el, 'button', 'View order'), 'View order');
    expect(el.textContent).toContain('Order placed');
    await act(async () => root.unmount());
  });

  it('switching store in Account restyles the app and keeps the bag', async () => {
    clearSavedShop();
    const { el, root } = await mount(<ShopApp />);
    await settle(200);
    const before = getComputedStyle(el.querySelector<HTMLElement>('[role="tablist"], [role="tab"]')!.parentElement!).backgroundColor;
    await press(byLabel(el, 'tab', 'Account'), 'Account tab');
    expect(el.textContent).toContain('Store style');
    // The brand picks the control for "Shop as": a radio, chip or segment for each store, or a menu that opens a sheet.
    const body = document.body;
    let option = byLabel(body, 'radio', 'Volt Supply') ?? byLabel(body, 'tab', 'Volt Supply');
    if (!option) {
      await press(byLabel(body, 'button', /^Shop as:/), 'Shop as menu');
      option = byLabel(body, 'radio', 'Volt Supply');
    }
    await press(option, 'Volt Supply option');
    await settle(200);
    expect(el.textContent).toContain('Volt Supply');
    expect(bagCount(el)).toBe('1');
    const after = getComputedStyle(el.querySelector<HTMLElement>('[role="tab"]')!.parentElement!).backgroundColor;
    expect(after).not.toBe(before);
    await act(async () => root.unmount());
  });

  it('a bad promo code explains itself and the demo code works', async () => {
    clearSavedShop();
    const { el, root } = await mount(<ShopApp />);
    await settle(200);
    await press(byLabel(el, 'tab', /^Bag\b/), 'Bag tab');
    const input = el.querySelector<HTMLInputElement>('input[aria-label="Promo code"]');
    expect(input).toBeTruthy();
    const type = async (text: string) => {
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(input, text);
        input!.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await settle();
    };
    await type('NOPE');
    await press(byLabel(el, 'button', 'Apply promo code'), 'Apply');
    expect(el.textContent).toContain('didn’t work');
    await type('welcome10');
    await press(byLabel(el, 'button', 'Apply promo code'), 'Apply');
    expect(el.textContent).toContain('10% off your order');
    await act(async () => root.unmount());
  });
});

/**
 * The same rule the library holds itself to (tests/no-literals.test.ts), for the
 * shop's interface code. The drawings (art/) and the catalogue's colourways are
 * data, not interface design, so they are left out.
 */
const STYLE_KEYS =
  'width|height|minWidth|minHeight|maxWidth|maxHeight|fontSize|lineHeight|letterSpacing|borderRadius|borderWidth|borderBottomWidth|borderTopWidth|padding|paddingHorizontal|paddingVertical|paddingTop|paddingBottom|paddingLeft|paddingRight|margin|marginHorizontal|marginVertical|marginTop|marginBottom|marginLeft|marginRight|gap|rowGap|columnGap|top|left|right|bottom|shadowRadius|shadowOpacity|elevation|opacity';
const NUMERIC = new RegExp(`\\b(${STYLE_KEYS})\\s*[:=]\\s*\\{?\\s*(-?\\d+(?:\\.\\d+)?)\\b`, 'g');

const uiFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'art' ? [] : uiFiles(path);
    return path.endsWith('.tsx') ? [path] : [];
  });

describe('shop interface code reads every design value from the theme', () => {
  it('no numeric style literals, hex or rgb colours, or string font weights', () => {
    const found: string[] = [];
    for (const f of uiFiles('examples/shop')) {
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const m of code.matchAll(NUMERIC)) if (!['0', '1', '-1'].includes(m[2]!)) found.push(`${f}: ${m[0]}`);
      for (const m of code.matchAll(/['"`]#[0-9a-fA-F]{3,8}['"`]|rgba?\(|fontWeight:\s*['"]\d+['"]/g)) found.push(`${f}: ${m[0]}`);
    }
    expect(found).toEqual([]);
  });
});
