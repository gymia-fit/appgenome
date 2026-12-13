import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { NATIVE_DRIVER } from '../archetypes/ui/motion';
import { LogoMark } from '../archetypes/ui/logo-mark';
import { Card } from '../archetypes/ui/primitives';
import type { Hex } from '../engine/color';
import { RuleScope } from '../runtime/rule-scope';
import { useReduceMotion } from '../runtime/a11y';
import { H, T, usePageWidth, useSite } from './chrome';
import { Reveal } from './Decor';
import { EXAMPLES } from './examples';
import { MARQUEE_MS, marqueeBrands } from './marquee-brands';

/* --------------------------------- marquee -------------------------------- */

/**
 * Brands sliding past, each with the mark the engine drew for it (the same
 * logo rules the site's own mark meets). One slow loop; still for reduced
 * motion, where the row scrolls by hand instead.
 */
export const LogoMarquee = () => {
  const { theme } = useSite();
  const still = useReduceMotion();
  const brands = useMemo(marqueeBrands, []);
  const [half, setHalf] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still || half === 0) return;
    x.setValue(0);
    const loop = Animated.loop(Animated.timing(x, { toValue: -half, duration: MARQUEE_MS, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER }));
    loop.start();
    return () => loop.stop();
  }, [x, half, still]);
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
    <View style={[{ overflow: 'hidden', width: '100%' }, fade]} accessibilityLabel={`Logos the engine drew for ${brands.length} made-up brands`}>
      <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: x }] }}>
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

/** The engine as a small network: a brand node on the left, tokens in the middle, components on the right, a pulse running along each link. */
const MiniNetwork = ({ width, height }: { width: number; height: number }) => {
  const { theme, C } = useSite();
  const still = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: PULSE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [t, still]);
  const col = (k: number, n: number) => Array.from({ length: n }, (_, i) => ({ x: (width * (k * 2 + 1)) / 6, y: (height * (i + 1)) / (n + 1) }));
  const brand = col(0, 1);
  const tokens = col(1, 4);
  const parts = col(2, 3);
  const links = [...tokens.map((b) => [brand[0]!, b] as const), ...tokens.flatMap((a, i) => [parts[i % 3]!, parts[(i + 1) % 3]!].map((b) => [a, b] as const))];
  const [pos, setPos] = useState(0);
  useEffect(() => {
    const id = t.addListener(({ value }) => setPos(value));
    return () => t.removeListener(id);
  }, [t]);
  const dot = theme.ui.space.tight;
  return (
    <Svg width={width} height={height} aria-hidden>
      {links.map(([a, b], i) => <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.border} strokeWidth={theme.system.border.width || 1} />)}
      {still ? null : links.map(([a, b], i) => {
        const p = (pos + i / links.length) % 1;
        return <Circle key={`p${i}`} cx={a.x + (b.x - a.x) * p} cy={a.y + (b.y - a.y) * p} r={dot / 2} fill={C.accent} opacity={0.9} />;
      })}
      {[...brand, ...tokens, ...parts].map((n, i) => <Circle key={`n${i}`} cx={n.x} cy={n.y} r={dot * (i === 0 ? 2 : 1.25)} fill={i === 0 ? C.accent : C.panel} stroke={C.accent} strokeWidth={theme.system.border.width || 1} />)}
    </Svg>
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
    <View style={{ height: h + theme.ui.space.stack, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }} aria-hidden>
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
      <T role="caption" bold color={theme.colors.accentText}>{`Step ${c.n}`}</T>
      <H level={3}>{c.title}</H>
      <T role="caption" muted>{c.body}</T>
    </View>
  );
  const card = (c: (typeof cards)[number], i: number, flex: number, side = false) => (
    <Reveal key={c.n} delay={i * 90} style={{ flex: wide ? flex : undefined }}>
      {/* A wide last card: its picture beside the words, not above them. */}
      <Card style={[{ flex: 1, gap: sp.stack }, side && wide && { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: sp.section }]}>
        {c.art}
        {words(c)}
      </Card>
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
