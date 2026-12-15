// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { catalog } from '../examples/minimal/catalog.generated';
import { generateSpec } from '../src/engine/generate';
import { vec } from '../src/engine/vector';
import { AppgenomeProvider, Button, useAction } from '../src/ui';
import { mount } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const spec = generateSpec({ id: 'kiosk', name: 'Kiosk Kids', primary: '#ff7a00', vector: vec({ energy: 0.9, playfulness: 0.9, density: 0.8 }), features: {} }, catalog);

const Order = () => (
  <>
    <Button label="Place order" {...useAction('order', 'place-order')} onPress={() => undefined} />
    <Button label="Cancel" {...useAction('order', 'cancel-order')} onPress={() => undefined} />
    <Button label="Gift card" {...useAction('order', 'gift-card')} onPress={() => undefined} />
    <Button label="About us" {...useAction('about', 'contact')} onPress={() => undefined} />
  </>
);

describe('useAction: the screen takes each action rank from the spec', () => {
  it('draws the ranks the engine chose; undeclared = low; no declared actions = the button default', async () => {
    const { root } = await mount(
      <AppgenomeProvider brand={spec} catalog={catalog} designCheck={false}>
        <Order />
      </AppgenomeProvider>,
    );
    const mark = (label: string) => {
      const el = document.querySelector(`[aria-label="${label}"]`)!;
      return [el.getAttribute('data-emphasis'), el.getAttribute('data-tone'), el.getAttribute('data-action')];
    };
    expect(mark('Place order')).toEqual(['high', 'brand', 'place-order']);
    expect(mark('Cancel')).toEqual(['low', 'neutral', 'cancel-order']);
    expect(mark('Gift card')).toEqual(['low', 'brand', 'gift-card']);
    expect(mark('About us')).toEqual(['high', 'brand', 'contact']);
    root.unmount();
  });
});
