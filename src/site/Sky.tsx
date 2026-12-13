import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { NATIVE_DRIVER } from '../archetypes/ui/motion';
import { Tap } from '../archetypes/ui/primitives';
import { DAYLIGHTS, WEATHERS, type Daylight, type Weather } from '../engine/ambient';
import { iconStrokeOf } from '../engine/behaviour';
import { useReduceMotion } from '../runtime/a11y';
import { useSiteAmbient } from './ambient';
import { Btn, Eyebrow, Link, Pill, T, useSite } from './chrome';

/**
 * The header's sky: a small animated picture of the hour and the weather the
 * site is dressed for, its name, and a menu to preview any other or use the
 * visitor's real weather. Every loop runs on the native driver (transform and
 * opacity only) and stops when the system asks for less motion.
 */

export const DAYLIGHT_LABEL: Readonly<Record<Daylight, string>> = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };
export const WEATHER_LABEL: Readonly<Record<Weather, string>> = { clear: 'Clear', clouds: 'Clouds', fog: 'Fog', rain: 'Rain', snow: 'Snow', storm: 'Storm' };

/** Loop periods of the sky's moving parts. */
const SPIN_MS = 24_000;
const BOB_MS = 3_200;
const TWINKLE_MS = 1_800;
const DRIFT_MS = 5_000;
const FALL_MS = 900;
const SNOW_MS = 2_400;
const FLASH_MS = 2_600;
/** The sky glyph, in its own units; drawn at `size`. */
const VB = 32;
/** Library icons are drawn on a 24 grid; the sky on a 32 one. */
const GRID = 24;
/** Lighter strokes for the cloud outline and the rain, as fractions of the icon stroke. */
const OUTLINE = 0.75;
const RAIN = 0.8;

/** The brand's icon stroke (system stroke + icon weight gene), in this drawing's units at this size: the sky draws like the library icons. */
const useStroke = (size: number): number => {
  const { theme } = useSite();
  return ((iconStrokeOf(theme.system.iconStroke, theme.genes.icon?.weight) * theme.ui.icon.lg) / size) * (VB / GRID);
};
const VIEWBOX = `0 0 ${VB} ${VB}`;
const DROPS = [9, 15, 21] as const;
/** Each drop or star starts a fraction of a period after the one before. */
const STAGGER = 3;

const useLoop = (ms: number, on: boolean, offset = 0): Animated.Value => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) {
      v.setValue(0);
      return;
    }
    v.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(offset),
        Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, ms, offset, v]);
  return v;
};

/** A layer of the glyph: fills the box, moves as one piece. */
const Layer = ({ size, style, children }: { size: number; style?: object; children: ReactNode }) => (
  <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
    <Svg width={size} height={size} viewBox={VIEWBOX}>
      {children}
    </Svg>
  </Animated.View>
);

const Sun = ({ size, color, low, moving }: { size: number; color: string; low?: 'rise' | 'set'; moving: boolean }) => {
  const spin = useLoop(SPIN_MS, moving);
  const bob = useLoop(BOB_MS, moving && !!low);
  const sw = useStroke(size);
  const unit = size / VB;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  // Dawn climbs, dusk sinks: a few units up or down, and back.
  const travel = (low === 'rise' ? -1 : 1) * 3 * unit;
  const lift = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, travel, 0] });
  const cy = low ? 20 : 16;
  return (
    <>
      <Layer size={size} style={{ transform: [{ translateY: lift }] }}>
        <Circle cx={16} cy={cy} r={6} fill={color} />
      </Layer>
      <Layer size={size} style={{ transform: [{ translateY: lift }, { rotate }] }}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const r = (a * Math.PI) / 180;
          return <Line key={a} x1={16 + Math.cos(r) * 9} y1={16 + Math.sin(r) * 9} x2={16 + Math.cos(r) * 12} y2={16 + Math.sin(r) * 12} stroke={color} strokeWidth={sw} strokeLinecap="round" />;
        })}
      </Layer>
      {low ? (
        <Layer size={size}>
          <Line x1={3} y1={24} x2={29} y2={24} stroke={color} strokeWidth={sw} strokeLinecap="round" />
        </Layer>
      ) : null}
    </>
  );
};

const Star = ({ size, x, y, i, color, moving }: { size: number; x: number; y: number; i: number; color: string; moving: boolean }) => {
  const t = useLoop(TWINKLE_MS, moving, (TWINKLE_MS / STAGGER) * i);
  const opacity = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.2, 1] });
  return (
    <Layer size={size} style={{ opacity }}>
      <Circle cx={x} cy={y} r={1.3} fill={color} />
    </Layer>
  );
};

const Moon = ({ size, color, moving }: { size: number; color: string; moving: boolean }) => (
  <>
    <Layer size={size}>
      <Path d="M20 6a10 10 0 1 0 6 18A8 8 0 0 1 20 6z" fill={color} />
    </Layer>
    {[
      [6, 8],
      [10, 4],
      [5, 15],
    ].map(([x, y], i) => (
      <Star key={i} size={size} x={x!} y={y!} i={i} color={color} moving={moving} />
    ))}
  </>
);

