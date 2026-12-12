import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { COMPONENTS } from '../src/engine/components';
import { derivePalette } from '../src/engine/color';
import { designSystem, type DesignIntent } from '../src/engine/design-rules';
import { COMPONENT_MOTION, MOTION_RULES, type MotionRole } from '../src/engine/motion';
import { personalise } from '../src/engine/personalise';
import { checkReach, expectedSwitchTaps, reachOf, weightedReach } from '../src/engine/plan';
import type { AppSpec } from '../src/engine/spec';
import { systemFor } from '../src/engine/design-rules';

const apps: AppSpec[] = ['corner-gym', 'bloom-studio', 'iron-forge', 'apex-lab'].map((id) => JSON.parse(readFileSync(`src/apps/${id}.spec.json`, 'utf8')) as AppSpec);
const colors = derivePalette('#2563eb', 'light', 0.5, { elevation: 'tone' });
const base: DesignIntent = { density: 'regular', shape: 'soft', elevation: 'tone', typeRatio: 1.2, motion: 'snappy' };
const sys = (change: Partial<DesignIntent> = {}, proportion = 1) => designSystem({ ...base, ...change }, colors, undefined, proportion);
const ROLES: MotionRole[] = ['press', 'toggle', 'select', 'enter', 'exit', 'expand', 'fill', 'overlayIn', 'overlayOut', 'push', 'fade', 'pulse'];

describe('motion: every entity moves, derived from tokens', () => {
  it('every genome component has its animation roles', () => {
    for (const c of COMPONENTS) {
      const roles = COMPONENT_MOTION[c.id];
      expect(roles?.length, c.id).toBeGreaterThan(0);
      for (const r of roles ?? []) expect(ROLES).toContain(r);
    }
  });

  it('every intent combination keeps every motion rule', () => {
    for (const density of ['compact', 'regular', 'airy'] as const)
      for (const shape of ['sharp', 'soft', 'round'] as const)
        for (const motion of ['snappy', 'gentle', 'still'] as const)
          for (const p of [0.9, 1, 1.12]) {
            const m = sys({ density, shape, motion }, p).ui.motion;
            for (const r of MOTION_RULES) expect(r.check(m), `${density} ${shape} ${motion} ${p} ${r.id}`).toBeNull();
          }
  });

  it('one source: transition, spring, press scale and skeleton pulse come from the motion system', () => {
    const s = sys();
    expect(s.ui.transition.push).toBe(s.ui.motion.roles.push.duration);
    expect(s.ui.transition.fade).toBe(s.ui.motion.roles.fade.duration);
    expect(s.ui.spring).toEqual(s.ui.motion.spring);
    expect(s.ui.pressedScale).toBe(s.ui.motion.pressScale);
    expect(s.ui.skeleton.pulse).toBe(s.ui.motion.roles.pulse.duration);
    expect(s.motion.short).toBe(s.ui.motion.roles.toggle.duration);
  });

  it('a token change moves everything related: airier spacing enters slower and staggers longer', () => {
    const compact = sys({ density: 'compact' }).ui.motion;
    const airy = sys({ density: 'airy' }).ui.motion;
    expect(airy.roles.enter.distance).toBeGreaterThan(compact.roles.enter.distance);
    expect(airy.roles.enter.duration).toBeGreaterThan(compact.roles.enter.duration);
    expect(airy.stagger).toBeGreaterThan(compact.stagger);
    expect(airy.roles.push.duration).toBeGreaterThanOrEqual(compact.roles.push.duration);
  });

  it('a larger spacing scale travels further and takes longer (small gaps may stay on the same 4 pt step)', () => {
    const small = sys({ density: 'airy' }, 0.9).ui.motion.roles.push;
    const large = sys({ density: 'airy' }, 1.12).ui.motion.roles.push;
    expect(large.distance).toBeGreaterThan(small.distance);
    expect(large.duration).toBeGreaterThanOrEqual(small.duration);
  });

  it('shape sets the character: round springs and presses deeper, sharp never bounces', () => {
    const round = sys({ shape: 'round' }).ui.motion;
    const sharp = sys({ shape: 'sharp' }).ui.motion;
    expect(round.spring.bounciness).toBeGreaterThan(0);
    expect(sharp.spring.bounciness).toBe(0);
    expect(round.pressScale).toBeLessThan(sharp.pressScale);
  });

  it('a gentle brand is slower in every role; a still brand and reduce motion do not move', () => {
    const snappy = sys().ui.motion.roles;
    const gentle = sys({ motion: 'gentle' }).ui.motion.roles;
    for (const r of ROLES) expect(gentle[r].duration, r).toBeGreaterThan(snappy[r].duration);
    for (const r of ROLES) expect(sys({ motion: 'still' }).ui.motion.roles[r].duration, r).toBe(0);
    const reduced = personalise(apps[2]!, { reduceMotion: true });
    for (const r of ROLES) expect(systemFor(reduced.tokens).ui.motion.roles[r].duration, r).toBe(0);
  });
});

describe('priority reach', () => {
  it('the three most important sections are one tap from home in every app', () => {
    for (const spec of apps) {
      expect(checkReach(spec, fitnessCatalog), spec.brand.id).toEqual([]);
      const top = reachOf(spec, fitnessCatalog).slice(0, 3);
      for (const r of top) expect(r.fromHome, `${spec.brand.id} ${r.intent}`).toBe(1);
    }
  });

  it('moving the most important section behind More is an error', () => {
    const iron = structuredClone(apps.find((a) => a.navigation.archetype === 'tabs.more')!);
    const top = reachOf(iron, fitnessCatalog)[0]!.intent;
    iron.navigation.destinations = [...iron.navigation.destinations.filter((d) => d !== top), top];
    iron.screens.home!.blocks = iron.screens.home!.blocks.filter((b) => {
      const def = fitnessCatalog.screens.find((s) => s.id === iron.screens.home!.archetype)?.blocks?.find((x) => x.id === b);
      return !(def?.emits ?? []).includes(top);
    });
    expect(checkReach(iron, fitnessCatalog).map((i) => i.code)).toContain('reach.top');
  });

  it('switch cost comes from how a navigation works', () => {
    expect(expectedSwitchTaps({}, 5)).toBe(1);
    expect(expectedSwitchTaps({ visibleSlots: 4 }, 8)).toBe(1.5);
    expect(expectedSwitchTaps({ viaHome: true }, 8)).toBeCloseTo(15 / 8);
  });

  it('weighted reach stays near one tap', () => {
    for (const spec of apps) expect(weightedReach(spec, fitnessCatalog), spec.brand.id).toBeLessThan(2);
  });
});
