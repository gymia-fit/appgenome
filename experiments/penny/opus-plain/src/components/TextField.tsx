import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, MIN_TOUCH, radius, space } from '../theme';
import { Caption, Label } from './Typography';

type Props = TextInputProps & { label: string; error?: string | null; hint?: string };

export const TextField = ({ label, error, hint, style, ...rest }: Props) => (
  <View style={styles.wrap}>
    <Label>{label}</Label>
    <TextInput
      accessibilityLabel={label}
      accessibilityHint={error ?? hint}
      placeholderTextColor={colors.textMuted}
      {...rest}
      style={[styles.input, error ? styles.inputError : null, style]}
    />
    {error ? (
      <Caption color={colors.danger} accessibilityLiveRegion="polite" accessibilityRole="alert">
        {error}
      </Caption>
    ) : hint ? (
      <Caption>{hint}</Caption>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  input: {
    minHeight: MIN_TOUCH + 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger, borderWidth: 2 },
});
