import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../runtime/theme';
import { fontStyle } from '../../runtime/fonts';

/** Token-driven primitives. Archetypes compose these; they never hardcode colours. */

type TxtVariant = 'display' | 'title' | 'body' | 'label' | 'number' | 'headline' | 'caption';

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
      style={fontStyle([theme.type[variant], muted ? { color: theme.colors.textMuted } : null, color ? { color } : null, style])}
    >
      {children}
    </Text>
  );
};

export const Page = ({ children, padded = true }: { children: ReactNode; padded?: boolean }) => {
  const theme = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: padded ? theme.gap(4) : 0, gap: theme.gap(4), paddingBottom: theme.gap(10) }}
    >
      {children}
    </ScrollView>
  );
};

export const Card = ({
  children,
  tone = 'surface',
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  tone?: 'surface' | 'alt' | 'accent' | 'soft';
  style?: StyleProp<ViewStyle>;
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
  const raised = tone === 'surface' && sys.intent.elevation === 'shadow';
  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: sys.radius.lg,
    borderWidth: tone === 'surface' ? sys.border.width : 0,
    borderColor: sys.border.subtle,
    padding: sys.inset,
    gap: sys.space[2],
    // Shadow elevation: soft and low (level 1); never combined with a border.
    ...(raised
      ? { shadowColor: '#000', shadowOpacity: theme.scheme === 'dark' ? 0.4 : 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }
      : null),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, style, pressed ? { opacity: 0.85, transform: [{ scale: 0.99 }] } : null]}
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
  kind?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) => {
  const theme = useTheme();
  const bg = kind === 'primary' ? theme.colors.accent : kind === 'secondary' ? theme.colors.surfaceAlt : 'transparent';
  const fg = kind === 'primary' ? theme.colors.onAccent : kind === 'secondary' ? theme.colors.text : theme.colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          // Radius from the shape scale, capped at a pill (half the height).
          borderRadius: Math.min(theme.system.radius.md, theme.system.size.button / 2),
          paddingHorizontal: theme.system.space[5],
          alignItems: 'center',
          justifyContent: 'center',
          // Disabled content at 38% (M3 state rule); pressed dims slightly.
          opacity: disabled ? 0.38 : pressed ? 0.88 : 1,
          minHeight: theme.system.size.button,
        },
        style,
      ]}
    >
      <Text style={fontStyle([theme.type.body, { color: fg, fontWeight: '700' }])}>{label}</Text>
    </Pressable>
  );
};

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) => {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      // A 32 px chip still gets a 48 px touch area.
      hitSlop={(theme.system.size.touch - theme.system.size.chip) / 2}
      style={{
        paddingHorizontal: theme.system.space[3],
        borderRadius: theme.system.intent.shape === 'sharp' ? theme.system.radius.sm : theme.system.size.chip / 2,
        backgroundColor: active ? theme.colors.accent : theme.colors.surfaceAlt,
        minHeight: theme.system.size.chip,
        justifyContent: 'center',
      }}
    >
      <Text style={fontStyle([theme.type.label, { color: active ? theme.colors.onAccent : theme.colors.text, textTransform: 'none', letterSpacing: 0 }])}>{label}</Text>
    </Pressable>
  );
};

export const Row = ({ children, gap = 3, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) => {
  const theme = useTheme();
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: theme.gap(gap) }, style]}>{children}</View>;
};

/** Simple bar chart from numbers, no chart library. */
export const Bars = ({ values, height = 72, labels }: { values: number[]; height?: number; labels?: string[] }) => {
  const theme = useTheme();
  const max = Math.max(1, ...values);
  return (
    <View style={{ gap: theme.gap(1.5) }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: theme.gap(1.5) }}>
        {values.map((v, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: Math.max(4, (v / max) * height),
              backgroundColor: v > 0 ? theme.colors.accent : theme.colors.surfaceAlt,
              borderRadius: Math.min(theme.system.radius.sm, 4),
            }}
          />
        ))}
      </View>
      {labels ? (
        <View style={{ flexDirection: 'row', gap: theme.gap(1.5) }}>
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

export const Divider = () => {
  const theme = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border }} />;
};

export const ProgressLine = ({ value }: { value: number }) => {
  const theme = useTheme();
  return (
    <View style={{ height: 6, backgroundColor: theme.colors.surfaceAlt, borderRadius: 3, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(value * 100)}%`, height: 6, backgroundColor: theme.colors.accent }} />
    </View>
  );
};

export const weekdayLabels = (now: number): string[] =>
  Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * 86_400_000).toLocaleDateString('en', { weekday: 'narrow' }));

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

export const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
