import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { Chip } from './Chip';
import { Label } from './Typography';

type Option = { value: string; label: string; swatch?: string };

type Props = { label: string; options: Option[]; value: string; onChange: (value: string) => void };

/** A labelled single-choice group rendered as wrapping chips. */
export const ChoiceGroup = ({ label, options, value, onChange }: Props) => (
  <View style={styles.wrap}>
    <Label>{label}</Label>
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => (
        <Chip
          key={o.value}
          label={o.label}
          swatch={o.swatch}
          selected={o.value === value}
          onPress={() => onChange(o.value)}
          accessibilityLabel={`${label}: ${o.label}`}
        />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
