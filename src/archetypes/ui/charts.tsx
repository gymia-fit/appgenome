import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';
import { useTheme } from '../../runtime/theme';
import { Txt } from './primitives';

/** Small SVG charts drawn from tokens. No chart library, no hardcoded colours. */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Progress ring. `value` 0..1 (values above 1 show as full in the warning colour). */
export const Ring = ({ value, size = 64, stroke = 8, color, label, sub }: { value: number; size?: number; stroke?: number; color?: string; label?: string; sub?: string }) => {
  const theme = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const over = value > 1;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.colors.surfaceAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? theme.colors.danger : color ?? theme.colors.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - clamp01(value))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {label ? <Txt variant="title" style={{ fontSize: size / 4.2, lineHeight: size / 3.6 }}>{label}</Txt> : null}
      {sub ? <Txt variant="label" style={{ fontSize: 9 }}>{sub}</Txt> : null}
    </View>
  );
};

/** Concentric rings, outermost first. */
export const RingStack = ({ rings, size = 120 }: { rings: { value: number; color: string }[]; size?: number }) => {
  const theme = useTheme();
  const stroke = 9;
  const gap = 3;
  return (
    <Svg width={size} height={size}>
      {rings.map((ring, i) => {
        const r = size / 2 - stroke / 2 - i * (stroke + gap);
        const c = 2 * Math.PI * r;
        return (
          <G key={i}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.colors.surfaceAlt} strokeWidth={stroke} fill="none" />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={ring.value > 1 ? theme.colors.danger : ring.color}
              strokeWidth={stroke}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${c} ${c}`}
              strokeDashoffset={c * (1 - clamp01(ring.value))}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </G>
        );
      })}
    </Svg>
  );
};

/** 240-degree gauge, 0..100. */
export const Gauge = ({ value, size = 150, label, sub }: { value: number; size?: number; label: string; sub?: string }) => {
  const theme = useTheme();
  const stroke = 12;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const start = 150;
  const sweep = 240;
  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${cx + r * Math.cos(rad)} ${cy + r * Math.sin(rad)}`;
  };
  const arc = (from: number, to: number) => `M ${point(from)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
  const end = start + (sweep * clamp01(value / 100));
  const color = value >= 75 ? theme.colors.success : value >= 55 ? theme.colors.accent : theme.colors.danger;
  return (
    <View style={{ width: size, height: size * 0.86, alignItems: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Path d={arc(start, start + sweep)} stroke={theme.colors.surfaceAlt} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        {value > 0 ? <Path d={arc(start, end)} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" /> : null}
      </Svg>
      <View style={{ position: 'absolute', top: size * 0.3, alignItems: 'center' }}>
        <Txt variant="number">{label}</Txt>
        {sub ? <Txt variant="label">{sub}</Txt> : null}
      </View>
    </View>
  );
};

/** Line chart with soft area fill. */
export const LineChart = ({ values, height = 120, width = 300, showDots = true }: { values: number[]; height?: number; width?: number; showDots?: boolean }) => {
  const theme = useTheme();
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 6;
  const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (width - pad * 2), pad + (1 - (v - min) / span) * (height - pad * 2)] as const);
  const line = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `M ${pts[0]![0]} ${height} L ${pts.map(([x, y]) => `${x} ${y}`).join(' L ')} L ${pts[pts.length - 1]![0]} ${height} Z`;
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.35} />
          <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={area} fill="url(#area)" />
      <Polyline points={line} fill="none" stroke={theme.colors.accent} strokeWidth={2.5} strokeLinejoin="round" />
      {showDots ? pts.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 4.5 : 2.5} fill={theme.colors.accent} />) : null}
    </Svg>
  );
};

export const Sparkline = ({ values, height = 32 }: { values: number[]; height?: number }) => <LineChart values={values} height={height} width={120} showDots={false} />;

/** Filled share of a capacity, e.g. class spots. */
export const CapacityBar = ({ used, total }: { used: number; total: number }) => {
  const theme = useTheme();
  const share = total === 0 ? 1 : used / total;
  return (
    <View style={{ height: 5, borderRadius: 3, backgroundColor: theme.colors.surfaceAlt, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(clamp01(share) * 100)}%`, height: 5, backgroundColor: share >= 1 ? theme.colors.danger : share > 0.8 ? theme.colors.accent : theme.colors.success }} />
    </View>
  );
};
