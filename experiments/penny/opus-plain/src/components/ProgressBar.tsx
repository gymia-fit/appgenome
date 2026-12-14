import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';

type Props = { value: number; color?: string; height?: number };

/** Visual bar only. Callers put the numbers into text so screen readers get them. */
export const ProgressBar = ({ value, color = colors.brand, height = 10 }: Props) => {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={[styles.track, { height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  track: { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, overflow: 'hidden', width: '100%' },
  fill: { height: '100%', borderRadius: radius.pill },
});
