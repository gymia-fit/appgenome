import type { DesignPlatform } from './platform';
import type { MotionSystem } from './motion';

/**
 * What an action does while it runs and after (docs/architecture/engine-layers.md
 * L4b): the part of the design a mock leaves out and a developer used to guess.
 * The developer only returns a promise from `onPress`; the engine decides how
 * busy, done and failed look, feel and sound for the brand and the platform.
 *
 * Sources: Nielsen's response-time limits (under 0.1 s feels instant, so no
 * spinner; past about a second attention wanders, so show progress), the
 * "delay then minimum" spinner pattern (no flash for fast actions, no flicker
 * when one shows), Apple HIG feedback (success and error haptics; the shake
 * that says "no"), Material 3 (a state change, not a shake, on Android).
 */
export type ActionFeedback = {
  /** The spinner shows only if the action is still running after this many ms. */
  busyAfter: number;
  /** Once shown, the spinner stays at least this long, so it never flickers. */
  busyMin: number;
  success: {
    /** A check in the button, in place of the label, for `hold` ms. */
    hold: number;
    haptic: 'success' | null;
  };
  error: {
    haptic: 'error' | null;
    /** The button's content shakes "no" (iOS idiom); null = no movement. */
    shake: { distance: number; cycles: number; duration: number } | null;
  };
};

/** Under this a response feels instant (Nielsen): no spinner. */
export const BUSY_AFTER = 300;
/** A spinner shown for less than this reads as a flicker. */
export const BUSY_MIN = 500;
/** Long enough to see the check, short enough not to block the next tap. */
export const SUCCESS_HOLD = 900;
/** Back and forth this many times: one "no", not a vibration. */
export const SHAKE_CYCLES = 3;

export const actionFeedback = (platform: DesignPlatform | undefined, m: MotionSystem, haptics: boolean): ActionFeedback => {
  const still = m.spring.speed === 0;
  return {
    busyAfter: BUSY_AFTER,
    busyMin: BUSY_MIN,
    success: { hold: SUCCESS_HOLD, haptic: haptics ? 'success' : null },
    error: {
      haptic: haptics ? 'error' : null,
      // The shake is the iOS way to say "no"; Material marks the state instead. A still brand (or reduce motion) never moves.
      shake: platform === 'ios' && !still ? { distance: m.nudge * 2, cycles: SHAKE_CYCLES, duration: m.roles.select.duration * 2 } : null,
    },
  };
};

/** Rules an action's feedback keeps, checked with the motion rules. */
export const FEEDBACK_RULES: readonly { id: string; title: string; source: string; check: (f: ActionFeedback) => string | null }[] = [
  {
    id: 'busy-delay',
    title: 'A quick action shows no spinner; a shown spinner stays long enough to read',
    source: 'https://www.nngroup.com/articles/response-times-3-important-limits/',
    check: (f) => (f.busyAfter < 100 || f.busyAfter > 1000 ? `spinner after ${f.busyAfter} ms (between 100 and 1000)` : f.busyMin < f.busyAfter ? `spinner shown for ${f.busyMin} ms, under its delay` : null),
  },
  {
    id: 'shake-small',
    title: 'An error shake is small and short: a "no", not an alarm',
    source: 'https://developer.apple.com/design/human-interface-guidelines/feedback',
    check: (f) => (f.error.shake && (f.error.shake.distance > 16 || f.error.shake.duration > 600) ? `shake ${f.error.shake.distance} pt over ${f.error.shake.duration} ms` : null),
  },
];
