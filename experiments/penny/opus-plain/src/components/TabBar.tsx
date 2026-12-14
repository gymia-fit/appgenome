import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, MIN_TOUCH, space } from '../theme';
import type { TabKey } from '../types';
import { Icon, type IconName } from './Icon';
import { insets } from './insets';

export const TABS: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'overview', label: 'Overview', icon: 'overview' },
  { key: 'transactions', label: 'Transactions', icon: 'transactions' },
  { key: 'budgets', label: 'Budgets', icon: 'budgets' },
  { key: 'accounts', label: 'Accounts', icon: 'accounts' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

type Props = { active: TabKey; onChange: (tab: TabKey) => void };

export const TabBar = ({ active, onChange }: Props) => (
  <View style={[styles.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
    <View style={styles.inner}>
      {TABS.map((tab, i) => {
        const selected = tab.key === active;
        const color = selected ? colors.brandText : colors.textMuted;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityHint={`Tab ${i + 1} of ${TABS.length}`}
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View style={[styles.indicator, selected && styles.indicatorOn]} />
            <Icon name={tab.icon} size={24} color={color} />
            <Text numberOfLines={1} style={[styles.label, { color }, selected && styles.labelOn]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  inner: { flexDirection: 'row', width: '100%', maxWidth: 640, alignSelf: 'center' },
  tab: {
    flex: 1,
    minHeight: MIN_TOUCH + 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingTop: space.xs,
    paddingBottom: space.xs,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  indicator: { position: 'absolute', top: 0, height: 3, width: 32, borderRadius: 2 },
  indicatorOn: { backgroundColor: colors.brandText },
  label: { fontFamily: fonts.medium, fontSize: 11 },
  labelOn: { fontFamily: fonts.semibold },
});
