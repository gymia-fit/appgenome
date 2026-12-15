import { useEffect, useMemo, useState } from 'react';
import { Image, Platform, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { LogoMark } from '../archetypes/ui/logo-mark';
import { Card } from '../archetypes/ui/primitives';
import type { Hex } from '../engine/color';
import { RuleScope } from '../runtime/rule-scope';
import { useReduceMotion } from '../runtime/a11y';
import { H, T, usePageWidth, useSite } from './chrome';
import { Lift, Reveal, useLoop } from './motion';
import { EXAMPLES } from './examples';
import { MARQUEE_MS, marqueeBrands } from './marquee-brands';

/* --------------------------------- marquee -------------------------------- */

const web = Platform.OS === 'web' && typeof window !== 'undefined';

/**
 * Brands sliding past, each with the mark the engine drew for it (the same
 * logo rules the site's own mark meets). One slow loop on the UI thread; it
 * eases to a stop under the pointer so a name can be read, and picks up
 * from there. Still for reduced motion, where the row scrolls by hand.
 */
export const LogoMarquee = () => {
  const { theme } = useSite();
  const still = useReduceMotion();
  const brands = useMemo(marqueeBrands, []);
  const [half, setHalf] = useState(0);
  // How far through one lap, 0 -> 1; the row is drawn twice, so a lap ends where it began.
  const lap = useSharedValue(0);
  const run = (from: number) => {
    lap.value = withSequence(
      withTiming(1, { duration: (1 - from) * MARQUEE_MS, easing: Easing.linear }),
      withTiming(0, { duration: 0 }),
      withRepeat(withTiming(1, { duration: MARQUEE_MS, easing: Easing.linear }), -1),
    );
  };
  useEffect(() => {
    if (still || half === 0) return;
    lap.value = 0;
    run(0);
    return () => cancelAnimation(lap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [half, still]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -half * lap.value }] }));
  const hold = web && !still ? ({ onPointerEnter: () => cancelAnimation(lap), onPointerLeave: () => run(lap.value) } as object) : null;
  const sp = theme.ui.space;
  const mark = theme.ui.avatar.md;
  const row = (copy: number) => (
    <View key={copy} style={{ flexDirection: 'row', gap: sp.section * 1.5, paddingRight: sp.section * 1.5 }} onLayout={copy === 0 ? (e) => setHalf(e.nativeEvent.layout.width) : undefined} aria-hidden={copy === 1}>
      {brands.map((b) => (
        <View key={b.name} style={{ flexDirection: 'row', alignItems: 'center', gap: sp.inline }}>
          <LogoMark size={mark} mark={b.mark} primary={b.primary} second={b.second} />
          <T role="headline" bold>{b.name}</T>
        </View>
      ))}
    </View>
  );
  // The edges fade into the page (web), so names never stop at a hard cut.
  const fade = Platform.OS === 'web' ? ({ maskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)' } as object) : null;
  return (
    <RuleScope rules={{ 'overflows-container': 'off', offscreen: 'off', 'edge-hug': 'off' }} reason="A marquee: the row slides past, clipped on purpose behind faded edges">
    <View {...hold} style={[{ overflow: 'hidden', width: '100%' }, fade]} accessibilityLabel={`Logos the engine drew for ${brands.length} made-up brands`}>
      <Animated.View style={[{ flexDirection: 'row' }, slide]}>
        {row(0)}
        {still ? null : row(1)}
      </Animated.View>
    </View>
    </RuleScope>
  );
};


/* ---------------------------------- bento --------------------------------- */

/** The bento's wide layout, in body-text lines. */
const BENTO_EMS = 56;
const PULSE_MS = 2_400;

type Point = { x: number; y: number };

/** One pulse riding a link, a lap behind the one before it; moved on the UI thread, never re-rendered. */
const Pulse = ({ a, b, phase, t, size, color }: { a: Point; b: Point; phase: number; t: SharedValue<number>; size: number; color: string }) => {
  const ride = useAnimatedStyle(() => {
    const p = (t.value + phase) % 1;
    return { transform: [{ translateX: a.x + (b.x - a.x) * p - size / 2 }, { translateY: a.y + (b.y - a.y) * p - size / 2 }] };
  });
  return <Animated.View {...({ dataSet: { agSeries: '1' } } as object)} pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, ride]} />;
};

const PULSE_EASING = Easing.inOut(Easing.quad);

/** The engine as a small network: a brand node on the left, tokens in the middle, components on the right, a pulse running along each link. */
const MiniNetwork = ({ width, height }: { width: number; height: number }) => {
  const { theme, C } = useSite();
  const still = useReduceMotion();
  const t = useLoop(PULSE_MS, !still, { easing: PULSE_EASING });
  const col = (k: number, n: number) => Array.from({ length: n }, (_, i) => ({ x: (width * (k * 2 + 1)) / 6, y: (height * (i + 1)) / (n + 1) }));
  const brand = col(0, 1);
  const tokens = col(1, 4);
  const parts = col(2, 3);
  const links = [...tokens.map((b) => [brand[0]!, b] as const), ...tokens.flatMap((a, i) => [parts[i % 3]!, parts[(i + 1) % 3]!].map((b) => [a, b] as const))];
  const dot = theme.ui.space.tight;
  const line = theme.system.border.width || 1;
  // Three layers: links, the pulses riding them (Reanimated views), then the nodes on top.
  return (
    <View style={{ width, height }} aria-hidden>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        {links.map(([a, b], i) => <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.border} strokeWidth={line} />)}
      </Svg>
      {still ? null : links.map(([a, b], i) => <Pulse key={i} a={a} b={b} phase={i / links.length} t={t} size={dot} color={C.second} />)}
      <Svg width={width} height={height} style={{ position: 'absolute' }} pointerEvents="none">
        {[...brand, ...tokens, ...parts].map((n, i) => <Circle key={`n${i}`} cx={n.x} cy={n.y} r={dot * (i === 0 ? 2 : 1.25)} fill={i === 0 ? C.accent : C.panel} stroke={C.second} strokeWidth={line} />)}
      </Svg>
    </View>
  );
};

