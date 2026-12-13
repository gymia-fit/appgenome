import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TabKey } from '../types';
import { colors, fonts, maxContentWidth, space, touchTarget } from '../theme';
import { Icon, type IconName } from './Icon';

export const TABS: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'overview', label: 'Overview', icon: 'home' },
  { key: 'transactions', label: 'Transactions', icon: 'list' },
  { key: 'budgets', label: 'Budgets', icon: 'budget' },
  { key: 'accounts', label: 'Accounts', icon: 'wallet' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

export function TabBar({
  active,
  onChange,
  bottomInset,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  bottomInset: number;
}) {
  return (
    <View style={[styles.bar, { paddingBottom: bottomInset }]}>
      <View style={styles.inner} accessibilityRole="tablist">
        {TABS.map((t, i) => {
          const selected = t.key === active;
          const color = selected ? colors.accentText : colors.textMuted;
          return (
            <Pressable
              key={t.key}
              onPress={() => onChange(t.key)}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityHint={`Tab ${i + 1} of ${TABS.length}`}
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={[styles.pill, selected && styles.pillActive]}>
                <Icon name={t.icon} size={22} color={color} strokeWidth={selected ? 2.4 : 2} />
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.label, { color }, selected && styles.labelActive]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  inner: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  tab: {
    flex: 1,
    minHeight: touchTarget + 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xs + space.xxs,
    gap: space.xxs,
  },
  pressed: { opacity: 0.7 },
  pill: {
    paddingHorizontal: space.md,
    paddingVertical: space.xxs,
    borderRadius: 999,
  },
  pillActive: { backgroundColor: colors.accentSoft },
  label: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
  labelActive: { fontFamily: fonts.semibold },
});
