import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, radius, space, touchTarget, type, type TypeVariant } from '../theme';
import { Icon, type IconName } from './Icon';

// Text -----------------------------------------------------------------------

export function Txt({
  variant = 'body',
  color = colors.text,
  style,
  numeric,
  ...rest
}: TextProps & { variant?: TypeVariant; color?: string; numeric?: boolean }) {
  return (
    <Text
      {...rest}
      style={[type[variant], { color }, numeric && styles.numeric, style]}
    />
  );
}

// Card -----------------------------------------------------------------------

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, action }: { children: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Txt variant="heading" accessibilityRole="header">
        {children}
      </Txt>
      {action}
    </View>
  );
}

// Buttons ----------------------------------------------------------------------

type ButtonTone = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  tone = 'primary',
  icon,
  accessibilityLabel,
  accessibilityHint,
  disabled,
  style,
  compact,
}: {
  label: string;
  onPress: () => void;
  tone?: ButtonTone;
  icon?: IconName;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const palette = BUTTON_TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={palette.fg} /> : null}
      <Text style={[type.label, styles.buttonLabel, { color: palette.fg }]}>{label}</Text>
    </Pressable>
  );
}

const BUTTON_TONES: Record<ButtonTone, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
  secondary: { bg: colors.surface, fg: colors.accentText, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.accentText, border: 'transparent' },
  danger: { bg: colors.dangerText, fg: colors.onAccent, border: colors.dangerText },
};

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.text,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <Icon name={icon} color={color} />
    </Pressable>
  );
}

// Chips (single choice) ---------------------------------------------------------

export function Chip({
  label,
  selected,
  onPress,
  dotColor,
  accessibilityLabel,
  role = 'radio',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  dotColor?: string;
  accessibilityLabel?: string;
  role?: 'radio' | 'button';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      {selected ? (
        <Icon name="check" size={16} color={colors.onAccent} strokeWidth={2.5} />
      ) : dotColor ? (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      ) : null}
      <Text style={[type.label, { color: selected ? colors.onAccent : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

/** A segmented control for 2–3 options. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: selected }}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text style={[type.label, { color: selected ? colors.onAccent : colors.text }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Inputs -------------------------------------------------------------------------

export function Field({
  label,
  error,
  containerStyle,
  inputStyle,
  ...input
}: Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.field, containerStyle]}>
      <Txt variant="label" color={colors.textMuted}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        {...input}
        style={[styles.input, !!error && styles.inputError, inputStyle]}
      />
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Icon name="alert" size={16} color={colors.dangerText} />
          <Txt variant="caption" color={colors.dangerText}>
            {error}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

// Progress ---------------------------------------------------------------------

export function ProgressBar({ ratio, color, height = 8 }: { ratio: number; color: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]} accessible={false}>
      <View style={{ width: `${pct}%`, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

const styles = StyleSheet.create({
  numeric: { fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.lg,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.sm,
  },
  button: {
    minHeight: touchTarget,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonCompact: { paddingHorizontal: space.md },
  buttonLabel: { fontFamily: fonts.semibold },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.45 },
  iconButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  chip: {
    minHeight: touchTarget,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + space.xxs,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  dot: { width: 10, height: 10, borderRadius: 5 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: space.xs,
    gap: space.xs,
  },
  segment: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  segmentSelected: { backgroundColor: colors.accent },
  field: { gap: space.xs + space.xxs },
  input: {
    minHeight: touchTarget + 4,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  inputError: { borderColor: colors.dangerText, borderWidth: 2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  track: { backgroundColor: colors.surfaceAlt, overflow: 'hidden', width: '100%' },
});