const LogoRow = ({ logos }: { logos: readonly ImageSourcePropType[] }) => {
  const { theme } = useSite();
  const s = theme.ui.avatar.lg;
  return (
    <View style={{ flexDirection: 'row', gap: theme.ui.space.stack, flexWrap: 'wrap' }}>
      {logos.map((l, i) => <Image key={i} source={l} style={{ width: s, height: s }} aria-hidden />)}
    </View>
  );
};

/** Three example screens fanned out like cards, each in its brand's colour. */
const Fan = ({ colors }: { colors: readonly Hex[] }) => {
  const { theme, C } = useSite();
  const w = theme.ui.avatar.lg * 1.6;
  const h = w * 1.7;
  const r = theme.shape.surface;
  return (
    // Each card wears another example brand's colour: colour shown as content, so the off-palette rule passes it.
    <View {...({ dataSet: { agSeries: '1' } } as object)} style={{ height: h + theme.ui.space.stack, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }} aria-hidden>
      {colors.map((c, i) => (
        <View key={c} style={{ width: w, height: h, marginLeft: i ? -w * 0.35 : 0, borderRadius: r, backgroundColor: C.panel, borderWidth: theme.system.border.width || 1, borderColor: C.border, transform: [{ rotate: `${(i - 1) * 8}deg` }, { translateY: i === 1 ? -theme.ui.space.stack : 0 }], padding: theme.ui.space.tight, gap: theme.ui.space.tight, ...theme.lift(1) }}>
          <View style={{ height: h * 0.28, borderRadius: r / 2, backgroundColor: c }} />
          {[0.8, 0.55, 0.7].map((f, k) => <View key={k} style={{ height: theme.ui.space.inline, width: `${f * 100}%`, borderRadius: theme.ui.space.inline, backgroundColor: C.panelAlt }} />)}
          <View style={{ marginTop: 'auto', height: theme.ui.space.stack * 1.4, borderRadius: r / 2, backgroundColor: c }} />
        </View>
      ))}
    </View>
  );
};

/**
 * How it works as a bento: three cards of different sizes, each with a small
 * picture of its step (the brands' logos, the engine's network with pulses
 * on its links, the apps that come out), rising in one after another.
 */
export const HowBento = ({ components }: { components: number }) => {
  const { theme } = useSite();
  const { width } = useWindowDimensions();
  const em = theme.type.body.fontSize ?? 16;
  const wide = width >= em * BENTO_EMS;
  const sp = theme.ui.space;
  const { measure } = usePageWidth();
  const [net, setNet] = useState(0);
  const cards = [
    { n: 1, title: 'Your brand', body: 'Your logo. An AI model turns it into a small brand file: name, colour and how the brand feels.', art: <LogoRow logos={EXAMPLES.map((e) => e.logo)} /> },
    { n: 2, title: 'The engine decides', body: `Layout, colours, type, motion, and which version of each of the ${components} components fits. Design rules block anything a designer would reject.`, art: <View onLayout={(e) => setNet(e.nativeEvent.layout.width)} style={{ height: em * 7 }}>{net ? <MiniNetwork width={net} height={em * 7} /> : null}</View> },
    { n: 3, title: 'Your app', body: 'Same features for every business, each with its own look. Change the brand and the app is designed again.', art: <Fan colors={EXAMPLES.map((e) => e.brand.primary as Hex)} /> },
  ];
  const words = (c: (typeof cards)[number]) => (
    // The measure is in body text; captions are smaller, so the same 45–75 characters take less width.
    <View style={{ gap: sp.stack, maxWidth: measure * ((theme.type.caption?.fontSize ?? em * 0.85) / em) }}>
      <T role="caption" bold color={theme.colors.brandText}>{`Step ${c.n}`}</T>
      <H level={3}>{c.title}</H>
      <T role="caption" muted>{c.body}</T>
    </View>
  );
  const card = (c: (typeof cards)[number], i: number, flex: number, side = false) => (
    <Reveal key={c.n} delay={i * 90} style={{ flex: wide ? flex : undefined }}>
      <Lift style={{ flex: 1 }}>
        {/* A wide last card: its picture beside the words, not above them. */}
        <Card style={[{ flex: 1, gap: sp.stack }, side && wide && { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: sp.section }]}>
          {c.art}
          {words(c)}
        </Card>
      </Lift>
    </Reveal>
  );
  return (
    <View style={{ gap: sp.stack }}>
      <View style={[{ gap: sp.stack }, wide && { flexDirection: 'row', alignItems: 'stretch' }]}>
        {card(cards[0]!, 0, 1)}
        {card(cards[1]!, 1, 1.6)}
      </View>
      {card(cards[2]!, 2, 1, true)}
    </View>
  );
};
