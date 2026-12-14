import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, MIN_TOUCH, radius, space } from '../theme';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Optional colour swatch shown before the label (e.g. a category colour). */
  swatch?: string;
  accessibilityLabel?: string;
  /** "radio" for single choice inside a radiogroup, "button" for toggles. */
  role?: 'radio' | 'button';
};

export const Chip = ({ label, selected, onPress, swatch, accessibilityLabel, role = 'radio' }: Props) => (
  <Pressable
    onPress={onPress}
    accessibilityRole={role}
    accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
    style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
  >
    <View style={styles.row}>
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  chip: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.brandText, borderColor: colors.brandText },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  text: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  textSelected: { color: colors.onBrand },
});
