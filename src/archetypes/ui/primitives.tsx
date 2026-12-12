import { Selectable, Staggered, useTween } from './motion';
import { useState, type ReactNode } from 'react';
import {
  Animated,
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
import { contrastRatio } from '../../engine/color';
import { useTheme } from '../../runtime/theme';
import { fontStyle } from '../../runtime/fonts';
import type { UiTokens } from '../../engine/design-rules';

export type Space = keyof UiTokens['space'];

/** Token-driven primitives. Archetypes compose these; they never hardcode colours. */

type TxtVariant = 'display' | 'title' | 'body' | 'label' | 'number' | 'headline' | 'caption' | 'micro' | 'stat';

export const Txt = ({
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
  return (
    <Text
      numberOfLines={numberOfLines}
      // Dynamic Type: follow the system text size; big display text caps earlier so lines still fit.
      maxFontSizeMultiplier={variant === 'display' || variant === 'number' ? theme.ui.textScale.display : theme.ui.textScale.body}
      style={fontStyle([theme.type[variant], muted ? { color: theme.colors.textMuted } : null, color ? { color } : null, style])}
    >
      {children}
    </Text>
  );
};

export const Page = ({ children, padded = true, onRefresh }: { children: ReactNode; padded?: boolean; onRefresh?: () => Promise<unknown> }) => {
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            tintColor={theme.colors.accent}
            colors={[theme.colors.accent]}
            onRefresh={() => {
              setRefreshing(true);
              void onRefresh().finally(() => setRefreshing(false));
            }}
          />
        ) : undefined
      }
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: padded ? theme.ui.space.gutter : 0, gap: theme.ui.space.section, paddingBottom: theme.ui.space.pageEnd }}
    >
      <Staggered>{children}</Staggered>
    </ScrollView>
  );
};

export const Card = ({
  children,
  tone = 'surface',
  style,
  onPress,
  accessibilityLabel,
  list,
}: {
  children: ReactNode;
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
    alt: theme.colors.surfaceAlt,
    accent: theme.colors.accent,
    soft: theme.colors.accentSoft,
  }[tone];
  const sys = theme.system;
  // The genome picks the surface: outlined, tonal, raised or flat. Tinted cards are always filled.
  const base: ViewStyle = {
    ...(tone === 'surface' ? theme.surface(1) : { backgroundColor: bg }),
    borderRadius: theme.shape.surface,
    paddingHorizontal: sys.inset,
    paddingVertical: list ? theme.ui.space.tight : sys.inset,
    gap: list ? 0 : theme.ui.space.stack,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, style, pressed ? { opacity: theme.ui.pressedOpacity, transform: [{ scale: theme.ui.pressedScale }] } : null]}
    >
      {children}
    </Pressable>
  );
};

