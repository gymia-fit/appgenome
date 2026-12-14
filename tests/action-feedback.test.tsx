// @vitest-environment happy-dom
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { designSystem, intentFrom } from '../src/engine/design-rules';
import { derivePalette } from '../src/engine/color';
import { actionFeedback, BUSY_AFTER, BUSY_MIN, FEEDBACK_RULES } from '../src/engine/feedback';
import { vec } from '../src/engine/vector';
import { AppgenomeProvider, Button, createBrand } from '../src/ui';
import { mount, settle } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const system = (platform: 'ios' | 'android' | 'web', motion: { energy?: number; calm?: number } = { energy: 0.8 }) => {
  const intent = { ...intentFrom(vec(motion)), platform };
  return designSystem(intent, derivePalette('#2563eb', 'light', 0.3, { elevation: intent.elevation }));
};

describe('the engine designs what an action does while it runs', () => {
  it('every platform: no spinner for a quick action, and a shown spinner stays long enough to read', () => {
    for (const p of ['ios', 'android', 'web'] as const) {
      const f = system(p).ui.feedback;
      expect([f.busyAfter, f.busyMin]).toEqual([BUSY_AFTER, BUSY_MIN]);
      for (const r of FEEDBACK_RULES) expect(r.check(f), `${p} ${r.id}`).toBeNull();
    }
  });

  it('iOS says "no" with a shake; Android and the web do not shake', () => {
    expect(system('ios').ui.feedback.error.shake).not.toBeNull();
    expect(system('android').ui.feedback.error.shake).toBeNull();
    expect(system('web').ui.feedback.error.shake).toBeNull();
  });

  it('haptics where the platform has them, never on the web', () => {
    expect(system('ios').ui.feedback.success.haptic).toBe('success');
    expect(system('android').ui.feedback.error.haptic).toBe('error');
    expect(system('web').ui.feedback.success.haptic).toBeNull();
  });

  it('a still brand (and reduce motion) never moves and never buzzes', () => {
    const f = system('ios', { energy: 0.1, calm: 0.2 }).ui.feedback;
    expect(f.error.shake).toBeNull();
    expect(f.success.haptic).toBeNull();
  });

  it('the rules catch a spinner that flashes and a shake that alarms', () => {
    const m = system('ios').ui.motion;
    const bad = { ...actionFeedback('ios', m, true), busyAfter: 20, error: { haptic: null, shake: { distance: 40, cycles: 3, duration: 900 } } };
    expect(FEEDBACK_RULES.map((r) => r.check(bad))).toEqual([expect.any(String), expect.any(String)]);
  });
});

describe('Button runs a promise with the engine’s feedback', () => {
  const brand = createBrand({ name: 'Run', primary: '#2563eb' });
  const phaseOf = (el: HTMLElement) => el.querySelector('[data-action="save"]')!.getAttribute('data-phase');
  const press = async (el: HTMLElement) => {
    await act(async () => (el.querySelector('[data-action="save"]') as HTMLElement).click());
  };

  it('a resolved action shows done, then goes back to idle; a second press while it runs is ignored', async () => {
    let calls = 0;
    let finish: () => void = () => {};
    const onPress = () => {
      calls += 1;
      return new Promise<void>((r) => (finish = r));
    };
    const { el, root } = await mount(<AppgenomeProvider brand={brand}><Button label="Save" action="save" onPress={onPress} /></AppgenomeProvider>);
    await press(el);
    await press(el);
    expect(calls).toBe(1);
    expect(phaseOf(el)).toBe('running');
    await settle(BUSY_AFTER + 50);
    expect(phaseOf(el)).toBe('busy');
    await act(async () => finish());
    await settle(BUSY_MIN + 50);
    expect(phaseOf(el)).toBe('done');
    await settle(1000);
    expect(phaseOf(el)).toBe('idle');
    root.unmount();
  });

  it('a rejected action shows failed; a plain handler stays idle', async () => {
    const { el, root } = await mount(<AppgenomeProvider brand={brand}><Button label="Save" action="save" onPress={() => Promise.reject(new Error('offline'))} /></AppgenomeProvider>);
    await press(el);
    await settle(50);
    expect(phaseOf(el)).toBe('failed');
    root.unmount();
    let called = false;
    const plain = await mount(<AppgenomeProvider brand={brand}><Button label="Save" action="save" onPress={() => { called = true; }} /></AppgenomeProvider>);
    await press(plain.el);
    expect([called, phaseOf(plain.el)]).toEqual([true, 'idle']);
    plain.root.unmount();
  });
});
