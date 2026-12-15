import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { Platform, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type EasingFunction,
  type SharedValue,
} from 'react-native-reanimated';
import { useReduceMotion } from '../runtime/a11y';

/**
 * The site's motion, on Reanimated: every value lives on the UI thread
 * (shared values), styles are worklets (useAnimatedStyle), and mounts use
 * Reanimated's own entering presets. These are the small pieces the site
 * builds from; each one stands still when the system asks for less motion.
 */

const web = Platform.OS === 'web' && typeof window !== 'undefined';

type LoopOptions = {
  /** Starts this many ms late, so siblings run out of phase. */
  delay?: number;
  easing?: EasingFunction;
  /** 0 -> 1 -> 0 instead of 0 -> 1, 0 -> 1. */
  yoyo?: boolean;
};

/** 0 -> 1 forever, every `ms`; 0 and still when `on` is false. */
export const useLoop = (ms: number, on: boolean, { delay = 0, easing = Easing.linear, yoyo = false }: LoopOptions = {}): SharedValue<number> => {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = 0;
    if (!on) return;
    v.value = withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing }), -1, yoyo));
    return () => cancelAnimation(v);
  }, [v, ms, on, delay, easing, yoyo]);
  return v;
};

/**
 * 0 -> 1 each time `key` changes after the first paint (a new brand, a new
 * sky); stays at 1 on mount and when `on` is false.
 */
/**
 * Ease-out cubic as a bezier: on the web Reanimated runs entering animations as CSS, which takes
 * named or bezier curves only (Easing.out(Easing.cubic) falls back to linear with a console warning).
 */
const EASE_OUT_CUBIC = Easing.bezier(0.33, 1, 0.68, 1);

export const usePop = (key: unknown, on: boolean, duration: number, easing: EasingFunction = Easing.out(Easing.back(1.6))): SharedValue<number> => {
  const v = useSharedValue(1);
  const shown = useRef(key);
  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    if (!on || duration <= 0) return;
    v.value = 0;
    v.value = withTiming(1, { duration, easing });
  }, [key, on, duration, easing, v]);
  return v;
};

/* --------------------------------- reveal --------------------------------- */

const REVEAL_MS = 520;
const REVEAL_PX = 18;
const REVEAL_SCALE = 0.985;

/**
 * Rises, settles and fades in the first time it scrolls into view (web: an
 * IntersectionObserver), `delay` ms after the ones before it. Shown at once
 * elsewhere, for reduced motion, and before the page can observe.
 */
export const Reveal = ({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) => {
  const still = useReduceMotion();
  const host = useRef<Animated.View>(null);
  const t = useSharedValue(web && !still ? 0 : 1);
  useEffect(() => {
    const el = host.current as unknown as Element | null;
    if (!web || still || !el || typeof IntersectionObserver === 'undefined') {
      t.value = 1;
      return;
    }
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        seen.disconnect();
        t.value = withDelay(delay, withTiming(1, { duration: REVEAL_MS, easing: Easing.out(Easing.cubic) }));
      },
      { threshold: 0.08 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [t, still, delay]);
  const rise = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ translateY: (1 - t.value) * REVEAL_PX }, { scale: REVEAL_SCALE + (1 - REVEAL_SCALE) * t.value }],
  }));
  return (
    <Animated.View ref={host} style={[rise, style]}>
      {children}
    </Animated.View>
  );
};

/* -------------------------------- entrance -------------------------------- */

const ENTER_MS = 560;
const ENTER_STEP_MS = 90;

/**
 * Reanimated's FadeInDown on mount, `step` places after the first: the
 * hero's lines arrive one after another. Plain for reduced motion.
 */
export const Enter = ({ children, step = 0, style }: { children: ReactNode; step?: number; style?: StyleProp<ViewStyle> }) => {
  const still = useReduceMotion();
  const entering = still ? undefined : FadeInDown.duration(ENTER_MS).delay(step * ENTER_STEP_MS).easing(EASE_OUT_CUBIC);
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
};

/* ---------------------------------- lift ---------------------------------- */

const LIFT_PX = 4;
const LIFT_SCALE = 1.012;
const SPRING = { damping: 18, stiffness: 220, mass: 0.6 } as const;

/**
 * A card that rises a few pixels under the pointer, on a spring (web; a
 * finger has no hover, so on a phone it simply sits). Interruptible: leave
 * mid-rise and it springs back from where it is.
 */
export const Lift = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const still = useReduceMotion();
  const h = useSharedValue(0);
  const to = (v: number) => () => {
    if (!still) h.value = withSpring(v, SPRING);
  };
  const lifted = useAnimatedStyle(() => ({ transform: [{ translateY: -LIFT_PX * h.value }, { scale: 1 + (LIFT_SCALE - 1) * h.value }] }));
  const hover = web ? ({ onPointerEnter: to(1), onPointerLeave: to(0) } as object) : null;
  return (
    <Animated.View {...hover} style={[lifted, style]}>
      {children}
    </Animated.View>
  );
};

/* ------------------------------ scroll-linked ----------------------------- */

/**
 * Page scroll as shared values: `y` in px, `progress` 0 -> 1 through the
 * page. The site is web-first, where scroll events reach JS anyway, so a
 * plain handler writes the shared values and the styles that read them run
 * as worklets.
 */
export const usePageScroll = () => {
  const y = useSharedValue(0);
  const progress = useSharedValue(0);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      y.value = contentOffset.y;
      const room = contentSize.height - layoutMeasurement.height;
      progress.value = room > 0 ? Math.min(1, Math.max(0, contentOffset.y / room)) : 0;
    },
    [y, progress],
  );
  return { y, progress, onScroll };
};

/** How far the page has scrolled before the header's shadow is fully in (px). */
const SHADE_PX = 48;

/**
 * A thin accent line along the bottom of the sticky header that grows with
 * how far through the page the reader is. Scales on X only (no layout work).
 */
export const ScrollProgress = ({ progress, color, height }: { progress: SharedValue<number>; color: string; height: number }) => {
  const grow = useAnimatedStyle(() => ({ opacity: progress.value > 0 ? 1 : 0, transform: [{ scaleX: progress.value }] }));
  return (
    <Animated.View
      pointerEvents="none"
      aria-hidden
      style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height, backgroundColor: color, transformOrigin: 'left' } as ViewStyle, grow]}
    />
  );
};

/** A soft shadow under the sticky header that fades in once the page moves under it. */
export const ScrollShade = ({ y, shadow }: { y: SharedValue<number>; shadow: ViewStyle }) => {
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, SHADE_PX], [0, 1], Extrapolation.CLAMP) }));
  return <Animated.View pointerEvents="none" aria-hidden style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, shadow, shade]} />;
};

/* ---------------------------------- pages --------------------------------- */

const PAGE_MS = 260;

/** A page fades and settles in when the reader moves to it (key it by page). Plain for reduced motion. */
export const PageIn = ({ children, gap }: { children: ReactNode; gap?: number }) => {
  const still = useReduceMotion();
  return <Animated.View entering={still ? undefined : FadeIn.duration(PAGE_MS)} style={gap === undefined ? undefined : { gap }}>{children}</Animated.View>;
};
