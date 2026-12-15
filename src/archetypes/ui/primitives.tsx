import { pressedStyle, Selectable, Staggered, useTween } from './motion';
import { createContext, memo, useContext, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Check, CircleAlert } from 'lucide-react-native';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { buttonTreatment, kindOf, resolveEmphasis, type ActionTone, type ButtonKind, type Emphasis } from './emphasis';
import { useTheme, type Theme } from '../../runtime/theme';
import { weightFix } from '../../runtime/fonts';
import type { UiTokens } from '../../engine/design-rules';
import { useMeasuredWidth } from './measure';
import { InkContext, useInk } from './ink';
import { usePressFeedback } from './press';
import { useActionRun } from './action-run';
import { iconStrokeOf } from '../../engine/behaviour';
import { DesignScope, useDesignKind, useUsageReport } from '../../runtime/design-registry';
import { useRules } from '../../runtime/rules-context';
import { paramOf } from '../../rules/config';

export type Space = keyof UiTokens['space'];

/** Token-driven primitives. Archetypes compose these; they never hardcode colours. */

/** One style object per colour for the whole app, so text keeps the same style identity between renders. */
const colorStyles = new Map<string, TextStyle>();
const colorStyle = (color: string): TextStyle => {
  let hit = colorStyles.get(color);
  if (!hit) {
    hit = { color };
    colorStyles.set(color, hit);
  }
  return hit;
};

type TxtVariant = 'display' | 'title' | 'body' | 'label' | 'number' | 'headline' | 'caption' | 'micro' | 'stat';

const NO_CAPS: TextStyle = { textTransform: 'none', letterSpacing: 0 };

/** The words a Txt shows, when its children are plain strings and numbers. */
const plainText = (children: ReactNode): string =>
  typeof children === 'string' || typeof children === 'number' ? String(children) : Array.isArray(children) ? children.map(plainText).join('') : '';

/** The roles that run as sentences, and so keep to a readable line. */
const RUNNING: ReadonlySet<TxtVariant> = new Set<TxtVariant>(['body', 'caption', 'micro']);

const measureStyle = (theme: Theme, variant: TxtVariant, style: StyleProp<TextStyle>): TextStyle => {
  const size = theme.type[variant].fontSize ?? theme.type.body.fontSize ?? 0;
  const body = theme.type.body.fontSize ?? size;
  const maxWidth = body > 0 ? (theme.ui.layout.readable * size) / body : undefined;
  // Centred text stays centred once its box is narrower than its parent.
  const centred = StyleSheet.flatten(style)?.textAlign === 'center';
  return { maxWidth, ...(centred ? { alignSelf: 'center' } : null) };
};

