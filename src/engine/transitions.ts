import type { DesignPlatform } from './platform';
import type { Curve, MotionSystem } from './motion';

/**
 * How one screen gives way to the next (docs/architecture/engine-layers.md
 * L4b): chosen by how the two relate, not by the developer.
 *
 * - push: deeper into the same section (a list to its detail)
 * - back: out of a push
 * - tab: across top-level sections (no direction, so no travel)
 * - flow: into a task that takes over the screen (a workout, onboarding)
 * - flowClose: out of that task
 *
 * Platform idioms: iOS pushes from the trailing edge and presents flows from
 * the bottom (HIG navigation and modality); Android uses the Material 3
 * shared-axis X for pushes (a short slide with a fade) and fade-through for
 * tabs; the web keeps travel small (a page, not a card stack). A still brand
 * or reduce motion cuts.
 */
export type ScreenMove = 'push' | 'back' | 'tab' | 'flow' | 'flowClose';

export type ScreenTransition = {
  duration: number;
  curve: Curve;
  /** Where the incoming screen starts; it ends at opacity 1, no offset. Positive x = from the trailing edge. */
  from: { opacity: number; x: number; y: number };
};

/** Share of the push distance each platform travels: iOS the most (a card stack), the web the least. */
const TRAVEL: Readonly<Record<DesignPlatform, number>> = { ios: 1, android: 0.5, web: 0.25 };

export const screenTransition = (move: ScreenMove, platform: DesignPlatform | undefined, m: MotionSystem): ScreenTransition => {
  const push = m.roles.push;
  const cut = { duration: 0, curve: 'linear' as const, from: { opacity: 1, x: 0, y: 0 } };
  if (push.duration === 0) return cut;
  const travel = push.distance * TRAVEL[platform ?? 'web'];
  switch (move) {
    case 'push':
      return { duration: push.duration, curve: 'decelerate', from: { opacity: 0, x: travel, y: 0 } };
    case 'back':
      // Going back is quicker and comes from the other side (attention is leaving the detail).
      return { duration: m.roles.fade.duration, curve: 'decelerate', from: { opacity: 0, x: -travel / 2, y: 0 } };
    case 'tab':
      return { duration: m.roles.fade.duration, curve: 'standard', from: { opacity: 0, x: 0, y: 0 } };
    case 'flow':
      // A task rises over what was there (iOS sheet, Material full-screen dialog).
      return { duration: m.roles.overlayIn.duration, curve: 'decelerate', from: { opacity: 0, x: 0, y: Math.max(travel, m.roles.overlayIn.distance / 4) } };
    case 'flowClose':
      return { duration: m.roles.overlayOut.duration, curve: 'decelerate', from: { opacity: 0, x: 0, y: 0 } };
  }
};

/** Rules a transition keeps, checked with the motion rules. */
export const TRANSITION_RULES: readonly { id: string; title: string; source: string; check: (m: MotionSystem) => string | null }[] = [
  {
    id: 'back-quicker',
    title: 'Going back is never slower than going in',
    source: 'https://m3.material.io/styles/motion/transitions/applying-transitions',
    check: (m) => {
      const inn = screenTransition('push', 'ios', m).duration;
      const out = screenTransition('back', 'ios', m).duration;
      return out > inn ? `back ${out} ms, push ${inn} ms` : null;
    },
  },
  {
    id: 'tab-no-travel',
    title: 'Switching sections has no direction, so nothing slides',
    source: 'https://m3.material.io/styles/motion/transitions/transition-patterns',
    check: (m) => {
      const t = screenTransition('tab', 'android', m);
      return t.from.x !== 0 || t.from.y !== 0 ? `tab switch travels ${t.from.x}, ${t.from.y}` : null;
    },
  },
];
