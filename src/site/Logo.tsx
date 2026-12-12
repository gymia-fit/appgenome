import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { NATIVE_DRIVER } from '../archetypes/ui/motion';
import { Txt } from '../archetypes/ui/primitives';
import { useReduceMotion } from '../runtime/a11y';
import { useApp } from '../runtime/app-context';
import { useTheme } from '../runtime/theme';
import { markOf, type Motif } from './mark';

/**
 * A logo grown from the brand: the mark's motif, count and angle come from
 * the brand's fingerprint, its corner from the brand's shape, its colours
 * from the palette, the wordmark from the display face. Shuffle the site
 * and a new brand gets a new logo; the same brand always gets the same one.
 */

/** The mark's own units. */
const U = 24;
const C = U / 2;

const Glyph = ({ motif, count, ink, stroke }: { motif: Motif; count: number; ink: string; stroke: number }) => {
  const step = (U - 2 * 5) / (count - 1);
  switch (motif) {
    case 'helix': {
      const pts = (phase: number) =>
        Array.from({ length: 9 }, (_, i) => {
          const y = 4 + i * 2;
          return `${i === 0 ? 'M' : 'L'}${(C + Math.sin(i / 1.3 + phase) * 6).toFixed(2)},${y}`;
        }).join(' ');
      return (
        <G>
          <Path d={pts(0)} stroke={ink} strokeWidth={stroke} fill="none" strokeLinecap="round" />
          <Path d={pts(Math.PI)} stroke={ink} strokeWidth={stroke} fill="none" strokeLinecap="round" />
          {Array.from({ length: count }, (_, i) => {
            const y = 5 + i * ((U - 10) / (count - 1));
            return <Line key={i} x1={C - 3} y1={y} x2={C + 3} y2={y} stroke={ink} strokeWidth={stroke * 0.7} strokeLinecap="round" />;
          })}
        </G>
      );
    }
    case 'stack':
      return (
        <G>
          {Array.from({ length: count }, (_, i) => (
            <Line key={i} x1={5 + i * 1.5} y1={5 + i * step} x2={U - 5 - (count - 1 - i) * 1.5} y2={5 + i * step} stroke={ink} strokeWidth={stroke * 1.3} strokeLinecap="round" />
          ))}
        </G>
      );
    case 'orbit':
      return (
        <G>
          <Circle cx={C} cy={C} r={7} stroke={ink} strokeWidth={stroke} fill="none" />
          {Array.from({ length: count - 1 }, (_, i) => {
            const a = (i / (count - 1)) * Math.PI * 2;
            return <Circle key={i} cx={C + Math.cos(a) * 7} cy={C + Math.sin(a) * 7} r={1.8} fill={ink} />;
          })}
          <Circle cx={C} cy={C} r={2.4} fill={ink} />
        </G>
      );
    case 'chevron':
      return (
        <G>
          {Array.from({ length: count }, (_, i) => {
            const y = 6 + i * ((U - 12) / (count - 1));
            return <Path key={i} d={`M6,${y + 3} L${C},${y - 2} L${U - 6},${y + 3}`} stroke={ink} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
          })}
        </G>
      );
    case 'grid':
      return (
        <G>
          {Array.from({ length: count * count }, (_, i) => {
            const x = 5 + (i % count) * step;
            const y = 5 + Math.floor(i / count) * step;
            const big = (i + count) % 3 === 0;
            return <Circle key={i} cx={x} cy={y} r={big ? 1.9 : 1.1} fill={ink} />;
          })}
        </G>
      );
    case 'petal':
      return (
        <G>
          {Array.from({ length: count + 1 }, (_, i) => (
            <Path key={i} d={`M${C},${C} C${C - 4},${C - 5} ${C - 2},${C - 9} ${C},${C - 9} C${C + 2},${C - 9} ${C + 4},${C - 5} ${C},${C}z`} fill={ink} transform={`rotate(${(360 / (count + 1)) * i} ${C} ${C})`} />
          ))}
        </G>
      );
  }
};

export const SiteLogo = ({ name }: { name: string }) => {
  const theme = useTheme();
  const { spec } = useApp();
  const reduce = useReduceMotion();
  const size = theme.ui.brandmark;
  const { motif, count, angle } = markOf(spec.fingerprint);
  const pop = useRef(new Animated.Value(1)).current;
  const shown = useRef(spec.fingerprint);
  // A new brand: the old mark spins out of the way and the new one pops in.
  useEffect(() => {
    if (shown.current === spec.fingerprint) return;
    shown.current = spec.fingerprint;
    if (reduce) return;
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: theme.ui.motion.roles.enter.duration * 3, easing: Easing.out(Easing.back(1.6)), useNativeDriver: NATIVE_DRIVER }).start();
  }, [spec.fingerprint, reduce, pop, theme]);
  const rotate = pop.interpolate({ inputRange: [0, 1], outputRange: ['-120deg', '0deg'] });
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const radius = Math.min(theme.shape.tile, size / 2) * (U / size);
  const stroke = theme.system.iconStroke;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline }} accessible accessibilityRole="image" accessibilityLabel={`${name} logo`}>
      <Animated.View style={{ width: size, height: size, opacity: pop, transform: [{ rotate }, { scale }] }}>
        <Svg width={size} height={size} viewBox={`0 0 ${U} ${U}`}>
          <Rect x={0} y={0} width={U} height={U} rx={radius} fill={theme.colors.accent} />
          <G transform={`rotate(${angle} ${C} ${C})`}>
            <Glyph motif={motif} count={count} ink={theme.colors.onAccent} stroke={stroke} />
          </G>
        </Svg>
      </Animated.View>
      <Txt variant="headline" style={{ fontFamily: theme.type.title.fontFamily, fontWeight: theme.type.title.fontWeight, textTransform: theme.type.title.textTransform }}>
        {name}
      </Txt>
    </View>
  );
};
