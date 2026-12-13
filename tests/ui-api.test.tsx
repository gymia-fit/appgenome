// @vitest-environment happy-dom
import { Star } from 'lucide-react-native';
import { act, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { AppgenomeProvider, BackButton, Brandmark, Fab, Icon, Page, Rating, skeletonDesign, Snackbar, TopBar, Txt, useTheme, type IconName } from '../src/ui';
import { mount } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The public API's newer promises, checked in a DOM (react-native-web under happy-dom). */

const brand = skeletonDesign();
const inBrand = (ui: ReactElement, logo?: { uri: string }) => (
  <AppgenomeProvider brand={brand} logo={logo}>
    {ui}
  </AppgenomeProvider>
);

/** The accent colour the brand draws with, read through the theme like a component would. */
let accent = '';
const AccentProbe = () => {
  accent = useTheme().colors.accent;
  return null;
};

describe('Rating', () => {
  const draw = async (value: number) => {
    const { el, root } = await mount(
      inBrand(
        <>
          <AccentProbe />
          <Rating value={value} label="Rating" />
        </>,
      ),
    );
    const filled = Array.from(el.querySelectorAll('svg')).filter((s) => s.getAttribute('fill') === accent);
    // A partly filled glyph is a filled one clipped to a share of the width.
    const clipped = filled.filter((s) => (s.parentElement as HTMLElement | null)?.style.overflowX === 'hidden');
    const widths = clipped.map((s) => (s.parentElement as HTMLElement).style.width);
    root.unmount();
    return { full: filled.length - clipped.length, partial: widths };
  };

  it('4.5 draws four full glyphs and one half, without rounding', async () => {
    expect(await draw(4.5)).toEqual({ full: 4, partial: ['50%'] });
  });

  it('0 draws none filled', async () => {
    expect(await draw(0)).toEqual({ full: 0, partial: [] });
  });
});

describe('Icon', () => {
  it('names are typed, and a lucide component draws like a built-in', async () => {
    const good: IconName = 'settings';
    // @ts-expect-error not a built-in icon name
    const bad: IconName = 'not-an-icon';
    expect([good, bad]).toHaveLength(2);
    const { el, root } = await mount(inBrand(<Icon name={Star} size="md" />));
    const svg = el.querySelector('svg');
    expect(svg?.getAttribute('class')).toContain('lucide-star');
    // The brand's line ends, like every built-in glyph.
    expect(svg?.getAttribute('stroke-linecap')).toBe('round');
    root.unmount();
  });

  it('an unknown name from data still draws something', async () => {
    const { el, root } = await mount(inBrand(<Icon name={'nope' as IconName} />));
    expect(el.querySelector('svg')).not.toBeNull();
    root.unmount();
  });
});

describe('Brandmark and TopBar', () => {
  it('without a logo the brandmark draws a monogram, not an empty image', async () => {
    const { el, root } = await mount(inBrand(<Brandmark name="Harbour Tasks" />));
    expect(el.querySelector('img')).toBeNull();
    expect(Array.from(el.querySelectorAll('[aria-label]')).some((n) => n.getAttribute('aria-label')?.endsWith(' logo'))).toBe(false);
    expect(el.textContent).toContain('H');
    expect(el.textContent).toContain('Harbour Tasks');
    root.unmount();
  });

  it('with a logo it draws the image', async () => {
    const { el, root } = await mount(inBrand(<Brandmark />, { uri: 'https://example.com/logo.png' }));
    expect(Array.from(el.querySelectorAll('[aria-label]')).some((n) => n.getAttribute('aria-label') === `${brand.brand.name} logo`)).toBe(true);
    root.unmount();
  });

  it('a top bar title is a header', async () => {
    const { el, root } = await mount(inBrand(<TopBar title="Shoes" />));
    const heading = el.querySelector('[role="heading"]');
    expect(heading?.textContent).toBe('Shoes');
    root.unmount();
  });
});

describe('BackButton', () => {
  it('works outside AppRuntime: it only calls onPress', async () => {
    let backs = 0;
    const { el, root } = await mount(inBrand(<BackButton label="Lists" onPress={() => (backs += 1)} />));
    const button = el.querySelector('[role="button"]') as HTMLElement;
    expect(button.getAttribute('aria-label')).toBe('Lists');
    await act(async () => button.click());
    expect(backs).toBe(1);
    root.unmount();
  });
});

describe('Page floating layer', () => {
  it('stacks footer, then snackbar, then fab: the fab sits above the snackbar', async () => {
    const { el, root } = await mount(
      inBrand(
        <Page
          footer={<Txt>Footer bar</Txt>}
          snackbar={<Snackbar message="Saved" onDismiss={() => undefined} />}
          fab={<Fab icon="plus" label="New task" onPress={() => undefined} />}
        >
          <Txt>Content</Txt>
        </Page>,
      ),
    );
    const fab = el.querySelector('[aria-label="New task"]')!;
    const snack = Array.from(el.querySelectorAll('div')).find((d) => d.textContent === 'Saved' && d.children.length === 0)!;
    const footer = Array.from(el.querySelectorAll('div')).find((d) => d.textContent === 'Footer bar' && d.children.length === 0)!;
    expect(fab).toBeTruthy();
    expect(snack).toBeTruthy();
    // One column: the fab comes before the snackbar, so it is drawn above it, never under it.
    expect(fab.compareDocumentPosition(snack) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // In Page's stack the snackbar is not pinned on its own.
    let absolute = false;
    for (let n = snack.parentElement; n && !n.contains(fab); n = n.parentElement) if (n.style.position === 'absolute') absolute = true;
    expect(absolute).toBe(false);
    // The footer is outside the floating column, after the content.
    expect(snack.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    root.unmount();
  });

  it('a pinned snackbar can be raised by an offset', async () => {
    const { el, root } = await mount(inBrand(<Snackbar message="Moved" offset={40} onDismiss={() => undefined} />));
    const box = el.querySelector('[aria-live="polite"]') as HTMLElement;
    expect(box.style.position).toBe('absolute');
    expect(parseFloat(box.style.bottom)).toBeGreaterThan(40);
    root.unmount();
  });
});
