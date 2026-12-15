import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';
import { CURVES } from '../../engine/motion';
import { useStrings } from '../../runtime/strings';
import { useTheme } from '../../runtime/theme';

/** Where an action stands: idle, running (shown as busy only past the brand's delay), done or failed. */
export type ActionPhase = 'idle' | 'running' | 'busy' | 'done' | 'failed';

const isThenable = (value: unknown): value is PromiseLike<unknown> => typeof (value as { then?: unknown } | null)?.then === 'function';

/**
 * Runs an action the way the engine designed it (theme.ui.feedback,
 * engine/feedback.ts). A handler that returns nothing is just called. One that
 * returns a promise gets the whole recipe: no second run while it is pending,
 * a spinner only if it is slow and then long enough to read, a check and a
 * success haptic when it resolves, a failure glyph, an error haptic and (on
 * iOS) a shake when it rejects, and both read out to screen readers.
 *
 * The handler owns the outcome: show the error message, navigate on success.
 * A rejection is caught here only to give the feedback; in development it is
 * also logged, so a forgotten catch is not silent.
 */
export const useActionRun = (onPress: () => unknown) => {
  const theme = useTheme();
  const strings = useStrings();
  const recipe = theme.ui.feedback;
  const [phase, setPhase] = useState<ActionPhase>('idle');
  const running = useRef(false);
  const mounted = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(() => mounted.current && fn(), ms));
  }, []);

  const run = useCallback(() => {
    if (running.current) return;
    const result = onPress();
    if (!isThenable(result)) return;
    running.current = true;
    setPhase('running');
    let shownAt: number | null = null;
    later(recipe.busyAfter, () => {
      shownAt = Date.now();
      setPhase((p) => (p === 'running' ? 'busy' : p));
    });
    const settle = (ok: boolean) => {
      // A spinner that showed stays its minimum, so it never flickers.
      const wait = shownAt === null ? 0 : Math.max(0, recipe.busyMin - (Date.now() - shownAt));
      timers.current.forEach(clearTimeout);
      timers.current = [];
      later(wait, () => {
        const haptic = ok ? recipe.success.haptic : recipe.error.haptic;
        if (haptic && Platform.OS !== 'web' && theme.ui.haptic !== 'none') {
          void Haptics.notificationAsync(haptic === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
        }
        AccessibilityInfo.announceForAccessibility(ok ? strings.done : strings.failed);
        const s = ok ? null : recipe.error.shake;
        if (s) {
          const step = s.duration / (s.cycles * 2);
          const curve = CURVES.standard;
          const to = (v: number) => Animated.timing(shake, { toValue: v, duration: step, easing: Easing.bezier(curve[0], curve[1], curve[2], curve[3]), useNativeDriver: Platform.OS !== 'web' });
          Animated.sequence([...Array.from({ length: s.cycles }, () => [to(s.distance), to(-s.distance)]).flat(), to(0)]).start();
        }
        setPhase(ok ? 'done' : 'failed');
        later(recipe.success.hold, () => {
          running.current = false;
          setPhase('idle');
        });
      });
    };
    Promise.resolve(result).then(
      () => settle(true),
      (error: unknown) => {
        if (__DEV__) console.warn('appgenome: an action failed; catch it in the handler to show why.', error);
        settle(false);
      },
    );
  }, [onPress, recipe, theme.ui.haptic, strings, later, shake]);

  return { phase, run, shake };
};
