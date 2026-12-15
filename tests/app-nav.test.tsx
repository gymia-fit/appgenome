// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { actionPlacement, AppNav, useMainAction } from '../src/archetypes/nav/app-nav';
import { PLATFORMS } from '../src/engine/platform';
import { genomeFor, specFor } from '../src/engine/platform-spec';
import { createBrand } from '../src/library/brand';
import { AppgenomeProvider } from '../src/runtime/AppgenomeProvider';
import { barTone } from '../src/archetypes/ui/kit';
import { scrollbarCss } from '../src/archetypes/ui/scrollbar';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { themeFrom } from '../src/runtime/theme';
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

/** Every tree this file mounts, unmounted after each test so no timer (useMeasuredWidth's grace) outlives the DOM. */
const mounted: { unmount: () => void }[] = [];
const mountHere: typeof mount = async (ui) => {
  const out = await mount(ui);
  mounted.push(out.root);
  return out;
};
afterEach(() => {
  for (const root of mounted.splice(0)) root.unmount();
});

const draw = async (platform: (typeof PLATFORMS)[number], brand = BRANDS[0]!) => {
  const { el } = await mountHere(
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

  it('Android floats it (M3 FAB); a wide web window puts it atop the side menu', () => {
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
    const { el } = await mountHere(
      <AppgenomeProvider brand={BRANDS[0]!} platform="android" designCheck={false}>
        <AppNav tabs={TABS} current="today" onPick={() => undefined}>
          <Screen />
        </AppNav>
      </AppgenomeProvider>,
    );
    expect(el.querySelector('[aria-label="New task"]')).toBeNull();
  });
});

describe('strict chrome: what a top bar and a phone screen may show', () => {
  it('no top bar draws a filled accent button; iOS and Android bars hold plain glyphs only', () => {
    for (const p of ['ios', 'android', 'web'] as const) expect(barTone('accent', p)).toBe('tint');
    expect(barTone('filled', 'ios')).toBe('plain');
    expect(barTone('filled', 'android')).toBe('plain');
    expect(barTone('filled', 'web')).toBe('filled');
  });

  it('the placed main action in an iOS bar is a plain accent glyph, not a filled circle', async () => {
    const ios = await draw('ios');
    const button = ios.bar.querySelector('[aria-label="New task"]') as HTMLElement;
    const bg = getComputedStyle(button).backgroundColor;
    expect(bg === '' || bg === 'transparent' || /,\s*0(\.0+)?\)$/.test(bg), bg).toBe(true);
  });

  it('Android always floats the main action: no brand moves it into the top app bar', () => {
    for (const b of BRANDS) expect(actionPlacement(genomeFor(specFor(b, 'android')), false), b.brand.name).toBe('float');
  });

  it('a screen drawn for iOS or Android hides its scrollbar; only the web wears the brand’s', () => {
    for (const b of BRANDS.slice(0, 3)) {
      for (const p of ['ios', 'android'] as const) {
        const css = scrollbarCss(themeFrom(specFor(b, p), fitnessCatalog), 's1');
        expect(css).toContain('scrollbar-width: none');
        expect(css).not.toContain('scrollbar-color');
      }
      expect(scrollbarCss(themeFrom(specFor(b, 'web'), fitnessCatalog), 's1')).toContain('scrollbar-color');
    }
  });
});