export const Button = ({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  /** danger: a destructive confirm, filled with the danger colour and labelled with the verb. */
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) => {
  const theme = useTheme();
  const bg = kind === 'primary' ? theme.colors.accent : kind === 'danger' ? theme.colors.danger : kind === 'secondary' ? theme.colors.surfaceAlt : 'transparent';
  const onDanger = contrastRatio(theme.colors.surface, theme.colors.danger) >= contrastRatio(theme.colors.text, theme.colors.danger) ? theme.colors.surface : theme.colors.text;
  const fg = kind === 'primary' ? theme.colors.onAccent : kind === 'danger' ? onDanger : kind === 'secondary' ? theme.colors.text : theme.colors.accentText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          // The genome's button shape: rounded, pill or square (resolved in the theme).
          borderRadius: theme.shape.button,
          paddingHorizontal: theme.ui.space.gutter,
          alignItems: 'center',
          justifyContent: 'center',
          // Disabled content at the M3 state opacity; pressed dims slightly.
          opacity: disabled ? theme.system.state.disabledContent : pressed ? theme.ui.pressedOpacity : 1,
          minHeight: theme.system.size.button,
          minWidth: theme.ui.hit,
        },
        style,
      ]}
    >
      <Text style={fontStyle([theme.type.body, { color: fg, fontWeight: theme.ui.weight.bold }])}>{label}</Text>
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
  onPress,
  role = 'button',
  selected,
  checked,
  align = 'center',
  style,
}: {
  children: ReactNode;
  label?: string;
  onPress?: () => void;
  role?: 'button' | 'link' | 'tab' | 'switch' | 'checkbox' | 'radio';
  selected?: boolean;
  checked?: boolean;
  align?: 'center' | 'flex-start' | 'flex-end' | 'stretch';
  style?: StyleProp<ViewStyle>;
}) => {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={selected === undefined && checked === undefined ? undefined : { selected, checked }}
      onPress={onPress}
      style={({ pressed }) => [
        { minWidth: theme.ui.hit, minHeight: theme.ui.hit, alignItems: align, justifyContent: 'center', opacity: pressed ? theme.ui.pressedOpacity : 1 },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) => {
  const theme = useTheme();
  return (
    <Tap label={label} selected={!!active} onPress={onPress}>
      <Selectable on={!!active}>
        <View
        style={{
          paddingHorizontal: theme.ui.space.stack,
          borderRadius: theme.shape.chip,
          backgroundColor: active ? theme.colors.accent : theme.genes.chip?.fill === 'outline' ? 'transparent' : theme.colors.surfaceAlt,
          borderWidth: !active && theme.genes.chip?.fill === 'outline' ? theme.system.border.width || StyleSheet.hairlineWidth : 0,
          borderColor: theme.system.border.strong,
          minHeight: theme.system.size.chip,
          justifyContent: 'center',
        }}
      >
        <Text style={fontStyle([theme.type.label, { color: active ? theme.colors.onAccent : theme.colors.text, textTransform: 'none', letterSpacing: 0 }])}>{label}</Text>
        </View>
      </Selectable>
    </Tap>
  );
};

export const Row = ({ children, gap = 'stack', style }: { children: ReactNode; gap?: Space; style?: StyleProp<ViewStyle> }) => {
  const theme = useTheme();
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space[gap] }, style]}>{children}</View>;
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
              backgroundColor: v > 0 ? theme.colors.accent : theme.colors.surfaceAlt,
              borderRadius: Math.min(theme.system.radius.sm, theme.ui.track.thin),
            }}
          />
        ))}
      </View>
      {labels ? (
        <View style={{ flexDirection: 'row', gap: theme.ui.space.inline }}>
          {labels.map((l, i) => (
            <Text key={i} numberOfLines={1} style={fontStyle([theme.type.label, { flex: 1, textAlign: 'center', letterSpacing: 0 }])}>
              {l}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
};

/** Divider gene: a full hairline, a hairline inset from the leading edge, or plain space. */
export const Divider = () => {
  const theme = useTheme();
  const style = theme.genes.divider?.style;
  if (style === 'space') return <View style={{ height: theme.ui.space.inline }} />;
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border, marginLeft: style === 'inset' ? theme.ui.space.inset : 0 }} />;
};

/** Progress gene: thin or thick track (one weight with the slider), round or square ends. */
export const ProgressLine = ({ value, color }: { value: number; color?: string }) => {
  const theme = useTheme();
  const h = theme.genes.progress?.track === 'thin' ? theme.ui.track.thin : theme.ui.track.thick;
  const radius = theme.genes.progress?.ends === 'square' ? 0 : h / 2;
  const fill = useTween(Math.min(1, Math.max(0, value)));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(1, Math.max(0, value)) * 100) }}
      style={{ height: h, backgroundColor: theme.colors.surfaceAlt, borderRadius: radius, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          height: '100%',
          borderRadius: radius,
          backgroundColor: color ?? theme.colors.accent,
        }}
      />
    </View>
  );
};

export const weekdayLabels = (now: number): string[] =>
  Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * 86_400_000).toLocaleDateString('en', { weekday: 'narrow' }));

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

export const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
