import { StyleSheet, Text, type TextProps } from 'react-native';
import { colors, displayLetterSpacing, fonts } from '../theme';

type Props = TextProps & { muted?: boolean; color?: string };

export const Display = ({ style, color, ...rest }: Props) => (
  <Text accessibilityRole="header" {...rest} style={[styles.display, color ? { color } : null, style]} />
);

export const Heading = ({ style, color, ...rest }: Props) => (
  <Text accessibilityRole="header" {...rest} style={[styles.heading, color ? { color } : null, style]} />
);

export const Body = ({ style, muted, color, ...rest }: Props) => (
  <Text {...rest} style={[styles.body, muted && styles.muted, color ? { color } : null, style]} />
);

export const Label = ({ style, muted, color, ...rest }: Props) => (
  <Text {...rest} style={[styles.label, muted && styles.muted, color ? { color } : null, style]} />
);

export const Caption = ({ style, color, ...rest }: Props) => (
  <Text {...rest} style={[styles.caption, color ? { color } : null, style]} />
);

const styles = StyleSheet.create({
  display: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: displayLetterSpacing,
    color: colors.text,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: displayLetterSpacing,
    color: colors.text,
  },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.text },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.text },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  muted: { color: colors.textMuted },
});
