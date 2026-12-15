import { useId } from 'react';
import { useUsageReport } from '../../runtime/design-registry';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../../runtime/theme';
import { Txt } from './primitives';

/** Small SVG charts drawn from tokens. No chart library, no hardcoded colours. */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Arcs and bars cap the way the brand's progress bars end. */
const capOf = (ends: string | undefined): 'round' | 'butt' => (ends === 'square' ? 'butt' : 'round');

/** Horizontal guide lines behind a chart: a quarter, half and three quarters up. */
const GRID_STOPS = [0.25, 0.5, 0.75] as const;

/** A smooth path through the points (Catmull-Rom as cubic Béziers), so the curve passes through every value. */
const smoothPath = (pts: readonly (readonly [number, number])[]): string => {
  const d = [`M ${pts[0]![0]} ${pts[0]![1]}`];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d.push(`C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`);
  }
  return d.join(' ');
};

/** Progress ring. `value` 0..1 (values above 1 show as full in the warning colour). */
/** SVG coordinate width for line charts (they scale to 100% of the container); not a screen size. */
const VIEW_WIDTH = 300;
/** Ring label scales with the ring: a quarter of its diameter, leading a little looser. */
const RING_LABEL = 4.2;

export const Ring = ({ value, size: px, stroke: sw, color, label, sub }: { value: number; size?: number; stroke?: number; color?: string; label?: string; sub?: string }) => {
  useUsageReport('chart', { label: label ?? '' });
  const theme = useTheme();
  const size = px ?? theme.ui.ring.sm;
  const stroke = sw ?? theme.ui.track.thick;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const over = value > 1;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.colors.surfaceSunken} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? theme.colors.danger : color ?? theme.colors.brand}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap={capOf(theme.genes.progress?.ends)}
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - clamp01(value))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {/* The centre figure uses a type role (stat on big rings, title on small), never a size computed from the ring. */}
      {label ? <Txt variant={size / RING_LABEL >= theme.ui.type.stat.size ? 'stat' : 'title'}>{label}</Txt> : null}
      {sub ? <Txt variant="micro">{sub}</Txt> : null}
    </View>
  );
};

/** Concentric rings, outermost first. */
export const RingStack = ({ rings, size: px }: { rings: { value: number; color: string }[]; size?: number }) => {
  const theme = useTheme();
  const size = px ?? theme.ui.ring.md;
  const stroke = theme.ui.track.thick;
  const gap = theme.ui.space.tight;
  return (
    <Svg width={size} height={size}>
      {rings.map((ring, i) => {
        const r = size / 2 - stroke / 2 - i * (stroke + gap);
        const c = 2 * Math.PI * r;
        return (
          <G key={i}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.colors.surfaceSunken} strokeWidth={stroke} fill="none" />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={ring.value > 1 ? theme.colors.danger : ring.color}
              strokeWidth={stroke}
              fill="none"
              strokeLinecap={capOf(theme.genes.progress?.ends)}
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
export const Gauge = ({ value, size: px, label, sub }: { value: number; size?: number; label: string; sub?: string }) => {
  const theme = useTheme();
  const size = px ?? theme.ui.ring.lg;
  const stroke = theme.ui.ring.stroke;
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
  const color = value >= 75 ? theme.colors.success : value >= 55 ? theme.colors.brand : theme.colors.danger;
  return (
    <View style={{ width: size, height: size * 0.86, alignItems: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Path d={arc(start, start + sweep)} stroke={theme.colors.surfaceSunken} strokeWidth={stroke} fill="none" strokeLinecap={capOf(theme.genes.progress?.ends)} />
        {value > 0 ? <Path d={arc(start, end)} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap={capOf(theme.genes.progress?.ends)} /> : null}
      </Svg>
      <View style={{ position: 'absolute', top: size * 0.3, alignItems: 'center' }}>
        <Txt variant="number">{label}</Txt>
        {sub ? <Txt variant="label">{sub}</Txt> : null}
      </View>
    </View>
  );
};

/**
 * Line chart. Its genes choose a smooth curve or straight segments, a soft
 * area under the line or none, guide lines or none, and dots on every point,
 * the latest only, or none. Give it an `accessibilityLabel` (what the line
 * says: "Done per day, up from 2 to 5") and it is one image to screen readers;
 * without one it is decoration. Every chart has its own gradient, so two on one
 * web page never share one.
 */
export const LineChart = ({
  values,
  height: h,
  viewWidth = VIEW_WIDTH,
  showDots = true,
  accessibilityLabel,
}: {
  values: number[];
  height?: number;
  viewWidth?: number;
  showDots?: boolean;
  /** What the chart shows, in words. */
  accessibilityLabel?: string;
}) => {
  const theme = useTheme();
  const id = `area${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const height = h ?? theme.ui.chart.md;
  const width = viewWidth;
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = theme.ui.track.thick;
  const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (width - pad * 2), pad + (1 - (v - min) / span) * (height - pad * 2)] as const);
  const genes = theme.genes.chart;
  const smooth = genes?.line !== 'straight';
  const stroke = smooth ? smoothPath(pts) : `M ${pts.map(([x, y]) => `${x} ${y}`).join(' L ')}`;
  const area = `${stroke} L ${pts[pts.length - 1]![0]} ${height} L ${pts[0]![0]} ${height} Z`;
  const dots = !showDots ? 'none' : genes?.dots ?? 'last';
  const chart = (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {/* The area under the line takes the second brand colour (the accent when the brand has one colour). */}
          <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.35} />
          <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {genes?.grid === 'lines'
        ? GRID_STOPS.map((f) => <Path key={f} d={`M 0 ${height * f} L ${width} ${height * f}`} stroke={theme.colors.outline} strokeWidth={StyleSheet.hairlineWidth} />)
        : null}
      {genes?.fill === 'none' ? null : <Path d={area} fill={`url(#${id})`} />}
      <Path d={stroke} fill="none" stroke={theme.colors.brand} strokeWidth={theme.ui.track.line + theme.system.iconStroke / 4} strokeLinejoin="round" strokeLinecap={capOf(theme.genes.progress?.ends)} />
      {dots === 'none'
        ? null
        : pts.map(([x, y], i) =>
            dots === 'all' || i === pts.length - 1 ? <Circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? theme.ui.track.thick : theme.ui.track.line} fill={theme.colors.brand} /> : null,
          )}
    </Svg>
  );
  return accessibilityLabel ? (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      {chart}
    </View>
  ) : (
    <View aria-hidden importantForAccessibility="no-hide-descendants">{chart}</View>
  );
};

/** A small line without dots (a trend in a stat tile). Decoration unless it has an `accessibilityLabel`. */
export const Sparkline = ({ values, accessibilityLabel }: { values: number[]; /** What the trend shows, in words. */ accessibilityLabel?: string }) => {
  const theme = useTheme();
  return <LineChart values={values} height={theme.ui.avatar.sm} viewWidth={VIEW_WIDTH / 2} showDots={false} accessibilityLabel={accessibilityLabel} />;
};

/** Filled share of a capacity, e.g. class spots. */
export const CapacityBar = ({ used, total }: { used: number; total: number }) => {
  const theme = useTheme();
  const share = total === 0 ? 1 : used / total;
  return (
    <View style={{ height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: theme.colors.surfaceSunken, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(clamp01(share) * 100)}%`, height: theme.ui.track.thin, backgroundColor: share >= 1 ? theme.colors.danger : share > 0.8 ? theme.colors.brand : theme.colors.success }} />
    </View>
  );
};
