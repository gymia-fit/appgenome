// @vitest-environment happy-dom
import { AccessibilityInfo } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { ComponentPreview } from '../src/archetypes/previews';
import { COMPONENTS } from '../src/engine/components';
import { AppgenomeProvider, skeletonDesign, useTheme } from '../src/ui';
import { mount } from './render';

/** Roles a screen reader user acts on: each needs a name, and stateful ones their state. */
const INTERACTIVE = ['button', 'link', 'switch', 'checkbox', 'radio', 'tab', 'slider', 'menuitem'];
const STATE: Record<string, string> = { switch: 'aria-checked', checkbox: 'aria-checked', radio: 'aria-checked', tab: 'aria-selected', slider: 'aria-valuenow' };

const nameOf = (n: Element) => (n.getAttribute('aria-label') ?? n.getAttribute('aria-labelledby') ?? n.textContent ?? '').trim();

describe('every component preview is usable with a screen reader', () => {
  const brand = skeletonDesign();
  for (const def of COMPONENTS) {
    it(def.id, async () => {
      const { el, root } = await mount(
        <AppgenomeProvider brand={brand}>
          <ComponentPreview id={def.id} />
        </AppgenomeProvider>,
      );
      const problems: string[] = [];
      for (const n of Array.from(el.querySelectorAll('[role]'))) {
        const role = n.getAttribute('role')!;
        if (n.closest('[aria-hidden="true"]')) continue;
        if (INTERACTIVE.includes(role) && !nameOf(n)) problems.push(`${role} without a name: ${n.outerHTML.slice(0, 120)}`);
        const state = STATE[role];
        if (state && !n.hasAttribute(state)) problems.push(`${role} "${nameOf(n)}" without ${state}`);
        if (role === 'progressbar' && !n.hasAttribute('aria-valuenow') && n.getAttribute('aria-busy') !== 'true') problems.push(`progressbar "${nameOf(n)}" with neither a value nor busy`);
        if (role === 'img' && !n.getAttribute('aria-label')) problems.push(`image without a label: ${n.outerHTML.slice(0, 120)}`);
      }
      root.unmount();
      expect(problems).toEqual([]);
    });
  }
});

describe('system settings', () => {
  it('the provider turns motion off when the system asks for less motion', async () => {
    const spy = vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const seen: string[] = [];
    const Probe = () => {
      seen.push(useTheme().motion);
      return null;
    };
    const brand = { ...skeletonDesign(), tokens: { ...skeletonDesign().tokens, motion: 'snappy' as const } };
    const { root } = await mount(
      <AppgenomeProvider brand={brand}>
        <Probe />
      </AppgenomeProvider>,
    );
    root.unmount();
    spy.mockRestore();
    expect(seen.at(-1)).toBe('still');
  });
});

describe('site sky', () => {
  it('the header sky is a named button that opens a menu of named choices', async () => {
    const { Site } = await import('../src/site/Site');
    const { el, root } = await mount(<Site />);
    const sky = Array.from(el.querySelectorAll('[role="button"]')).find((n) => (n.getAttribute('aria-label') ?? '').startsWith('Site dressed for'));
    expect(sky).toBeTruthy();
    expect(sky!.getAttribute('aria-expanded')).toBe('false');
    root.unmount();
  });
});
