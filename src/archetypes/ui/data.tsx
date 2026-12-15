import { memo, useRef, useState, type ReactNode } from 'react';
import { useUsageReport } from '../../runtime/design-registry';
import { View } from 'react-native';
import { seriesColors } from '../../engine/color';
import { useStrings } from '../../runtime/strings';
import { useTheme } from '../../runtime/theme';
import { RadioGroup, Sheet } from './controls';
import { Swatch } from './kit';
import { Chip, ProgressLine, Row, Txt } from './primitives';

/**
 * Data patterns: a quantity against a limit, a whole split into parts, and a
 * filter with more options than fit. Domain-free: a budget, a storage quota, a
 * weekly goal and a step count are all a Meter; spending by category, time by
 * project and votes by option are all a Breakdown. Each one carries its own
 * state (over, nearly, met) so a screen never has to build it from pieces.
 */

export type DataStatus = 'success' | 'warning' | 'danger';

/** The share of the limit from which a Meter says "nearly" (warning) when more is worse. */
const NEAR = 0.85;

const fmt = (n: number) => String(n);
const percent = (share: number) => `${Math.round(share * 100)}%`;

/**
 * A quantity against a limit: the label, "value of max", a bar, what is left or
 * how far past it, and the share. When more is worse (a budget, a quota) it is
 * warning from `near` and danger past the limit; when more is better (a goal) it
 * is success once met. The bar stops at full; the words say how far over.
 */
export const Meter = memo(({
  label,
  value,
  max,
  format = fmt,
  leading,
  caption,
  more = 'worse',
  near = NEAR,
}: {
  label: string;
  value: number;
  max: number;
  /** How an amount is written ("€9.50", "3.2 GB"). Defaults to the plain number. */
  format?: (n: number) => string;
  /** A leading visual (an IconTile). */
  leading?: ReactNode;
  /** One more fact under the label ("Groceries · this month"). */
  caption?: string;
  /** Whether going up is bad news (a budget, a quota) or the aim (a goal). */
  more?: 'worse' | 'better';
  /** The share of the limit from which a budget reads "nearly" (0 to 1). */
  near?: number;
}) => {
  useUsageReport('meter', { label, max });
  const theme = useTheme();
  const t = useStrings();
  const share = max > 0 ? value / max : 0;
  const status: DataStatus | null = more === 'worse' ? (value > max ? 'danger' : share >= near ? 'warning' : null) : share >= 1 ? 'success' : null;
  const rest = Math.abs(max - value);
  const restText = value > max ? t.over(format(rest)) : t.left(format(rest));
  const amount = t.of(format(value), format(max));
  return (
    <View accessible accessibilityLabel={`${label}, ${amount}, ${restText}, ${percent(share)}`} style={{ gap: theme.ui.space.inline }}>
      <Row gap="stack">
        {leading}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="headline" numberOfLines={2}>{label}</Txt>
          {caption ? <Txt variant="caption" numberOfLines={2}>{caption}</Txt> : null}
        </View>
        <Txt variant="caption" style={{ fontVariant: ['tabular-nums'] }}>{amount}</Txt>
      </Row>
      <ProgressLine value={Math.min(1, share)} color={status ? theme.colors[status] : undefined} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt variant="caption" color={status ? theme.colors[status] : undefined}>{restText}</Txt>
        <Txt variant="caption" style={{ fontVariant: ['tabular-nums'] }}>{percent(share)}</Txt>
      </Row>
    </View>
  );
});
Meter.displayName = 'Meter';

export type BreakdownItem = { label: string; value: number };

/**
 * A whole split into parts: one bar of the shares, then a legend row per part
 * with its colour, its amount and its share. The colours come from the brand
 * (seriesColors: the brand first, then evenly spread hues, each 3:1 on the
 * surface), so an app never types a colour per category. Largest part first.
 */
