import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { NATIVE_DRIVER } from '../archetypes/ui/motion';
import { hexToOklch, oklchToHex, type Hex } from '../engine/color';
import { useReduceMotion } from '../runtime/a11y';
import { useSite } from './chrome';

/**
 * The page's atmosphere, all from the site's generated theme, so a remix
 * changes it too: an aurora of soft brand-coloured light behind the hero, a
 * field of particles linked like the token network (web), the live phone
 * floating in a device frame, and sections that rise in as they scroll into
 * view. Restraint, as the sites this follows keep it: glows sit behind
 * content and never under text, loops are slow (14 s and more), reveals
 * happen once, and everything stands still when the system asks for less
 * motion.
 */

const web = Platform.OS === 'web' && typeof window !== 'undefined';

/** The aurora's colours: the accent, the second colour (or the accent's hue turned), and a lighter third. */
const auroraOf = (accent: string, second: string): Hex[] => {
  const a = hexToOklch(accent as Hex);
  const b = second.toLowerCase() !== accent.toLowerCase() ? (second as Hex) : oklchToHex({ ...a, h: (a.h + 50) % 360 });
  return [accent as Hex, b, oklchToHex({ ...a, l: Math.min(0.85, a.l + 0.2), h: (a.h + 320) % 360 })];
};

/** Where each blob sits (share of the area) and how far and how slowly it drifts. */
const BLOBS = [
  { x: 0.72, y: 0.38, size: 0.62, dx: -40, dy: 30, ms: 16_000 },
  { x: 0.88, y: 0.72, size: 0.5, dx: 30, dy: -36, ms: 21_000 },
  { x: 0.55, y: 0.8, size: 0.44, dx: 36, dy: 24, ms: 18_000 },
] as const;

const Blob = ({ color, w, h, spec, still, dark }: { color: Hex; w: number; h: number; spec: (typeof BLOBS)[number]; still: boolean; dark: boolean }) => {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: spec.ms, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
      Animated.timing(t, { toValue: 0, duration: spec.ms, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [t, still, spec.ms]);
  const size = Math.max(w, h) * spec.size;
  const id = `aurora${Math.round(spec.x * 100)}`;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: w * spec.x - size / 2,
        top: h * spec.y - size / 2,
        width: size,
        height: size,
        transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, spec.dx] }) }, { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, spec.dy] }) }],
      }}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={dark ? 0.5 : 0.42} />
            <Stop offset="0.55" stopColor={color} stopOpacity={dark ? 0.18 : 0.14} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={size / 2} cy={size / 2} rx={size / 2} ry={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
};

/** The light thins out towards the hero's bottom edge, so it never stops at a line (web). */
const FADE_OUT = web ? ({ maskImage: 'linear-gradient(180deg, #000 60%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, #000 60%, transparent)' } as ViewStyle) : null;

/** Soft light in the brand's colours behind the hero; it drifts slowly, and stands still for reduced motion. */
export const Aurora = () => {
  const { theme } = useSite();
  const still = useReduceMotion();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const colors = useMemo(() => auroraOf(theme.colors.accent, theme.colors.secondary), [theme.colors.accent, theme.colors.secondary]);
  const dark = theme.scheme === 'dark';
  return (
    <View pointerEvents="none" aria-hidden style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, FADE_OUT]} onLayout={(e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {box.w > 0 ? BLOBS.map((b, i) => <Blob key={i} color={colors[i]!} w={box.w} h={box.h} spec={b} still={still} dark={dark} />) : null}
    </View>
  );
};

/* -------------------------------- particles ------------------------------- */

const PARTICLES = 54;
/** Two particles closer than this (px) are linked, like tokens to components in the network. */
const LINK = 120;
/** The pointer pushes particles away within this radius (px). */
const PUSH = 110;

/**
 * A field of particles linked when near, pushed aside by the pointer: the
 * token network as a texture (web only: a canvas; elsewhere nothing). It
 * pauses off screen and draws one still frame for reduced motion.
 */
