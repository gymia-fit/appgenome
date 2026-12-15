import { contrastRatio } from '../src/engine/color';
// @vitest-environment happy-dom
import { act, useRef, useState, type ReactElement } from 'react';
import type { TextInput } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AppgenomeProvider,
  Badge,
  Button,
  Card,
  Checkbox,
  createBrand,
  Dialog,
  Exit,
  formatPrice,
  Grid,
  IconButton,
  LineChart,
  ListRow,
  Price,
  Select,
  Sheet,
  Shelf,
  skeletonDesign,
  Snackbar,
  TabBar,
  Tap,
  TextField,
  Txt,
  useSnackbar,
  useTheme,
  type Theme,
} from '../src/ui';
import { mount, settle } from './render';
import { themeFrom } from '../src/runtime/theme';
import { fitnessCatalog } from '../src/domain/fitness/catalog';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The layout, overlay and small-prop additions to the public API, checked in a DOM. */

const brand = skeletonDesign();
const inBrand = (ui: ReactElement, frame?: 'phone' | 'full') => (
  <AppgenomeProvider brand={brand} frame={frame}>
    {ui}
  </AppgenomeProvider>
);

let theme: Theme | null = null;
const ThemeProbe = () => {
  theme = useTheme();
  return null;
};

const labelled = (label: string): HTMLElement | undefined =>
  Array.from(document.body.querySelectorAll<HTMLElement>('[aria-label]')).find((n) => n.getAttribute('aria-label') === label);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('layout tokens', () => {
  it('phone, readable and maxContent come from the tokens and follow density', () => {
    const layout = (density: 'compact' | 'regular') => themeFrom(createBrand({ primary: '#2563eb', density }), fitnessCatalog).ui.layout;
    const r = layout('regular');
    const c = layout('compact');
    expect(r.phone).toBeGreaterThan(c.phone);
    expect(r.readable).toBeGreaterThan(r.phone);
    expect(r.maxContent).toBeGreaterThan(r.readable);
    expect(r.sheet).toBeGreaterThan(0);
    expect(r.sheet).toBeLessThan(1);
  });
});

describe('frame="phone" and overlays', () => {
  const SheetDemo = ({ withSelect = false }: { withSelect?: boolean }) => {
    const [open, setOpen] = useState(false);
    const [sort, setSort] = useState<'new' | 'low' | 'high'>('new');
    return (
      <>
        <Button label="Open filters" onPress={() => setOpen(true)} />
        <Sheet visible={open} title="Filters" onClose={() => setOpen(false)}>
          <Txt>Sheet body</Txt>
          {withSelect ? (
            <Select
              label="Sort"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'new', label: 'Newest' },
                { value: 'low', label: 'Price: low to high' },
                { value: 'high', label: 'Price: high to low' },
              ]}
            />
          ) : null}
        </Sheet>
      </>
    );
  };

  it('a sheet opens inside the provider frame, as a labelled modal dialog, and Escape closes it', async () => {
    const { el, root } = await mount(inBrand(<SheetDemo />, 'phone'));
    await act(async () => labelled('Open filters')!.click());
    await settle();
    const dialog = el.querySelector<HTMLElement>('[role="dialog"]');
    // In the app's own tree (the frame's host), not a portal on document.body.
    expect(dialog).not.toBeNull();
    expect(dialog!.getAttribute('aria-label')).toBe('Filters');
    expect(dialog!.getAttribute('aria-modal')).toBe('true');
    expect(dialog!.textContent).toContain('Sheet body');
    // Focus moved into the sheet.
    expect(dialog!.contains(document.activeElement)).toBe(true);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    await settle(600);
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    root.unmount();
  });

  it('a Select inside a sheet lists its options in place, never a sheet over the sheet', async () => {
    const { root } = await mount(inBrand(<SheetDemo withSelect />, 'phone'));
    await act(async () => labelled('Open filters')!.click());
    await settle();
    await act(async () => labelled('Sort: Newest')!.click());
    await settle();
    expect(document.body.querySelectorAll('[role="dialog"]').length).toBe(1);
    const option = labelled('Price: low to high');
    expect(option?.getAttribute('role')).toBe('radio');
    await act(async () => option!.click());
    await settle();
    expect(labelled('Sort: Price: low to high')).toBeTruthy();
    expect(labelled('Price: high to low')).toBeUndefined();
    root.unmount();
  });

  it('a dialog in the frame is an alert dialog with the library Cancel', async () => {
    const { el, root } = await mount(inBrand(<Dialog visible title="Delete list?" confirm="Delete" destructive onConfirm={() => undefined} onCancel={() => undefined} />, 'phone'));
    const dialog = el.querySelector('[role="alertdialog"]');
    expect(dialog?.getAttribute('aria-label')).toBe('Delete list?');
    expect(labelled('Cancel')).toBeTruthy();
    root.unmount();
  });

  it('without a frame the provider adds nothing around the app', async () => {
    const { el, root } = await mount(inBrand(<Txt>Bare</Txt>));
    // The provider's children are the text itself, as before.
    expect(el.firstElementChild?.textContent).toBe('Bare');
    expect(el.firstElementChild?.children.length).toBe(0);
    root.unmount();
  });
});