export const Breakdown = memo(({ items, format = fmt, label }: { items: readonly BreakdownItem[]; format?: (n: number) => string; label: string }) => {
  const theme = useTheme();
  const parts = [...items].filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const total = parts.reduce((s, i) => s + i.value, 0);
  const colors = seriesColors(theme.colors.brand, theme.colors.surface, parts.length);
  const h = theme.ui.track.thick;
  return (
    <View accessibilityLabel={label} style={{ gap: theme.ui.space.stack }}>
      {/* Chart series walk the hue circle on purpose (seriesColors): marked so the off-palette rule knows. */}
      <View {...({ dataSet: { agSeries: '1' } } as object)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height: h, gap: theme.ui.space.hairline, borderRadius: h / 2, overflow: 'hidden' }}>
        {/* The share is read out first: Reanimated's Babel plugin warns on any \`x.value\` written inside a style. */}
        {parts.map(({ label: part, value: share }, i) => <View key={part} style={{ flex: share, backgroundColor: colors[i] }} />)}
      </View>
      <View style={{ gap: theme.ui.space.inline }}>
        {parts.map((p, i) => (
          <View key={p.label} accessible accessibilityLabel={`${p.label}, ${format(p.value)}, ${percent(total ? p.value / total : 0)}`}>
            <Row gap="inline">
              <Swatch color={colors[i]!} />
              <Txt variant="body" numberOfLines={2} style={{ flex: 1, minWidth: 0 }}>{p.label}</Txt>
              <Txt variant="body" style={{ fontVariant: ['tabular-nums'] }}>{format(p.value)}</Txt>
              <Txt variant="caption" style={{ fontVariant: ['tabular-nums'], minWidth: theme.ui.icon.lg, textAlign: 'right' }}>{percent(total ? p.value / total : 0)}</Txt>
            </Row>
          </View>
        ))}
      </View>
    </View>
  );
});
Breakdown.displayName = 'Breakdown';

/**
 * One line of filter chips, never more: the first `max` options (the chosen one
 * always among them), and a "More (n)" chip that opens the rest in a sheet. Thirteen
 * categories do not take half a phone screen. Only chips that fit whole are shown:
 * one cut at the edge ("Be" for "Bedroom") reads as a broken word, so it goes behind More too.
 */
export const FilterBar = <T extends string>({
  options,
  value,
  onChange,
  label,
  max = 4,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** What is being filtered, the sheet's title ("Category"). */
  label: string;
  /** How many chips show before the rest go behind More. */
  max?: number;
}) => {
  const theme = useTheme();
  const t = useStrings();
  const [open, setOpen] = useState(false);
  const first = options.slice(0, max);
  const chosen = options.find((o) => o.value === value);
  // The chosen option is always on show: it takes the last place when it lives behind More.
  const wanted = chosen && !first.includes(chosen) ? [...first.slice(0, -1), chosen] : first;
  // Widths as laid out (kept once measured), and the room the line has beside More.
  const widths = useRef(new Map<string, number>());
  const [room, setRoom] = useState(0);
  const [, remeasured] = useState(0);
  const gap = theme.ui.space.inline;
  const fits = (list: typeof wanted) => list.reduce((sum, o, i) => sum + (widths.current.get(o.value) ?? 0) + (i ? gap : 0), 0) <= room;
  const measured = room > 0 && wanted.every((o) => widths.current.has(o.value));
  // Drop from the end (never the chosen one) until what is left fits whole.
  let shown = wanted;
  while (measured && shown.length > 1 && !fits(shown)) {
    const drop = [...shown].reverse().find((o) => o.value !== value) ?? shown[shown.length - 1]!;
    shown = shown.filter((o) => o !== drop);
  }
  const rest = options.length - shown.length;
  return (
    <>
      {/* More sits outside the line, so it is never cut off at the edge. */}
      <View accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap }}>
        <View onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap, overflow: 'hidden' }}>
          {(measured ? shown : wanted).map((o) => (
            <View
              key={o.value}
              onLayout={(e) => {
                if (widths.current.get(o.value) === e.nativeEvent.layout.width) return;
                widths.current.set(o.value, e.nativeEvent.layout.width);
                remeasured((n) => n + 1);
              }}
              style={measured ? null : { flexShrink: 0 }}
            >
              <Chip label={o.label} active={o.value === value} onPress={() => onChange(o.value)} />
            </View>
          ))}
        </View>
        {rest > 0 ? <Chip label={t.more(rest)} onPress={() => setOpen(true)} /> : null}
      </View>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <RadioGroup
          label={label}
          value={value}
          options={options}
          onChange={(v) => {
            onChange(v);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
};