const Cloud = ({ size, fill, stroke, moving }: { size: number; fill: string; stroke: string; moving: boolean }) => {
  const drift = useLoop(DRIFT_MS, moving);
  const sw = useStroke(size);
  const unit = size / VB;
  const translateX = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 2 * unit, 0] });
  return (
    <Layer size={size} style={{ transform: [{ translateX }] }}>
      <Path d="M9 24h15a5 5 0 0 0 0-10 7 7 0 0 0-13.5 1.5A4.3 4.3 0 0 0 9 24z" fill={fill} stroke={stroke} strokeWidth={sw * OUTLINE} strokeLinejoin="round" />
    </Layer>
  );
};

const Fall = ({ size, x, i, ms, color, flake, moving }: { size: number; x: number; i: number; ms: number; color: string; flake?: boolean; moving: boolean }) => {
  const t = useLoop(ms, moving, (ms / STAGGER) * i);
  const sw = useStroke(size);
  const unit = size / VB;
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, 6 * unit] });
  const translateX = flake ? t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, unit, 0] }) : 0;
  const opacity = moving ? t.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 1, 0] }) : 1;
  return (
    <Layer size={size} style={{ opacity, transform: [{ translateY }, { translateX }] }}>
      {flake ? <Circle cx={x} cy={25} r={1.4} fill={color} /> : <Line x1={x} y1={24} x2={x - 1} y2={27} stroke={color} strokeWidth={sw * RAIN} strokeLinecap="round" />}
    </Layer>
  );
};

const Bolt = ({ size, color, moving }: { size: number; color: string; moving: boolean }) => {
  const t = useLoop(FLASH_MS, moving);
  const opacity = moving ? t.interpolate({ inputRange: [0, 0.08, 0.16, 0.24, 1], outputRange: [0, 1, 0.2, 1, 0] }) : 1;
  return (
    <Layer size={size} style={{ opacity }}>
      <Path d="M17 22l-3 5h3l-2 4 5-6h-3l2-3z" fill={color} />
    </Layer>
  );
};

const Fog = ({ size, color, moving }: { size: number; color: string; moving: boolean }) => {
  const drift = useLoop(DRIFT_MS, moving);
  const sw = useStroke(size);
  const unit = size / VB;
  const a = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 3 * unit, 0] });
  const b = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -3 * unit, 0] });
  return (
    <>
      <Layer size={size} style={{ transform: [{ translateX: a }] }}>
        <Line x1={6} y1={26} x2={22} y2={26} stroke={color} strokeWidth={sw} strokeLinecap="round" />
      </Layer>
      <Layer size={size} style={{ transform: [{ translateX: b }] }}>
        <Line x1={11} y1={29} x2={27} y2={29} stroke={color} strokeWidth={sw} strokeLinecap="round" />
      </Layer>
    </>
  );
};

/** The picture of one hour and weather. Pops in when it changes. */
export const SkyGlyph = ({ daylight, weather, size }: { daylight: Daylight; weather: Weather; size: number }) => {
  const { theme, C } = useSite();
  const reduce = useReduceMotion();
  const moving = !reduce && theme.ui.motion.roles.enter.duration > 0;
  const pop = useRef(new Animated.Value(moving ? 0 : 1)).current;
  useEffect(() => {
    if (!moving) return;
    pop.setValue(0);
    const m = theme.ui.motion.roles.enter;
    Animated.timing(pop, { toValue: 1, duration: m.duration, easing: Easing.out(Easing.back(2)), useNativeDriver: NATIVE_DRIVER }).start();
  }, [daylight, weather, moving, pop, theme]);
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const night = daylight === 'night';
  const wet = weather === 'rain' || weather === 'storm';
  const cloudy = weather !== 'clear' && weather !== 'fog';
  return (
    <Animated.View style={{ width: size, height: size, opacity: pop, transform: [{ scale }] }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {night ? <Moon size={size} color={C.text} moving={moving} /> : <Sun size={size} color={C.accent} low={daylight === 'dawn' ? 'rise' : daylight === 'dusk' ? 'set' : undefined} moving={moving} />}
      {cloudy ? <Cloud size={size} fill={C.panelAlt} stroke={C.muted} moving={moving} /> : null}
      {wet ? DROPS.map((x, i) => <Fall key={x} size={size} x={x + 2} i={i} ms={FALL_MS} color={C.accent} moving={moving} />) : null}
      {weather === 'snow' ? DROPS.map((x, i) => <Fall key={x} size={size} x={x + 2} i={i} ms={SNOW_MS} color={C.text} flake moving={moving} />) : null}
      {weather === 'storm' ? <Bolt size={size} color={C.accent} moving={moving} /> : null}
      {weather === 'fog' ? <Fog size={size} color={C.muted} moving={moving} /> : null}
    </Animated.View>
  );
};

/** A light sweeping once under the header each time the sky changes. */
export const SkySweep = () => {
  const { theme, C } = useSite();
  const { ambient } = useSiteAmbient();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const t = useRef(new Animated.Value(1)).current;
  const shown = useRef(ambient);
  // Sweep only when the sky itself changes (not on first paint or a resize).
  useEffect(() => {
    if (shown.current === ambient) return;
    shown.current = ambient;
    if (reduce) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: theme.ui.motion.roles.overlayIn.duration * STAGGER, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE_DRIVER }).start();
  }, [ambient, reduce, t, theme]);
  const beam = width / STAGGER;
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [-beam, width] });
  const opacity = t.interpolate({ inputRange: [0, 0.9, 1], outputRange: [1, 1, 0] });
  return (
    <View pointerEvents="none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: theme.ui.space.hairline, overflow: 'hidden' }}>
      <Animated.View style={{ width: beam, height: '100%', backgroundColor: C.accent, borderRadius: theme.ui.space.hairline, opacity, transform: [{ translateX }] }} />
    </View>
  );
};

