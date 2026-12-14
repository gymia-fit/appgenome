// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { Animated, Text } from 'react-native';
import { Enter, FirstPaint } from '../src/archetypes/ui/motion';
import { designSystem, intentFrom } from '../src/engine/design-rules';
import { derivePalette } from '../src/engine/color';
import { GESTURE_RULES } from '../src/engine/gesture';
import { vec } from '../src/engine/vector';
import { AppgenomeProvider, createBrand } from '../src/ui';
import { mount } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const gestureOf = (platform: 'ios' | 'android' | 'web') => {
  const intent = { ...intentFrom(vec({ energy: 0.7 })), platform };
  return designSystem(intent, derivePalette('#2563eb', 'light', 0.3, { elevation: intent.elevation })).ui.gesture;
};

describe('the engine reads touch the way each platform does', () => {
  it('Android: 8 px slop and a 400 ms long press; iOS: 10 px and 500 ms', () => {
    expect([gestureOf('android').slop, gestureOf('android').longPress]).toEqual([8, 400]);
    expect([gestureOf('ios').slop, gestureOf('ios').longPress]).toEqual([10, 500]);
  });

  it('every platform keeps the gesture rules', () => {
    for (const p of ['ios', 'android', 'web'] as const) for (const r of GESTURE_RULES) expect(r.check(gestureOf(p)), `${p} ${r.id}`).toBeNull();
  });

  it('the rules catch a swipe that commits as soon as it drags, and a long press that never comes', () => {
    const g = gestureOf('ios');
    expect(GESTURE_RULES.map((r) => r.check({ ...g, commit: g.slop, longPress: 2000 }))).toEqual([expect.any(String), expect.any(String)]);
  });
});

describe('content arriving', () => {
  const brand = createBrand({ name: 'Arrive', primary: '#2563eb', motion: 'gentle' });
  const item = (
    <Enter>
      <Text>Hello</Text>
    </Enter>
  );

  it('is simply in place on the first screen the app paints, and animates in after that', async () => {
    const timing = vi.spyOn(Animated, 'timing');
    const first = await mount(
      <AppgenomeProvider brand={brand}>
        <FirstPaint.Provider value={true}>{item}</FirstPaint.Provider>
      </AppgenomeProvider>,
    );
    expect(timing).not.toHaveBeenCalled();
    first.root.unmount();
    const later = await mount(<AppgenomeProvider brand={brand}>{item}</AppgenomeProvider>);
    expect(timing).toHaveBeenCalled();
    later.root.unmount();
    timing.mockRestore();
  });
});
