import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, MIN_TOUCH, radius, space } from '../theme';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  /** Spoken label when it should differ from the visible text. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const palette: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.brandText, fg: colors.onBrand, border: colors.brandText },
  secondary: { bg: colors.surface, fg: colors.brandText, border: colors.border },
  danger: { bg: colors.danger, fg: '#ffffff', border: colors.danger },
  ghost: { bg: 'transparent', fg: colors.brandText, border: 'transparent' },
};

export const Button = ({ label, onPress, variant = 'primary', icon, accessibilityLabel, accessibilityHint, disabled, style }: Props) => {
  const p = palette[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: p.bg, borderColor: p.border },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={20} color={p.fg} /> : null}
        <Text style={[styles.text, { color: p.fg }]}>{label}</Text>
      </View>
    </Pressable>
  );
};

/** Square icon-only button. The label is required because nothing visible names it. */
export const IconButton = ({
  icon,
  label,
  onPress,
  color = colors.text,
  filled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  filled?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={4}
    style={({ pressed }) => [styles.iconButton, filled && styles.iconButtonFilled, pressed && styles.pressed]}
  >
    <Icon name={icon} color={filled ? colors.onBrand : color} />
  </Pressable>
);

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH + 4,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { fontFamily: fonts.semibold, fontSize: 16 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonFilled: { backgroundColor: colors.brandText },
});