export const Txt = memo(({
  variant = 'body',
  muted,
  color,
  style,
  children,
  numberOfLines,
}: {
  variant?: TxtVariant;
  muted?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) => {
  const theme = useTheme();
  const ink = useInk();
  const capsMax = paramOf<number>(useRules(), 'caps-length', 'maxChars');
  // On a filled surface (an accent card) the surface's ink replaces the page's text colours.
  const quiet = muted || variant === 'label' || variant === 'caption' || variant === 'micro';
  const inked = ink ? colorStyle(quiet ? ink.muted : ink.text) : null;
  // A component that passes a page colour (onSurface, onSurfaceMuted, brandText) gets the surface's ink instead:
  // those colours were checked against the page, not against this fill.
  const page: readonly string[] = [theme.colors.onSurface, theme.colors.onSurfaceMuted, theme.colors.brandText];
  const own = color && ink && page.includes(color) ? (color === theme.colors.onSurfaceMuted ? ink.muted : ink.text) : color;
  // Capitals are for short labels (rule caps-length): longer text keeps its own case.
  const longCaps = theme.type[variant].textTransform === 'uppercase' && plainText(children).length > capsMax;
  // Running text never runs wider than a readable line (rule line-length): the readable measure,
  // scaled to this role's size, so a caption's line holds as many characters as a body line.
  const measure = numberOfLines === 1 || !RUNNING.has(variant) ? null : measureStyle(theme, variant, style);
  return (
    <Text
      // Labels are marked for the design check (label-proximity): a label sits nearer its own control.
      {...(variant === 'label' ? ({ dataSet: { agText: 'label' } } as object) : null)}
      numberOfLines={numberOfLines}
      // Dynamic Type: follow the system text size; big display text caps earlier so lines still fit.
      maxFontSizeMultiplier={variant === 'display' || variant === 'number' ? theme.ui.textScale.display : theme.ui.textScale.body}
      style={[theme.type[variant], measure, longCaps ? NO_CAPS : null, muted && !ink ? colorStyle(theme.colors.onSurfaceMuted) : null, inked, own ? colorStyle(own) : null, style, weightFix(theme.type[variant], style)]}
    >
      {children}
    </Text>
  );
});
Txt.displayName = 'Txt';

/**
 * A long or growing list (a feed, chat, history): only the rows near the
 * screen are rendered (FlatList), unlike Page, which renders everything.
 * `header` scrolls with the rows; spacing and background match Page.
 */
export const List = <T,>({
  data,
  keyOf,
  renderItem,
  header,
  empty,
  onEndReached,
  padded = true,
}: {
  data: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T, index: number) => ReactElement;
  header?: ReactElement;
  /** Shown when `data` is empty. */
  empty?: ReactElement;
  /** Load the next page. */
  onEndReached?: () => void;
  padded?: boolean;
}) => {
  const theme = useTheme();
  // Styles depend on the theme only, so they keep their identity between renders.
  const styles = useMemo(
    () => ({
      list: { flex: 1, backgroundColor: theme.colors.bg },
      content: { padding: padded ? theme.ui.space.gutter : 0, paddingBottom: theme.ui.space.pageEnd },
      header: { gap: theme.ui.space.section, marginBottom: theme.ui.space.section },
      gap: { height: theme.ui.space.stack },
    }),
    [theme, padded],
  );
  const Separator = useMemo(() => () => <View style={styles.gap} />, [styles]);
  return (
    <FlatList
      data={data}
      keyExtractor={keyOf}
      renderItem={({ item, index }) => renderItem(item, index)}
      ListHeaderComponent={header ? <View style={styles.header}>{header}</View> : null}
      ListEmptyComponent={empty ?? null}
      ItemSeparatorComponent={Separator}
      onEndReached={onEndReached}
      style={styles.list}
      contentContainerStyle={styles.content}
      removeClippedSubviews
    />
  );
};

/**
 * True inside Page's floating layer: a snackbar there sits in the stack (under
 * the fab, over the footer) instead of pinning itself to the bottom.
 */
export const StackedFloat = createContext(false);
export const useStackedFloat = (): boolean => useContext(StackedFloat);

/**
 * A screen's scrolling content. Optional slots, stacked bottom-up with no
 * overlap: `footer` (a fixed bar under the content), then `snackbar`, then `fab`.
 * The content gets enough room at the end that its last item clears them.
 */
