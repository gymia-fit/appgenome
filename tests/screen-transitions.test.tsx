// @vitest-environment happy-dom
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { screenMoveOf } from '../src/archetypes/nav/current';
import { designSystem, intentFrom } from '../src/engine/design-rules';
import { derivePalette } from '../src/engine/color';
import { screenTransition, TRANSITION_RULES, type ScreenMove } from '../src/engine/transitions';
import { vec } from '../src/engine/vector';
import { NavProvider, useNav, type Nav } from '../src/runtime/router';
import { mount } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const motionOf = (platform: 'ios' | 'android' | 'web', motion: { energy?: number; calm?: number } = { energy: 0.7 }) => {
  const intent = { ...intentFrom(vec(motion)), platform };
  return designSystem(intent, derivePalette('#2563eb', 'light', 0.3, { elevation: intent.elevation })).ui.motion;
};

describe('the engine picks how one screen gives way to the next', () => {
  const moves: ScreenMove[] = ['push', 'back', 'tab', 'flow', 'flowClose'];

  it('iOS pushes from the trailing edge, back comes from the other side, tabs do not travel, a flow rises', () => {
    const m = motionOf('ios');
    expect(screenTransition('push', 'ios', m).from.x).toBeGreaterThan(0);
    expect(screenTransition('back', 'ios', m).from.x).toBeLessThan(0);
    expect(screenTransition('tab', 'ios', m).from).toEqual({ opacity: 0, x: 0, y: 0 });
    expect(screenTransition('flow', 'ios', m).from.y).toBeGreaterThan(0);
  });

  it('the web travels least, Android in between (a page, not a card stack)', () => {
    const [ios, android, web] = (['ios', 'android', 'web'] as const).map((p) => screenTransition('push', p, motionOf(p)).from.x);
    expect(ios).toBeGreaterThan(android!);
    expect(android).toBeGreaterThan(web!);
  });

  it('a still brand cuts every move', () => {
    const m = motionOf('ios', { energy: 0.1, calm: 0.2 });
    for (const move of moves) expect(screenTransition(move, 'ios', m).duration, move).toBe(0);
  });

  it('every platform keeps the transition rules', () => {
    for (const p of ['ios', 'android', 'web'] as const) for (const r of TRANSITION_RULES) expect(r.check(motionOf(p)), `${p} ${r.id}`).toBeNull();
  });

  it('going into a flow is a flow move whatever the stack did; leaving it closes the flow', () => {
    expect(screenMoveOf('push', true, false)).toBe('flow');
    expect(screenMoveOf('switch', true, false)).toBe('flow');
    expect(screenMoveOf('back', false, true)).toBe('flowClose');
    expect(screenMoveOf('switch', false, true)).toBe('flowClose');
    expect(screenMoveOf('push', false, false)).toBe('push');
    expect(screenMoveOf('back', false, false)).toBe('back');
    expect(screenMoveOf('switch', false, false)).toBe('tab');
  });
});

describe('the router says how the current screen was reached', () => {
  it('push, back and switch', async () => {
    let nav: Nav | null = null;
    const Probe = () => {
      nav = useNav();
      return null;
    };
    const { root } = await mount(
      <NavProvider initial="home">
        <Probe />
      </NavProvider>,
    );
    expect(nav!.move).toBe('switch');
    await act(async () => nav!.go('detail', { id: '1' }));
    expect([nav!.move, nav!.depth]).toEqual(['push', 2]);
    await act(async () => nav!.back());
    expect([nav!.move, nav!.depth]).toEqual(['back', 1]);
    await act(async () => nav!.switchTo('profile'));
    expect([nav!.move, nav!.route.intent]).toEqual(['switch', 'profile']);
    root.unmount();
  });
});

describe('the fitness app moves between screens with the engine’s transitions', () => {
  it('opens in place, pushes to a deeper screen, and goes back', async () => {
    const { AppRuntime } = await import('../src/domain/fitness/AppRuntime');
    const { fitnessCatalog } = await import('../src/domain/fitness');
    const { generateSpec } = await import('../src/engine/generate');
    const { settle } = await import('./render');
    const spec = generateSpec({ id: 'gym', name: 'Gym', primary: '#336699', vector: vec({ energy: 0.8 }), features: { classes: true } }, fitnessCatalog);
    const img = { uri: 'data:image/png;base64,' };
    const { el, root } = await mount(<AppRuntime spec={spec} logo={img} photo={img} />);
    await settle(200);
    const shown = () => el.querySelector<HTMLElement>('[data-testid="screen"]')!.dataset.transition;
    expect(shown()).toBe('open');
    const press = async (label: string) => {
      const target = el.querySelector<HTMLElement>(`[aria-label="${label}"]`);
      expect(target, label).not.toBeNull();
      await act(async () => target!.click());
      await settle(100);
    };
    await press('Profile');
    expect(shown()).toBe('push');
    await press('Back');
    expect(shown()).toBe('back');
    root.unmount();
  });
});