describe('TextField', () => {
  it('forwards its ref to the input and passes the input props through', async () => {
    let focus: (() => void) | null = null;
    const Demo = () => {
      const ref = useRef<TextInput>(null);
      focus = () => ref.current?.focus();
      return <TextField ref={ref} label="Title" value="" onChangeText={() => undefined} maxLength={12} secureTextEntry autoCapitalize="none" />;
    };
    const { el, root } = await mount(inBrand(<Demo />));
    const input = el.querySelector<HTMLInputElement>('input[aria-label="Title"]')!;
    expect(input.getAttribute('maxlength')).toBe('12');
    expect(input.getAttribute('type')).toBe('password');
    await act(async () => focus!());
    expect(document.activeElement).toBe(input);
    root.unmount();
  });

  it('several errors are a list; one error is a line', async () => {
    const { el, root } = await mount(inBrand(<TextField label="Reply" value="x" onChangeText={() => undefined} error={['The main colour is missing.', 'Calm should be a number between 0 and 1.']} />));
    const live = el.querySelector<HTMLElement>('[aria-live="polite"]')!;
    expect(live.textContent).toContain('The main colour is missing.');
    expect(live.textContent).toContain('Calm should be a number');
    expect(live.textContent).toContain('•');
    root.unmount();
    const one = await mount(inBrand(<TextField label="Reply" value="x" onChangeText={() => undefined} error="Too long" />));
    expect(one.el.querySelector('[aria-live="polite"]')?.textContent).toBe('Too long');
    one.root.unmount();
  });
});

