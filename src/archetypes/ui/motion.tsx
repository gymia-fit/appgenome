import { Children, useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { CURVES, type Curve, type MotionRole } from '../../engine/motion';
import { useTheme } from '../../runtime/theme';

/**
 * Renderers never pick a duration or a curve: they name a role, and the
 * brand's motion system (engine/motion.ts) answers. Change a token that a role
 * reads (density, spacing scale, shape, motion intent) and every component
 * using that role moves differently, together.
 */

/** Transform and opacity animations run on the UI thread on iOS and Android (web has no native driver). */
export const NATIVE_DRIVER = Platform.OS !== 'web';
const native = NATIVE_DRIVER;
export const easingOf = (curve: Curve) => {
  const [a, b, c, d] = CURVES[curve];
  return Easing.bezier(a, b, c, d);
};

/**
 * 0 -> 1 when `on`, back to 0 when not, timed by the role (arriving uses enter
 * timing, leaving the exit). Runs on the UI thread: bind it to transform or
 * opacity only.
 */
export const useMotion = (role: MotionRole, on: boolean, leaving: MotionRole = role): Animated.Value => {
  const { ui } = useTheme();
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const m = ui.motion.roles[on ? role : leaving];
    if (m.duration === 0) v.setValue(on ? 1 : 0);
    else Animated.timing(v, { toValue: on ? 1 : 0, duration: m.duration, easing: easingOf(m.curve), useNativeDriver: native }).start();
  }, [on, role, leaving, v, ui.motion]);
  return v;
};

/**
 * A value easing toward its target with the role's timing (progress fills,
 * counters). `onUiThread` when it only feeds transform or opacity; leave it off
 * when JS reads the value (a listener).
 */
export const useTween = (target: number, role: MotionRole = 'fill', onUiThread = false): Animated.Value => {
  const { ui } = useTheme();
  const v = useRef(new Animated.Value(ui.motion.roles[role].duration === 0 ? target : 0)).current;
  useEffect(() => {
    const m = ui.motion.roles[role];
    if (m.duration === 0) v.setValue(target);
    else Animated.timing(v, { toValue: target, duration: m.duration, easing: easingOf(m.curve), useNativeDriver: onUiThread && native }).start();
  }, [target, role, v, ui.motion, onUiThread]);
  return v;
};

/** One item arriving: fades in and rises by the role's distance (enter, or expand for content opening in place), after its place in the stagger. */
export const Enter = ({ index = 0, role = 'enter', children, style }: { index?: number; role?: MotionRole; children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const { ui } = useTheme();
  const m = ui.motion.roles[role];
  const v = useRef(new Animated.Value(m.duration === 0 ? 1 : 0)).current;
  useEffect(() => {
    if (m.duration === 0) return;
    Animated.timing(v, { toValue: 1, duration: m.duration, delay: Math.min(index, 7) * ui.motion.stagger, easing: easingOf(m.curve), useNativeDriver: native }).start();
  }, [v, m, index, ui.motion.stagger]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [Math.min(m.distance, ui.space.stack), 0] }) }] }]}>
      {children}
    </Animated.View>
  );
};

/** Every child arrives in turn (the stagger). */
export const Staggered = ({ children }: { children: ReactNode }) => (
  <>
    {Children.toArray(children).map((child, i) => (
      <Enter key={(child as { key?: string }).key ?? i} index={i}>
        {child}
      </Enter>
    ))}
  </>
);

/** The moment something becomes the chosen one it settles in from a press-sized shrink (select role); at rest everything is full size. */
export const Selectable = ({ on, children, style }: { on: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const { ui } = useTheme();
  const v = useRef(new Animated.Value(1)).current;
  const was = useRef(on);
  useEffect(() => {
    const m = ui.motion.roles.select;
    if (on && !was.current && m.duration > 0) {
      v.setValue(0);
      Animated.spring(v, { toValue: 1, useNativeDriver: native, ...ui.motion.spring }).start();
    }
    was.current = on;
  }, [on, v, ui.motion]);
  return <Animated.View style={[style, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [ui.motion.pressScale, 1] }) }] }]}>{children}</Animated.View>;
};
