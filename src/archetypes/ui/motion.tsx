import { Children, createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { motionFrames, MOTION_STYLES, type Frames, type MotionPart } from '../../engine/behaviour';
import { CURVES, type Curve, type MotionRole } from '../../engine/motion';
import type { Theme } from '../../runtime/theme';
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

/** Binds one 0 → 1 value to a style's frames: only transform and opacity, so it runs on the UI thread. */
export const framesStyle = (v: Animated.Value, f: Frames) => {
  const map = (range: readonly [number, number]) => v.interpolate({ inputRange: [0, 1], outputRange: [range[0], range[1]] });
  const transform = [
    ...(f.translateY ? [{ translateY: map(f.translateY) }] : []),
    ...(f.scale ? [{ scale: map(f.scale) }] : []),
    ...(f.scaleY ? [{ scaleY: map(f.scaleY) }] : []),
  ];
  return { ...(f.opacity ? { opacity: map(f.opacity) } : {}), ...(transform.length > 0 ? { transform } : {}) };
};

/** The brand's style for one moving part (its motion genes), as frames. */
export const framesOf = (theme: Theme, part: MotionPart, distance: number): Frames => {
  const style = theme.genes.motion?.[part] ?? MOTION_STYLES[part][0];
  // On Android the platform draws the ripple itself (android_ripple); the frames are only for where it cannot.
  if (style === 'ripple' && Platform.OS === 'android') return {};
  return motionFrames(part, style, {
    distance,
    nudge: theme.ui.motion.nudge,
    pressScale: theme.ui.motion.pressScale,
    pressDim: theme.ui.motion.pressDim,
  });
};

/** A pressed control at rest in its pressed state, for Pressable's static `pressed` styles. */
export const pressedStyle = (theme: Theme): ViewStyle => {
  const f = framesOf(theme, 'press', 0);
  const transform = [...(f.translateY ? [{ translateY: f.translateY[1] }] : []), ...(f.scale ? [{ scale: f.scale[1] }] : [])];
  return { ...(f.opacity ? { opacity: f.opacity[1] } : {}), ...(transform.length > 0 ? { transform } : {}) };
};

/**
 * True while the app paints its first screen: content there is simply in place
 * (rule: no motion on first paint; the app opening is not an event the member
 * caused). Set by the screen host; everything mounted later arrives as designed.
 */
export const FirstPaint = createContext(false);

/** One item arriving in the brand's style (enter, or expand for content opening in place), after its place in the stagger. */
export const Enter = ({ index = 0, role = 'enter', children, style }: { index?: number; role?: MotionRole; children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const theme = useTheme();
  const { ui } = theme;
  const m = ui.motion.roles[role];
  // The brand's arrival style (rise, drop, scale, fade, unfold), and whether a list cascades or arrives together.
  const together = theme.genes.motion?.stagger === 'together';
  const firstPaint = useContext(FirstPaint);
  // Decided once, at mount: an item never starts moving because the app moved on from its first screen.
  const still = useRef(m.duration === 0 || firstPaint).current;
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return;
    Animated.timing(v, { toValue: 1, duration: m.duration, delay: together ? 0 : Math.min(index, 7) * ui.motion.stagger, easing: easingOf(m.curve), useNativeDriver: native }).start();
  }, [v, m, index, ui.motion.stagger, together, still]);
  return (
    <Animated.View style={[style, framesStyle(v, framesOf(theme, role === 'expand' ? 'expand' : 'enter', Math.min(m.distance, ui.space.stack)))]}>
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

/** The moment something becomes the chosen one it moves in the brand's select style (settle, pop, lift or fade); at rest everything is as drawn. */
export const Selectable = ({ on, children, style }: { on: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const theme = useTheme();
  const { ui } = theme;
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
  return <Animated.View style={[style, framesStyle(v, framesOf(theme, 'select', 0))]}>{children}</Animated.View>;
};

/**
 * The counterpart of Enter: while `show` is true the child is there as drawn;
 * when it turns false the child leaves in the brand's style (its arrival
 * played backwards, timed by the `exit` role, or `overlayOut` for floating
 * things), then unmounts and `onExited` runs. Turning `show` back on before it
 * has gone brings it back. Still brands just remove it.
 */
export const Exit = ({
  show,
  children,
  role = 'exit',
  onExited,
  style,
}: {
  show: boolean;
  children: ReactNode;
  /** `exit` for content leaving a screen or list; `overlayOut` for things that float (a toast, a chip). */
  role?: 'exit' | 'overlayOut';
  /** After it has left and unmounted (move the item elsewhere, drop it from state). */
  onExited?: () => void;
  style?: StyleProp<ViewStyle>;
}) => {
  const theme = useTheme();
  const { ui } = theme;
  const m = ui.motion.roles[role];
  const v = useRef(new Animated.Value(show ? 1 : 0)).current;
  const [present, setPresent] = useState(show);
  const done = useRef(onExited);
  done.current = onExited;
  useEffect(() => {
    if (show) {
      setPresent(true);
      v.stopAnimation();
      v.setValue(1);
      return undefined;
    }
    const finish = () => {
      setPresent(false);
      done.current?.();
    };
    if (m.duration === 0) {
      finish();
      return undefined;
    }
    let live = true;
    Animated.timing(v, { toValue: 0, duration: m.duration, easing: easingOf(m.curve), useNativeDriver: native }).start(({ finished }) => {
      if (finished && live) finish();
    });
    return () => {
      live = false;
    };
  }, [show, v, m]);
  if (!present) return null;
  const part = role === 'overlayOut' ? 'overlay' : 'enter';
  return (
    <Animated.View pointerEvents={show ? 'auto' : 'none'} style={[style, framesStyle(v, framesOf(theme, part, Math.min(m.distance, ui.space.stack)))]}>
      {children}
    </Animated.View>
  );
};