describe('small props', () => {
  it('Checkbox labelHidden: the box alone, the label only read out', async () => {
    const { el, root } = await mount(inBrand(<Checkbox checked={false} label="Complete Buy stamps" labelHidden onChange={() => undefined} />));
    const box = el.querySelector('[role="checkbox"]')!;
    expect(box.getAttribute('aria-label')).toBe('Complete Buy stamps');
    expect(box.getAttribute('aria-checked')).toBe('false');
    expect(el.textContent).toBe('');
    root.unmount();
  });

  it('ListRow done strikes the title and reads as checked; accessibilityLabel overrides the name', async () => {
    const { el, root } = await mount(inBrand(<ListRow title="Buy stamps" subtitle="Done" done onPress={() => undefined} accessibilityLabel="Buy stamps, done today" />));
    const row = el.querySelector('[role="button"]')!;
    expect(row.getAttribute('aria-label')).toBe('Buy stamps, done today');
    expect(row.getAttribute('aria-checked')).toBe('true');
    const title = Array.from(el.querySelectorAll<HTMLElement>('div')).find((d) => d.textContent === 'Buy stamps' && d.children.length === 0)!;
    expect(title.style.textDecorationLine || title.style.textDecoration).toContain('line-through');
    root.unmount();
  });

  it('Tap pressed and IconButton selected are toggle buttons (aria-pressed)', async () => {
    const { el, root } = await mount(
      inBrand(
        <>
          <ThemeProbe />
          <Tap label="Bold" pressed onPress={() => undefined}>
            <Txt>B</Txt>
          </Tap>
          <IconButton icon="heart" label="Save" selected onPress={() => undefined} />
          <IconButton icon="heart" label="Share" onPress={() => undefined} />
        </>,
      ),
    );
    expect(labelled('Bold')?.getAttribute('aria-pressed')).toBe('true');
    const save = labelled('Save')!;
    expect(save.getAttribute('aria-pressed')).toBe('true');
    // On: the heart is filled.
    expect(save.querySelector('svg')?.getAttribute('fill')).toBe(theme!.colors.brandText);
    // A plain icon button is not a toggle.
    expect(labelled('Share')?.hasAttribute('aria-pressed')).toBe(false);
    root.unmount();
  });

  it('Badge tones take the status colours, as pairs that always read', async () => {
    const { el, root } = await mount(
      inBrand(
        <>
          <ThemeProbe />
          <Badge value="Delivered" tone="success" />
          <Badge value="Nearly" tone="warning" />
          <Badge value="Failed" tone="danger" />
        </>,
      ),
    );
    // react-native-web writes colours as rgba(r, g, b, 1.00).
    const rgba = (hex: string) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, 1.00)`;
    const html = el.innerHTML;
    const c = theme!.colors;
    const solid = theme!.genes.badge?.fill === 'solid';
    // Solid: the status colour with its own text colour; otherwise the status container with its own.
    // Never the status colour as text on another surface (a red "Over" on the sunken surface read 4.16:1).
    for (const [bg, fg] of solid
      ? [[c.success, c.onSuccess], [c.warning, c.onWarning], [c.danger, c.onDanger]]
      : [[c.successContainer, c.onSuccessContainer], [c.warningContainer, c.onWarningContainer], [c.dangerContainer, c.onDangerContainer]]) {
      expect(html).toContain(rgba(bg!));
      expect(html).toContain(rgba(fg!));
      expect(contrastRatio(fg!, bg!)).toBeGreaterThanOrEqual(4.5);
    }
    root.unmount();
  });

  it('a TabBar badge is drawn on the tab and read with its label', async () => {
    const { el, root } = await mount(
      inBrand(
        <TabBar
          items={[
            { id: 'home', label: 'Home', icon: 'home', active: true, onPress: () => undefined },
            { id: 'bag', label: 'Bag', icon: 'bag', active: false, onPress: () => undefined, badge: 2, badgeLabel: '2 items' },
          ]}
        />,
      ),
    );
    const bag = labelled('Bag, 2 items')!;
    expect(bag.getAttribute('role')).toBe('tab');
    expect(bag.textContent).toContain('2');
    expect(labelled('Home')).toBeTruthy();
    root.unmount();
  });
});

describe('motion and visual pieces', () => {
  it('Exit plays out, unmounts and reports it; showing again before then keeps it', async () => {
    let exited = 0;
    let setShow: (v: boolean) => void = () => undefined;
    const Demo = () => {
      const [show, set] = useState(true);
      setShow = set;
      return (
        <Exit show={show} onExited={() => (exited += 1)}>
          <Txt>Leaving row</Txt>
        </Exit>
      );
    };
    const { el, root } = await mount(inBrand(<Demo />));
    expect(el.textContent).toContain('Leaving row');
    await act(async () => setShow(false));
    await settle(800);
    expect(el.textContent).not.toContain('Leaving row');
    expect(exited).toBe(1);
    await act(async () => setShow(true));
    await settle();
    expect(el.textContent).toContain('Leaving row');
    root.unmount();
  });

  it('two line charts on a page have their own gradients, and a label makes one an image', async () => {
    const { el, root } = await mount(
      inBrand(
        <>
          <LineChart values={[1, 3, 2, 5]} accessibilityLabel="Done per day, up to 5" />
          <LineChart values={[2, 1, 4]} />
        </>,
      ),
    );
    const ids = Array.from(el.querySelectorAll('linearGradient')).map((g) => g.getAttribute('id'));
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(labelled('Done per day, up to 5')?.getAttribute('role')).toBe('img');
    root.unmount();
  });

  it('Grid makes rows of `columns`; with minItemWidth it fits columns to the width (a default under test)', async () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const { el, root } = await mount(inBrand(<Grid items={items} keyOf={(x) => x} columns={2} render={(x) => <Txt>{`item-${x}`}</Txt>} />));
    expect(el.textContent).toBe('item-aitem-bitem-citem-ditem-e');
    const row = Array.from(el.querySelectorAll<HTMLElement>('div')).find((d) => d.style.flexDirection === 'row');
    // Two items and nothing else in a full row.
    expect(row?.children.length).toBe(2);
    root.unmount();
    const fit = await mount(
      inBrand(
        <>
          <ThemeProbe />
          <Grid items={items} keyOf={(x) => x} minItemWidth={1} render={(x) => <Txt>{`cell-${x}`}</Txt>} />
        </>,
      ),
    );
    await settle(200);
    expect(fit.el.textContent).toContain('cell-e');
    fit.root.unmount();
  });

  it('Card media sits edge to edge above the content, clipped by the card', async () => {
    const { el, root } = await mount(
      inBrand(
        <Card media={<Txt>Picture</Txt>}>
          <Txt>Caption</Txt>
        </Card>,
      ),
    );
    const card = el.firstElementChild as HTMLElement;
    expect(card.style.overflowX || card.style.overflow).toContain('hidden');
    expect(parseFloat(card.style.paddingTop || '0')).toBe(0);
    expect(card.textContent).toBe('PictureCaption');
    root.unmount();
  });

  it('Price formats with Intl, strikes the old price and says it', async () => {
    expect(formatPrice(45, { locale: 'en-US' })).toBe('$45');
    expect(formatPrice(45, { locale: 'en-US', exact: true })).toBe('$45.00');
    expect(formatPrice(45.5, { currency: 'EUR', locale: 'de-DE' })).toBe('45,50 €');
    const { el, root } = await mount(inBrand(<Price amount={40} compareAt={50} locale="en-US" saving />));
    expect(labelled('$40, was $50')).toBeTruthy();
    const old = Array.from(el.querySelectorAll<HTMLElement>('div')).find((d) => d.textContent === '$50' && d.children.length === 0)!;
    expect(old.style.textDecorationLine || old.style.textDecoration).toContain('line-through');
    expect(el.textContent).toContain('Save 20%');
    root.unmount();
  });

  it('a Shelf renders its cards under test (a default width when layout reports none)', async () => {
    const { el, root } = await mount(inBrand(<Shelf title="Picks" items={['one', 'two']} keyOf={(x) => x} render={(x, size) => <Txt>{`${x}:${size.width > 0}`}</Txt>} />));
    await settle(200);
    expect(el.textContent).toContain('one:true');
    root.unmount();
  });
});

describe('strings', () => {
  it('the provider overrides the library words; the rest keep their defaults', async () => {
    const Demo = () => {
      const snack = useSnackbar();
      const shown = useRef(false);
      if (!shown.current) {
        shown.current = true;
        setTimeout(() => snack.show('Deleted', () => undefined));
      }
      return <Snackbar {...snack.props} />;
    };
    const { root } = await mount(
      <AppgenomeProvider brand={brand} strings={{ undo: 'Rückgängig' }}>
        <Demo />
        <Dialog visible title="Weg?" confirm="Löschen" onConfirm={() => undefined} onCancel={() => undefined} />
      </AppgenomeProvider>,
    );
    await settle();
    expect(labelled('Rückgängig')).toBeTruthy();
    expect(labelled('Cancel')).toBeTruthy();
    root.unmount();
  });
});

describe('ink on filled surfaces', () => {
  it('text and icons on an accent card use onAccent, never the page colours', async () => {
    const brand = createBrand({ name: 'Penny', primary: '#0f8b8d' });
    const { el, root } = await mount(
      <AppgenomeProvider brand={brand}>
        <Card tone="accent">
          <Txt variant="label">Total balance</Txt>
          <Txt variant="number">€8,351.31</Txt>
          <Txt muted>Across checking, savings and your credit card</Txt>
          <Price amount={8351.31} currency="EUR" exact size="lg" />
        </Card>
      </AppgenomeProvider>,
    );
    const on = brand.tokens.colors.onBrand.toLowerCase();
    const toHex = (c: string) => {
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
      return m ? `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : c.toLowerCase();
    };
    for (const text of ['Total balance', '€8,351.31', 'Across checking, savings and your credit card', formatPrice(8351.31, { currency: 'EUR', exact: true })]) {
      const node = Array.from(el.querySelectorAll('div,span')).find((n) => n.textContent === text && n.childElementCount === 0) as HTMLElement;
      expect(toHex(getComputedStyle(node).color), text).toBe(on);
    }
    act(() => root.unmount());
  });
});