export const Page = ({
  children,
  padded = true,
  onRefresh,
  footer,
  fab,
  snackbar,
}: {
  children: ReactNode;
  padded?: boolean;
  onRefresh?: () => Promise<unknown>;
  /** A bar fixed under the scrolling content (price + Add to bag, Back + Continue). */
  footer?: ReactNode;
  /** The screen's floating action (a Fab). Sits above the snackbar. */
  fab?: ReactNode;
  /** A Snackbar. Sits above the footer, under the fab. */
  snackbar?: ReactNode;
}) => {
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  // A Page is one screen for the design check (one main button per screen).
  const [scope] = useState(() => ({}));
  const floats = !!fab || !!snackbar;
  // Room for what floats over the end of the content: the fab and a one-line snackbar, with their gaps.
  const clear = (fab ? theme.ui.fab + theme.ui.space.stack : 0) + (snackbar ? theme.ui.hit + theme.ui.space.inline + theme.ui.space.stack : 0);
  const scroll = (
    <ScrollView
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            tintColor={theme.colors.brand}
            colors={[theme.colors.brand]}
            onRefresh={() => {
              setRefreshing(true);
              void onRefresh().finally(() => setRefreshing(false));
            }}
          />
        ) : undefined
      }
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: padded ? theme.ui.space.gutter : 0, gap: theme.ui.space.section, paddingBottom: theme.ui.space.pageEnd + clear }}
    >
      <Staggered>{children}</Staggered>
    </ScrollView>
  );
  // No slots: just the scroll view, as before.
  if (!floats && !footer) return <DesignScope.Provider value={scope}>{scroll}</DesignScope.Provider>;
  return (
    <DesignScope.Provider value={scope}>
      <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
        <View style={{ flex: 1 }}>
          {scroll}
          {floats ? (
            // One column pinned above the footer: the fab on top, the snackbar under it, so neither covers the other.
            <View
              pointerEvents="box-none"
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, zIndex: theme.ui.z.overlay }}
            >
              {fab ? (
                <View pointerEvents="box-none" style={{ alignSelf: 'flex-end' }}>
                  {fab}
                </View>
              ) : null}
              {snackbar ? <StackedFloat.Provider value>{snackbar}</StackedFloat.Provider> : null}
            </View>
          ) : null}
        </View>
        {footer}
      </View>
    </DesignScope.Provider>
  );
};

/** The ink of an accent fill: onAccent for text and quiet text alike (no quieter tone is checked against the accent). */
const accentInk = (theme: ReturnType<typeof useTheme>) => ({ text: theme.colors.onBrand, muted: theme.colors.onBrand });

export const Card = ({
  children,
  tone = 'surface',
  style,
  onPress,
  accessibilityLabel,
  list,
  media,
  status,
}: {
  children: ReactNode;
  /**
   * A state the whole card is in (over its limit: danger; nearly: warning; met: success).
   * Drawn as an outline in the status colour on the card's own surface, so the content's
   * colours and their contrast stay as they are.
   */
  status?: 'success' | 'warning' | 'danger';
  /**
   * A picture across the top, edge to edge: no padding around it, clipped to the
   * card's corners (the top ones only; the content below keeps its inset).
   */
  media?: ReactNode;
  tone?: 'surface' | 'alt' | 'accent' | 'soft';
  style?: StyleProp<ViewStyle>;
  /**
   * A grouped list of rows (ListRow). Keeps the card's side inset so rows never touch
   * its edges, trims the vertical inset to the tight step (each row has its own
   * vertical padding) and drops the gap (rows bring their own dividers).
   */
  list?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}) => {
  const theme = useTheme();
  const bg = {
    surface: theme.colors.surface,
    alt: theme.colors.surfaceSunken,
    accent: theme.colors.brand,
    soft: theme.colors.brandContainer,
  }[tone];
  const sys = theme.system;
  // The genome picks the surface: outlined, tonal, raised or flat. Tinted cards are always filled.
  const base: ViewStyle = {
    ...(tone === 'surface' ? theme.surface(1) : { backgroundColor: bg }),
    borderRadius: theme.shape.surface,
    paddingHorizontal: sys.inset,
    paddingVertical: list ? theme.ui.space.tight : sys.inset,
    gap: list ? 0 : theme.ui.space.stack,
    ...(status ? { borderWidth: theme.ui.track.line / 2, borderColor: theme.colors[status] } : null),
  };
  // With media the card's own padding moves inside, under the picture, and the card clips the picture's corners.
  const framed: ViewStyle = media ? { ...base, paddingHorizontal: 0, paddingTop: 0, overflow: 'hidden' } : base;
  const inner = media ? (
    <>
      <View>{media}</View>
      <View style={{ paddingHorizontal: sys.inset, gap: base.gap, flex: 1 }}>{children}</View>
    </>
  ) : (
    children
  );
  // An accent fill carries its own ink: text and glyphs inside use onAccent, the colour checked against it.
  const content = tone === 'accent' ? <InkContext.Provider value={accentInk(theme)}>{inner}</InkContext.Provider> : inner;
  if (!onPress) return <View style={[framed, style]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [framed, style, pressed ? pressedStyle(theme) : null]}
    >
      {content}
    </Pressable>
  );
};