const SOURCE_LABEL = { clock: 'by your clock', local: 'your weather', preview: 'preview' } as const;

/** The header control: glyph + name; opens a menu to preview another sky or use the real one. */
export const Sky = () => {
  const { theme, C } = useSite();
  const { ambient, source, status, preview, followClock, locate } = useSiteAmbient();
  const [open, setOpen] = useState(false);
  const sp = theme.ui.space;
  const name = `${DAYLIGHT_LABEL[ambient.daylight]} · ${WEATHER_LABEL[ambient.weather]}`;
  // The menu fits the window: never wider than it, shifted left when the chip sits near the right edge.
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const menuWidth = Math.min((theme.type.body.fontSize ?? 0) * MENU_EMS, windowWidth - sp.gutter * 2);
  const anchor = useRef<View>(null);
  const [shift, setShift] = useState(0);
  // Opens towards the roomier side: down from the header, up from the footer at the page's end.
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!open) return;
    anchor.current?.measureInWindow((x, y, _w, h) => {
      setShift(Math.min(0, windowWidth - sp.gutter - (x + menuWidth)));
      setUp(y + h / 2 > windowHeight / 2);
    });
  }, [open, windowWidth, windowHeight, menuWidth, sp.gutter]);
  return (
    <View ref={anchor} style={{ zIndex: 10 }}>
      <Tap label={`Site dressed for ${name}, ${SOURCE_LABEL[source]}. Change`} expanded={open} onPress={() => setOpen((o) => !o)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.inline, minHeight: theme.system.size.chip, paddingHorizontal: sp.inline, borderRadius: theme.shape.chip, borderWidth: theme.system.border.width, borderColor: open ? C.accent : C.border, backgroundColor: C.panel }}>
          <SkyGlyph daylight={ambient.daylight} weather={ambient.weather} size={theme.ui.icon.lg} />
          <View style={{ flexShrink: 1 }}>
            <T role="caption" bold>{name}</T>
            <T role="micro" faint>{SOURCE_LABEL[source]}</T>
          </View>
        </View>
      </Tap>
      {open ? (
        <View
          style={{
            position: 'absolute',
            ...(up ? { bottom: '100%', marginBottom: sp.inline } : { top: '100%', marginTop: sp.inline }),
            left: shift,
            width: menuWidth,
            padding: sp.inset,
            gap: sp.stack,
            backgroundColor: C.panel,
            borderRadius: theme.shape.surface,
            borderWidth: theme.system.border.width,
            borderColor: C.border,
          }}
        >
          <T role="caption" muted>Colours, light or dark and motion follow the sky. Layout and type stay the same.</T>
          <Eyebrow>Time of day</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.inline }}>
            {DAYLIGHTS.map((d) => <Pill key={d} label={DAYLIGHT_LABEL[d]} active={ambient.daylight === d} onPress={() => preview({ daylight: d })} />)}
          </View>
          <Eyebrow>Weather</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.inline }}>
            {WEATHERS.map((w) => <Pill key={w} label={WEATHER_LABEL[w]} active={ambient.weather === w} onPress={() => preview({ weather: w })} />)}
          </View>
          {/* Secondary: the page under the menu keeps its one main button (design check: one-primary). */}
          <Btn label={status === 'asking' ? 'Finding your sky…' : 'Use my weather'} onPress={locate} />
          {status === 'denied' ? <T role="micro" color={C.bad}>Location is blocked. Pick a sky above instead.</T> : null}
          {status === 'failed' ? <T role="micro" color={C.bad}>Weather is not available right now.</T> : null}
          <T role="micro" faint>Your location is rounded to about 10 km and sent only to Open-Meteo. Nothing is stored.</T>
          {source === 'preview' ? <Link label="Back to the real sky" onPress={followClock} /> : null}
        </View>
      ) : null}
    </View>
  );
};

/** Menu width, in body-text lines. */
const MENU_EMS = 20;