export const Particles = () => {
  const { theme } = useSite();
  const still = useReduceMotion();
  const host = useRef<View>(null);
  const color = theme.colors.accent;
  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (!web || !el) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    // Faded out on the reading side: nothing moves behind the headline and its paragraph.
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent 28%,#000 62%);mask-image:linear-gradient(90deg,transparent 28%,#000 62%)';
    el.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const dots = Array.from({ length: PARTICLES }, () => ({ x: rand(), y: rand(), vx: (rand() - 0.5) * 0.25, vy: (rand() - 0.5) * 0.25, r: 1 + rand() * 1.6 }));
    const pointer = { x: -1e4, y: -1e4 };
    const size = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const pts = dots.map((d) => ({ x: d.x * w, y: d.y * h, r: d.r }));
      ctx.strokeStyle = color;
      for (let i = 0; i < pts.length; i++)
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i]!.x - pts[j]!.x, pts[i]!.y - pts[j]!.y);
          if (d > LINK) continue;
          ctx.globalAlpha = (1 - d / LINK) * 0.22;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[i]!.x, pts[i]!.y);
          ctx.lineTo(pts[j]!.x, pts[j]!.y);
          ctx.stroke();
        }
      ctx.fillStyle = color;
      for (const p of pts) {
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const step = () => {
      for (const d of dots) {
        const px = d.x * w;
        const py = d.y * h;
        const dist = Math.hypot(px - pointer.x, py - pointer.y);
        if (dist < PUSH && dist > 0) {
          d.vx += ((px - pointer.x) / dist) * 0.06;
          d.vy += ((py - pointer.y) / dist) * 0.06;
        }
        d.vx *= 0.985;
        d.vy *= 0.985;
        const speed = Math.hypot(d.vx, d.vy);
        if (speed < 0.08) {
          d.vx += (rand() - 0.5) * 0.02;
          d.vy += (rand() - 0.5) * 0.02;
        }
        d.x = (d.x + d.vx / Math.max(1, w) + 1) % 1;
        d.y = (d.y + d.vy / Math.max(1, h) + 1) % 1;
      }
      draw();
    };
    let frame = 0;
    let shown = true;
    const tick = () => {
      if (shown) step();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => {
      pointer.x = -1e4;
      pointer.y = -1e4;
    };
    size();
    const resize = new ResizeObserver(() => {
      size();
      draw();
    });
    resize.observe(el);
    const seen = new IntersectionObserver(([e]) => (shown = !!e?.isIntersecting));
    seen.observe(el);
    if (still) draw();
    else {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      canvas.remove();
    };
  }, [color, still]);
  return <View ref={host} pointerEvents="none" aria-hidden style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, FADE_OUT]} />;
};

/* ------------------------------- device frame ------------------------------ */

const FLOAT_MS = 6_500;
const FLOAT_PX = 8;

/**
 * The live preview in a device frame that floats a few pixels up and down,
 * with a glow of the accent under it. The frame's radius follows the brand's
 * corners; its bezel is the theme's text colour.
 */
export const DeviceFrame = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const { theme } = useSite();
  const still = useReduceMotion();
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue: 1, duration: FLOAT_MS / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
      Animated.timing(y, { toValue: 0, duration: FLOAT_MS / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE_DRIVER }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [y, still]);
  const bezel = theme.ui.space.inline;
  const radius = theme.shape.surface + bezel;
  const glow = web ? ({ boxShadow: `0 40px 90px -30px ${theme.colors.accent}99, 0 12px 30px -12px ${theme.colors.text}40` } as ViewStyle) : theme.lift(3);
  return (
    <Animated.View style={[{ transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, -FLOAT_PX] }) }] }, style]}>
      <View style={[{ padding: bezel, borderRadius: radius, backgroundColor: theme.colors.text }, glow]}>{children}</View>
    </Animated.View>
  );
};

/* --------------------------------- reveal --------------------------------- */

const REVEAL_MS = 520;
const REVEAL_PX = 18;

/**
 * Rises and fades in the first time it scrolls into view (web: an
 * IntersectionObserver), `delay` ms after the ones before it. Shown at once
 * elsewhere, for reduced motion, and before the page can observe.
 */
export const Reveal = ({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) => {
  const still = useReduceMotion();
  const host = useRef<View>(null);
  const t = useRef(new Animated.Value(web && !still ? 0 : 1)).current;
  useEffect(() => {
    const el = host.current as unknown as Element | null;
    if (!web || still || !el || typeof IntersectionObserver === 'undefined') {
      t.setValue(1);
      return;
    }
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        seen.disconnect();
        Animated.timing(t, { toValue: 1, duration: REVEAL_MS, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE_DRIVER }).start();
      },
      { threshold: 0.08 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [t, still, delay]);
  return (
    <Animated.View ref={host} style={[{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [REVEAL_PX, 0] }) }] }, style]}>
      {children}
    </Animated.View>
  );
};