/**
 * Items in columns: a fixed `columns` count, or as many as fit at `minItemWidth`
 * (from a token: `theme.ui.column.wide`, `theme.ui.layout.phone / 2`…). Rows
 * share the width equally; a short last row keeps its items the same width.
 * The gap is the brand's gutter unless you name another spacing role.
 */
export const Grid = <T,>({
  items,
  keyOf,
  render,
  columns,
  minItemWidth,
  gap = 'gutter',
}: {
  items: readonly T[];
  keyOf: (item: T) => string;
  render: (item: T, index: number) => ReactNode;
  /** A fixed number of columns. Wins over `minItemWidth`. */
  columns?: number;
  /** The narrowest an item may get; the grid fits as many columns as it can. */
  minItemWidth?: number;
  gap?: Space;
}) => {
  const theme = useTheme();
  const [width, onLayout] = useMeasuredWidth();
  const space = theme.ui.space[gap];
  const fitted = minItemWidth && width > 0 ? Math.floor((width + space) / (minItemWidth + space)) : 1;
  const count = Math.max(1, Math.floor(columns ?? fitted));
  const rows: { item: T; index: number }[][] = [];
  items.forEach((item, index) => (index % count === 0 ? rows.push([{ item, index }]) : rows[rows.length - 1]!.push({ item, index })));
  return (
    <View style={{ gap: space }} onLayout={columns ? undefined : onLayout}>
      {rows.map((row) => (
        <View key={row.map((c) => keyOf(c.item)).join('+')} style={{ flexDirection: 'row', gap: space }}>
          {row.map((c) => (
            <View key={keyOf(c.item)} style={{ flex: 1, minWidth: 0 }}>
              {render(c.item, c.index)}
            </View>
          ))}
          {Array.from({ length: count - row.length }, (_, i) => (
            <View key={`empty-${i}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
};

/**
 * A button says what the action is (`action`), how much it matters on its
 * screen (`emphasis`) and what kind of action it is (`tone`); the engine draws
 * it the way the platform does (archetypes/ui/emphasis.ts). `kind` is the older
 * shorthand: primary = high brand, secondary = medium neutral, ghost = low
 * brand, danger = high danger.
 */
export const Button = ({
  label,
  onPress,
  kind,
  emphasis: givenEmphasis,
  tone: givenTone,
  action,
  disabled,
  style,
}: {
  label: string;
  /**
   * What the action does. Return a promise and the engine designs the rest
   * (theme.ui.feedback): no double runs, a spinner only when it is slow, a check
   * and a haptic when it is done, a failure glyph (and a shake on iOS) when it
   * rejects. Show the reason for a failure yourself.
   */
  onPress: () => unknown;
  /** Shorthand for an emphasis and a tone. danger: a destructive confirm, filled with the danger colour and labelled with the verb. */
  kind?: ButtonKind;
  /** How much the action matters here: at most one high and two medium actions per screen, sheet or dialog. */
  emphasis?: Emphasis;
  /** brand (the app's own action), neutral (quiet) or danger (destructive). */
  tone?: ActionTone;
  /** A stable id for the action. The same action shown twice (a call to action repeated per section) counts once. Absent = the label. */
  action?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) => {
  useUsageReport('button', { label });
  const theme = useTheme();
  const { emphasis, tone } = resolveEmphasis({ kind, emphasis: givenEmphasis, tone: givenTone });
  const id = action ?? label;
  // Development on native: count the screen's high and medium actions (the web reads data-emphasis from the DOM instead).
  useDesignKind(emphasis, label, id);
  const look = buttonTreatment(theme.colors, theme.system.border.strong, theme.platform, emphasis, tone);
  // The web marks emphasis, tone and action (data-*) so the design check can count the screen's actions; native ignores dataSet.
  const feedback = usePressFeedback();
  const { phase, run, shake } = useActionRun(onPress);
  const data = useMemo(() => ({ dataSet: { kind: kindOf(emphasis, tone), emphasis, tone, action: id, phase } }), [emphasis, tone, id, phase]);
  const glyph = { size: theme.ui.icon.md, color: look.foreground, strokeWidth: iconStrokeOf(theme.system.iconStroke, theme.genes.icon?.weight) };
  // While it runs or reports, the label stays (invisible) so the button keeps its size.
  const shown = phase === 'busy' ? <ActivityIndicator color={look.foreground} /> : phase === 'done' ? <Check {...glyph} /> : phase === 'failed' ? <CircleAlert {...glyph} /> : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: phase === 'running' || phase === 'busy' }}
      disabled={disabled}
      onPress={run}
      {...feedback.props}
      {...data}
      style={({ pressed }) => [
        feedback.style,
        {
          backgroundColor: look.background,
          ...(look.border ? { borderWidth: Math.max(theme.system.border.width, 1), borderColor: look.border } : null),
          // The genome's button shape: rounded, pill or square (resolved in the theme).
          borderRadius: theme.shape.button,
          paddingHorizontal: theme.ui.space.gutter,
          alignItems: 'center',
          justifyContent: 'center',
          // Disabled content at the M3 state opacity; pressed dims slightly.
          opacity: disabled ? theme.system.state.disabledContent : pressed ? theme.ui.pressedOpacity : feedback.style?.opacity ?? 1,
          minHeight: theme.system.size.button,
          minWidth: theme.ui.hit,
        },
        style,
      ]}
    >
      <Animated.View style={{ alignItems: 'center', justifyContent: 'center', transform: [{ translateX: shake }] }}>
        <Txt color={look.foreground} style={{ fontWeight: theme.ui.weight.bold, opacity: shown ? 0 : 1 }}>{label}</Txt>
        {shown ? <View style={StyleSheet.absoluteFill} pointerEvents="none"><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{shown}</View></View> : null}
      </Animated.View>
    </Pressable>
  );
};

/**
 * The touch area of a small control: at least `ui.hit` square, centred on what it
 * shows (rule hit-area). The visual stays its own size inside; the extra is real
 * layout, so it works on the web too and never overlaps a neighbour like a slop.
 */
export const Tap = ({
  children,
  label,
  hint,
  onPress,
  role = 'button',
  selected,
  pressed,
  checked,
  expanded,
  disabled,
  busy,
  align = 'center',
  style,
}: {
  children: ReactNode;
  label?: string;
  /** What happens on activation, when the label alone does not say. */
  hint?: string;
  onPress?: () => void;
  role?: 'button' | 'link' | 'tab' | 'switch' | 'checkbox' | 'radio';
  /** The chosen one among several (a tab, a segment). */
  selected?: boolean;
  /** A toggle button that is on (a saved heart): read as "pressed". Not for choices among several; use `selected`. */
  pressed?: boolean;
  checked?: boolean;
  /** For controls that open and close something (accordion, select). */
  expanded?: boolean;
  /** Shown but not usable; screen readers say "dimmed". */
  disabled?: boolean;
  busy?: boolean;
  align?: 'center' | 'flex-start' | 'flex-end' | 'stretch';
  style?: StyleProp<ViewStyle>;
}) => {
  const theme = useTheme();
  const feedback = usePressFeedback();
  return (
    <Pressable
      {...feedback.props}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      // aria-* props: one set that iOS, Android and web (react-native-web) all read.
      aria-selected={selected}
      aria-pressed={pressed}
      aria-checked={checked}
      aria-expanded={expanded}
      aria-disabled={disabled}
      aria-busy={busy}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        feedback.style,
        { minWidth: theme.ui.hit, minHeight: theme.ui.hit, alignItems: align, justifyContent: 'center', opacity: pressed ? theme.ui.pressedOpacity : feedback.style?.opacity ?? 1 },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) => {
  useUsageReport('chip', { label });
  const theme = useTheme();
  return (
    <Tap label={label} selected={!!active} onPress={onPress}>
      <Selectable on={!!active}>
        <View
        style={{
          paddingHorizontal: theme.ui.space.stack,
          borderRadius: theme.shape.chip,
          backgroundColor: active ? theme.colors.brand : theme.genes.chip?.fill === 'outline' ? 'transparent' : theme.colors.surfaceSunken,
          borderWidth: !active && theme.genes.chip?.fill === 'outline' ? theme.system.border.width || StyleSheet.hairlineWidth : 0,
          borderColor: theme.system.border.strong,
          minHeight: theme.system.size.chip,
          justifyContent: 'center',
        }}
      >
        <Txt variant="label" color={active ? theme.colors.onBrand : theme.colors.onSurface} style={{ textTransform: 'none', letterSpacing: 0 }}>{label}</Txt>
        </View>
      </Selectable>
    </Tap>
  );
};

/** Children side by side; `wrap` moves the ones that no longer fit onto the next line instead of past the edge. */
export const Row = ({ children, gap = 'stack', wrap, style }: { children: ReactNode; gap?: Space; wrap?: boolean; style?: StyleProp<ViewStyle> }) => {
  const theme = useTheme();
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space[gap] }, wrap ? { flexWrap: 'wrap' } : null, style]}>{children}</View>;
};

/** Simple bar chart from numbers, no chart library. */
export const Bars = ({ values, size = 'sm', labels }: { values: number[]; size?: 'sm' | 'md'; labels?: string[] }) => {
  const theme = useTheme();
  const height = theme.ui.chart[size];
  const max = Math.max(1, ...values);
  return (
    <View style={{ gap: theme.ui.space.inline }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: theme.ui.space.inline }}>
        {values.map((v, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: Math.max(theme.ui.track.thin, (v / max) * height),
              backgroundColor: v > 0 ? theme.colors.brand : theme.colors.surfaceSunken,
              borderRadius: Math.min(theme.system.radius.sm, theme.ui.track.thin),
            }}
          />
        ))}
      </View>
      {labels ? (
        <View style={{ flexDirection: 'row', gap: theme.ui.space.inline }}>
          {labels.map((l, i) => (
            <Txt key={i} variant="label" numberOfLines={1} style={{ flex: 1, textAlign: 'center', letterSpacing: 0 }}>
              {l}
            </Txt>
          ))}
        </View>
      ) : null}
    </View>
  );
};

/** Divider gene: a full hairline, a hairline inset from the leading edge, or plain space. */
export const Divider = memo(() => {
  const theme = useTheme();
  const style = theme.genes.divider?.style;
  if (style === 'space') return <View style={{ height: theme.ui.space.inline }} />;
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.outline, marginLeft: style === 'inset' ? theme.ui.space.inset : 0 }} />;
});
Divider.displayName = 'Divider';

/** Progress gene: thin or thick track (one weight with the slider), round or square ends. */
export const ProgressLine = memo(({ value, color }: { value: number; color?: string }) => {
  const theme = useTheme();
  const h = theme.genes.progress?.track === 'thin' ? theme.ui.track.thin : theme.ui.track.thick;
  const radius = theme.genes.progress?.ends === 'square' ? 0 : h / 2;
  const fill = useTween(Math.min(1, Math.max(0, value)), 'fill', true);
  // A full-width bar slides in from the left by transform (UI thread), so it needs the track's width once.
  const [track, setTrack] = useState(0);
  return (
    <View
      accessibilityRole="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.min(1, Math.max(0, value)) * 100)}
      onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
      style={{ height: h, backgroundColor: theme.colors.surfaceSunken, borderRadius: radius, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          width: '100%',
          height: '100%',
          borderRadius: radius,
          backgroundColor: color ?? theme.colors.brand,
          opacity: track > 0 ? 1 : 0,
          transform: [{ translateX: fill.interpolate({ inputRange: [0, 1], outputRange: [-track, 0] }) }],
        }}
      />
    </View>
  );
});
ProgressLine.displayName = 'ProgressLine';

export const weekdayLabels = (now: number): string[] =>
  Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * 86_400_000).toLocaleDateString('en', { weekday: 'narrow' }));

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

export const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
