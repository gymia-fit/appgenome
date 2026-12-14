import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { Caption, Display } from './Typography';

type Props = { title: string; subtitle?: string; left?: ReactNode; right?: ReactNode };

export const ScreenHeader = ({ title, subtitle, left, right }: Props) => (
  <View style={styles.row}>
    {left}
    <View style={styles.titles}>
      {subtitle ? <Caption>{subtitle}</Caption> : null}
      <Display numberOfLines={1}>{title}</Display>
    </View>
    {right}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.lg },
  titles: { flex: 1 },
});
