import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useStore } from '../state/store';
import { colors, radius, space, touchTarget } from '../theme';
import { CURRENCIES, formatMoney } from '../format';
import { Screen, ScreenHeader } from '../components/layout';
import { Card, Txt } from '../components/ui';
import { Logo } from '../components/Logo';

export function SettingsScreen() {
  const { currency, setCurrency } = useStore();

  return (
    <Screen header={<ScreenHeader title="Settings" />}>
      <Card>
        <Txt variant="heading" accessibilityRole="header">
          Currency
        </Txt>
        <Txt variant="caption" color={colors.textMuted} style={styles.help}>
          Used for every amount in Penny. Amounts are shown in this currency, not converted.
        </Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel="Currency" style={styles.options}>
          {CURRENCIES.map((c) => {
            const selected = c.code === currency;
            return (
              <Pressable
                key={c.code}
                onPress={() => setCurrency(c.code)}
                accessibilityRole="radio"
                accessibilityLabel={`${c.name}, ${c.code}`}
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
              >
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <View style={styles.flex}>
                  <Txt variant="bodyStrong">
                    {c.name} ({c.code})
                  </Txt>
                  <Txt variant="caption" color={colors.textMuted} numeric>
                    Example: {formatMoney(123456, c.code)}
                  </Txt>
                </View>
                <Txt variant="heading" color={colors.accentText}>
                  {c.symbol}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <View style={styles.about}>
          <Logo size={48} />
          <View style={styles.flex}>
            <Txt variant="heading">Penny</Txt>
            <Txt variant="caption" color={colors.textMuted}>
              Money, calmly. Your data stays on this device for this session only.
            </Txt>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  help: { marginTop: space.xs, marginBottom: space.md },
  options: { gap: space.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touchTarget + 16,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionSelected: { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.7 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  about: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
