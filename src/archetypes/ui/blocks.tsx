import { memo, type ReactNode } from 'react';
import { useUsageReport } from '../../runtime/design-registry';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme, type Theme } from '../../runtime/theme';
import { useStrings } from '../../runtime/strings';
import { useMeasuredWidth } from './measure';
import { Sparkline } from './charts';
import { Icon, SectionHeader } from './kit';
import { Row, Tap, Txt } from './primitives';

/**
 * Pattern components real fitness apps lean on: stat tiles, horizontal shelves,
 * step indicators, week strips, timelines and a month calendar. Each reads its
 * genes from the genome and its sizes from `theme.ui`.
 */

/** A light tap of confirmation (set logged, class booked). Strength from the brand's motion; none for still brands and on web. */
export const haptic = (theme: Theme, kind: 'confirm' | 'select' = 'confirm') => {
  if (Platform.OS === 'web' || theme.ui.haptic === 'none') return;
  if (kind === 'select') void Haptics.selectionAsync();
  else void Haptics.impactAsync(theme.ui.haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
};

/**
 * One number with its label and, by gene, its trend: an arrow with the change,
 * a sparkline, or nothing. Genes: layout (stacked or inline) and trend.
 */
export const StatTile = memo(({
  label,
  value,
  unit,
  delta,
  series,
  better = 'up',
  flex = true,
  tone,
  caption,
}: {
  label: string;
  value: string | number;
  unit?: string;
  /** Change against the previous period, in the value's unit. */
  delta?: number;
  /** Recent values, oldest first, for the spark trend. */
  series?: number[];
  /** Which direction is good news (body weight: down). */
  better?: 'up' | 'down';
  flex?: boolean;
  /** A status for the number itself (spent more than earned: danger). The status colours read 4.5:1 on the tile. */
  tone?: 'success' | 'warning' | 'danger';
  /** One more fact under the number ("of 2,000 budget", "3 accounts"). */
  caption?: string;
}) => {
  useUsageReport('stat-tile', { label, tone: tone ?? '', caption: caption ?? '' });
  const theme = useTheme();
  const g = theme.genes['stat-tile'] ?? {};
  const [width, onLayout] = useMeasuredWidth();
  // Inline needs room for label and number side by side; three to a row on a phone stack instead.
  const inline = g.layout === 'inline' && width >= 2 * theme.ui.column.wide;
  const trend = g.trend ?? 'arrow';
  const good = delta === undefined || delta === 0 ? null : (delta > 0) === (better === 'up');
  const deltaColor = good === null ? theme.colors.onSurfaceMuted : good ? theme.colors.success : theme.colors.danger;
  // The figure keeps its size while it fits; then a smaller size; then the unit goes under it, never cut off.
  const figure = `${value}${unit ? ` ${unit}` : ''}`;
  const size = statFits(theme, figure, width) ? 'stat' : 'title';
  const unitBelow = Boolean(unit) && size === 'title' && !statFits(theme, figure, width, 'title');
  const ink = tone ? theme.colors[tone] : undefined;
  const number = unitBelow ? (
    <View>
      <Txt variant="title" numberOfLines={1} color={ink}>{value}</Txt>
      <Txt variant="caption">{unit}</Txt>
    </View>
  ) : (
    <Txt variant={size} numberOfLines={1} color={ink}>
      {value}
      {unit ? <Txt variant="caption">{` ${unit}`}</Txt> : null}
    </Txt>
  );
  const trendView =
    trend === 'spark' && series && series.length > 1 ? (
      <Sparkline values={series} />
    ) : trend === 'arrow' && delta !== undefined && delta !== 0 ? (
      <Row gap="hairline">
        <Icon name={delta > 0 ? 'trend-up' : 'trend-down'} size="sm" color={deltaColor} />
        <Txt variant="caption" color={deltaColor}>{`${delta > 0 ? '+' : ''}${delta}${unit ? ` ${unit}` : ''}`}</Txt>
      </Row>
    ) : null;
  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}${caption ? `, ${caption}` : ''}${delta ? `, ${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)}` : ''}`}
      style={[
        theme.surface(1),
        { borderRadius: theme.shape.surface, padding: theme.ui.space.inset, gap: theme.ui.space.tight, minWidth: theme.ui.column.narrow },
        flex ? { flex: 1 } : null,
      ]}
    >
      {inline ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Txt>
          {number}
        </Row>
      ) : (
        <>
          <Txt variant="caption" numberOfLines={1}>{label}</Txt>
          {number}
        </>
      )}
      {caption ? <Txt variant="caption" numberOfLines={2}>{caption}</Txt> : null}
      {trendView}
    </View>
  );
});
StatTile.displayName = 'StatTile';

/**
 * Horizontal shelf with snap and a visible peek of the next card (the cue that
 * it scrolls). Genes: peek (cards run to the screen edge, or stop inside the
 * gutter) and card (wide landscape cards or tall portrait ones, two per view).
 */
export const Shelf = <T,>({
  title,
  action,
  onAction,
  items,
  keyOf,
  render,
}: {
  title?: string;
  action?: string;
  onAction?: () => void;
  items: readonly T[];
  keyOf: (item: T) => string;
  /** Renders one card at the width and height the genome chose. */
  render: (item: T, size: { width: number; height: number }) => ReactNode;
}) => {
  useUsageReport('shelf', { count: items.length, title: title ?? '' });
  const theme = useTheme();
  const g = theme.genes.shelf ?? {};
  const [width, onLayout] = useMeasuredWidth();
  const gap = theme.ui.space.stack;
  const gutter = theme.ui.space.gutter;
  const edge = g.peek !== 'inset';
  const tall = g.card === 'tall';
  const view = width + (edge ? 2 * gutter : 0);
  const cardWidth = tall ? Math.floor((view - gutter - theme.ui.shelf.peek - gap) / 2) : Math.floor(view - gutter - theme.ui.shelf.peek - gap);
  const height = Math.round(cardWidth / (tall ? theme.ui.shelf.tallAspect : theme.ui.shelf.wideAspect));
  return (
    <View style={{ gap: theme.ui.space.stack }} onLayout={onLayout}>
      {title ? <SectionHeader title={title} action={action} onAction={onAction} /> : null}
      {width > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + gap}
          decelerationRate="fast"
          style={edge ? { marginHorizontal: -gutter } : null}
          contentContainerStyle={{ gap, paddingHorizontal: edge ? gutter : 0 }}
        >
          {items.map((item) => (
            <View key={keyOf(item)} style={{ width: cardWidth }}>
              {render(item, { width: cardWidth, height })}
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
};

/**
 * Where the member is in a short flow (a pager). Every part is a gene, so each
 * brand draws it differently and the rules keep the mix sound:
 * - style: round dots, square-ended dashes, one segmented bar, or words;
 * - marker: the current step stretched, grown, ringed, underlined (sub) or only coloured
 *   (with words it sits at their left);
 * - trail: steps done keep the accent, or only the current one is lit;
 * - caption: a "2/4" count beside the marks.
 */
export const StepIndicator = ({ step, count }: { step: number; count: number }) => {
  useUsageReport('step-indicator', { count });
  const theme = useTheme();
  const g = theme.genes['step-indicator'] ?? {};
  const style = g.style ?? 'dots';
  const marker = g.marker ?? 'stretch';
  const label = useStrings().step(step + 1, count);
  const { dot, track } = theme.ui;
  const accent = theme.colors.brand;
  const rest = theme.colors.surfaceSunken;
  const caption = g.caption === 'count' ? (
    <Txt variant="micro" color={theme.colors.onSurfaceMuted} style={{ fontVariant: ['tabular-nums'] }}>{`${step + 1}/${count}`}</Txt>
  ) : null;
  const sub = (on: boolean, width: number) => <View style={{ width, height: track.line, borderRadius: track.line / 2, backgroundColor: on ? accent : 'transparent' }} />;

  if (style === 'numbers') {
    // The marker at the left of the words: the brand's mark for "you are here".
    const lead =
      marker === 'sub' ? null : (
        <View
          style={{
            width: marker === 'stretch' ? dot * 2.5 : marker === 'grow' ? dot * 1.25 : dot,
            height: marker === 'grow' ? dot * 1.25 : dot,
            borderRadius: dot,
            backgroundColor: marker === 'ring' ? 'transparent' : accent,
            borderWidth: marker === 'ring' ? track.line : 0,
            borderColor: accent,
          }}
        />
      );
    return (
      <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={1} aria-valuemax={count} aria-valuenow={step + 1} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.tight }}>
        {lead}
        <View style={{ gap: theme.ui.space.hairline }}>
          <Txt variant="label" style={{ fontVariant: ['tabular-nums'] }}>{label}</Txt>
          {marker === 'sub' ? sub(true, dot * 3) : null}
        </View>
      </View>
    );
  }

  const bar = style === 'bar';
  const h = bar ? track.thin : style === 'dashes' ? track.thin : dot;
  const w = style === 'dashes' ? dot * 2 : dot;
  const radius = style === 'dashes' ? Math.min(h / 2, theme.shape.checkbox) : h / 2;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={1} aria-valuemax={count} aria-valuenow={step + 1} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.stack }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.tight, flex: bar ? 1 : undefined }}>
        {Array.from({ length: count }, (_, i) => {
          const current = i === step;
          const lit = current || (g.trail !== 'current' && i < step);
          const grow = current && marker === 'grow';
          const ring = current && marker === 'ring';
          const mh = grow ? (bar ? track.thick : h * 1.5) : ring && !bar ? h * 1.5 : h;
          const mw = bar ? undefined : current && marker === 'stretch' ? w * 3 : grow || ring ? (style === 'dashes' ? w * 1.25 : mh) : w;
          const mark = (
            <View
              style={{
                height: mh,
                width: mw,
                alignSelf: bar ? 'stretch' : undefined,
                borderRadius: style === 'dashes' ? radius : mh / 2,
                backgroundColor: ring ? 'transparent' : lit ? accent : rest,
                borderWidth: ring ? track.line : 0,
                borderColor: accent,
              }}
            />
          );
          const flex = bar ? (current && marker === 'stretch' ? 2 : 1) : undefined;
          return marker === 'sub' ? (
            <View key={i} style={{ flex, alignItems: 'center', gap: theme.ui.space.hairline }}>
              {bar ? <View style={{ alignSelf: 'stretch' }}>{mark}</View> : mark}
              {sub(current, bar ? dot * 2 : w)}
            </View>
          ) : (
            <View key={i} style={{ flex, justifyContent: 'center' }}>
              {mark}
            </View>
          );
        })}
      </View>
      {caption}
    </View>
  );
};

/**
 * Seven days with today marked. Genes: today (filled with the accent, or a
 * ring) and marks (a dot on active days, or the count).
 */
export const WeekStrip = ({
  days,
  selected,
  onSelect,
}: {
  days: { key: string; weekday: string; day: string; count: number; today?: boolean }[];
  selected?: string;
  onSelect?: (key: string) => void;
}) => {
  useUsageReport('week-strip', { count: days.length });
  const theme = useTheme();
  const g = theme.genes['week-strip'] ?? {};
  const fill = g.today !== 'ring';
  const counts = g.marks === 'count';
  return (
    <View style={{ flexDirection: 'row', gap: theme.ui.space.tight }}>
      {days.map((d) => {
        const on = selected ? d.key === selected : !!d.today;
        const bg = on && fill ? theme.colors.brand : 'transparent';
        const fg = on && fill ? theme.colors.onBrand : theme.colors.onSurface;
        const content = (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              gap: theme.ui.space.hairline,
              paddingVertical: theme.ui.space.inline,
              minHeight: theme.ui.hit,
              borderRadius: theme.shape.chip,
              backgroundColor: bg,
              borderWidth: on && !fill ? theme.ui.track.line : 0,
              borderColor: theme.colors.brand,
            }}
          >
            <Txt variant="micro" color={on && fill ? theme.colors.onBrand : theme.colors.onSurfaceMuted}>{d.weekday}</Txt>
            <Txt variant="headline" color={fg}>{d.day}</Txt>
            {counts ? (
              <Txt variant="micro" color={on && fill ? theme.colors.onBrand : theme.colors.onSurfaceMuted}>{d.count > 0 ? String(d.count) : ' '}</Txt>
            ) : (
              <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: d.count > 0 ? (on && fill ? theme.colors.onBrand : theme.colors.brand) : 'transparent' }} />
            )}
          </View>
        );
        return onSelect ? (
          <Pressable key={d.key} style={{ flex: 1 }} accessibilityRole="tab" aria-selected={on} accessibilityLabel={`${d.weekday} ${d.day}${d.count ? `, ${d.count}` : ''}`} onPress={() => { haptic(theme, 'select'); onSelect(d.key); }}>
            {content}
          </Pressable>
        ) : (
          <View key={d.key} style={{ flex: 1 }} accessible accessibilityLabel={`${d.weekday} ${d.day}${d.count ? `, ${d.count} sessions` : ''}`}>
            {content}
          </View>
        );
      })}
    </View>
  );
};

const CLOCK_CHARS = 5;

/** Average figure width as a share of font size (tabular digits sit near 0.6). */
const FIGURE_WIDTH = 0.6;
/** A long value steps down one type role instead of being cut off ("2400" in a three-across tile). */
const statFits = (theme: ReturnType<typeof useTheme>, text: string, width: number, at: 'stat' | 'title' = 'stat'): boolean =>
  width === 0 || text.length * (at === 'stat' ? theme.ui.type.stat.size : theme.system.type.title.size) * FIGURE_WIDTH <= width - 2 * theme.system.inset;

/** Events in time order joined by a rail. Genes: rail (line or dots) and time (in a leading column, or above). */
export const Timeline = ({ items }: { items: { key: string; time: string; title: string; detail?: string; done?: boolean; onPress?: () => void }[] }) => {
  const theme = useTheme();
  const g = theme.genes.timeline ?? {};
  const dots = g.rail === 'dots';
  // Clock times fit a leading column; dates ("Sat, Dec 12") always go above, never split across lines.
  const above = g.time === 'above' || items.some((it) => it.time.length > CLOCK_CHARS);
  const marker = theme.ui.dot;
  return (
    <View>
      {items.map((it, i) => (
        <View key={it.key} style={{ flexDirection: 'row', gap: theme.ui.space.stack }}>
          {above ? null : <Txt variant="caption" numberOfLines={1} style={{ width: theme.ui.column.narrow, flexShrink: 0, alignSelf: 'flex-start', fontVariant: ['tabular-nums'] }}>{it.time}</Txt>}
          <View style={{ alignItems: 'center', width: marker }}>
            <View style={{ width: marker, height: marker, borderRadius: marker / 2, marginTop: theme.ui.space.tight, backgroundColor: it.done ? theme.colors.brand : theme.colors.surface, borderWidth: theme.ui.track.line, borderColor: theme.colors.brand }} />
            {i < items.length - 1 ? (
              dots ? (
                <View style={{ flex: 1, justifyContent: 'space-evenly' }}>
                  {[0, 1, 2].map((k) => <View key={k} style={{ width: theme.ui.track.line, height: theme.ui.track.line, borderRadius: theme.ui.track.line / 2, backgroundColor: theme.colors.outline }} />)}
                </View>
              ) : (
                <View style={{ flex: 1, width: theme.ui.track.line, backgroundColor: theme.colors.outline }} />
              )
            ) : null}
          </View>
          {it.onPress ? (
            <Tap label={`${it.title}, ${it.time}`} onPress={it.onPress} align="flex-start" style={{ flex: 1, paddingBottom: theme.ui.space.stack }}>
              <View style={{ gap: theme.ui.space.hairline }}>
                {above ? <Txt variant="caption">{it.time}</Txt> : null}
                <Txt variant="headline">{it.title}</Txt>
                {it.detail ? <Txt variant="caption">{it.detail}</Txt> : null}
              </View>
            </Tap>
          ) : (
            <View style={{ flex: 1, paddingBottom: theme.ui.space.stack, gap: theme.ui.space.hairline }}>
              {above ? <Txt variant="caption">{it.time}</Txt> : null}
              <Txt variant="headline">{it.title}</Txt>
              {it.detail ? <Txt variant="caption">{it.detail}</Txt> : null}
            </View>
          )}
        </View>
      ))}
    </View>
  );
};

/** Five weeks of training days as squares, darker with more sessions (a habit at a glance, as in Strava and Hevy). */
export const MonthGrid = ({ days, labels }: { days: { date: string; count: number; future: boolean }[]; labels: string[] }) => {
  const theme = useTheme();
  const [width, onLayout] = useMeasuredWidth();
  const gap = theme.ui.calendar.gap;
  const cell = width > 0 ? Math.floor((width - 6 * gap) / 7) : 0;
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const active = days.filter((d) => d.count > 0).length;
  return (
    <View style={{ gap }} onLayout={onLayout} accessible accessibilityLabel={`${active} training days in the last ${weeks.length} weeks`}>
      <View style={{ flexDirection: 'row', gap }}>
        {labels.map((l, i) => (
          <Txt key={i} variant="micro" style={{ width: cell, textAlign: 'center' }}>{l}</Txt>
        ))}
      </View>
      {cell > 0
        ? weeks.map((week, w) => (
            <View key={w} style={{ flexDirection: 'row', gap }}>
              {week.map((d) => (
                <View
                  key={d.date}
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: Math.min(theme.shape.chip, cell / 4),
                    backgroundColor: d.future ? 'transparent' : d.count === 0 ? theme.colors.surfaceSunken : d.count === 1 ? theme.colors.brandContainer : theme.colors.brand,
                    borderWidth: d.count === 1 ? theme.ui.track.line : 0,
                    borderColor: theme.colors.brand,
                  }}
                />
              ))}
            </View>
          ))
        : null}
    </View>
  );
};
