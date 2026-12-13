// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { actionPlacement, AppNav, useMainAction } from '../src/archetypes/nav/app-nav';
import { PLATFORMS } from '../src/engine/platform';
import { genomeFor, specFor } from '../src/engine/platform-spec';
import { createBrand } from '../src/library/brand';
import { AppgenomeProvider } from '../src/runtime/AppgenomeProvider';
import { mount } from './render';

const BRANDS = (['#2f6fdb', '#ff4d1a', '#699476', '#8b5cf6', '#0f766e'] as const).flatMap((primary, i) => [0, 1, 2].map((s) => createBrand({ name: `Brand ${i}${s}`, primary, seed: i * 31 + s })));
const TABS = [
  { id: 'today', label: 'Today', icon: 'home' as const },
  { id: 'lists', label: 'Lists', icon: 'list' as const },
];

/** A screen that puts the placed action where AppNav says: in its bar, or floating. */
const Screen = () => {
  const { inBar, floating, placement } = useMainAction();
  return (
    <>
      <div data-testid="bar" data-placement={placement}>{inBar}</div>
      <div data-testid="float">{floating}</div>
    </>
  );
};

const draw = async (platform: (typeof PLATFORMS)[number], brand = BRANDS[0]!) => {
  const { el } = await mount(
    <AppgenomeProvider brand={brand} platform={platform} designCheck={false}>
      <AppNav tabs={TABS} current="today" onPick={() => undefined} action={{ icon: 'plus', label: 'New task', onPress: () => undefined }}>
        <Screen />
      </AppNav>
    </AppgenomeProvider>,
  );
  const part = (id: string) => el.querySelector(`[data-testid="${id}"]`)!;
  return { el, bar: part('bar'), float: part('float') };
};

describe('AppNav: the platform shapes the frame', () => {
  it('iOS never floats the main action: every brand puts it in the top bar (HIG)', () => {
    for (const b of BRANDS) expect(actionPlacement(genomeFor(specFor(b, 'ios')), false), b.brand.name).toBe('bar');
  });

  it('Android floats it (M3 FAB) unless the brand’s genome sets it in place; a wide web window puts it atop the side menu', () => {
    const android = BRANDS.map((b) => actionPlacement(genomeFor(specFor(b, 'android')), false));
    expect(android).toContain('float');
    for (const b of BRANDS) expect(actionPlacement(genomeFor(specFor(b, 'web')), true)).toBe('menu');
  });

  it('draws the action where it is placed, and the tabs at the bottom on a phone', async () => {
    const ios = await draw('ios');
    expect(ios.bar.querySelector('[aria-label="New task"]')).not.toBeNull();
    expect(ios.float.textContent).toBe('');
    expect(ios.el.querySelectorAll('[role="tab"]').length).toBe(TABS.length);

    const floats = BRANDS.find((b) => actionPlacement(genomeFor(specFor(b, 'android')), false) === 'float')!;
    const android = await draw('android', floats);
    expect(android.float.querySelector('[aria-label="New task"]')).not.toBeNull();
    expect(android.bar.querySelector('[aria-label="New task"]')).toBeNull();
  });

  it('no action: nothing is placed anywhere', async () => {
    const { el } = await mount(
      <AppgenomeProvider brand={BRANDS[0]!} platform="android" designCheck={false}>
        <AppNav tabs={TABS} current="today" onPick={() => undefined}>
          <Screen />
        </AppNav>
      </AppgenomeProvider>,
    );
    expect(el.querySelector('[aria-label="New task"]')).toBeNull();
  });
});
