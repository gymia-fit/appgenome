import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { LogoMark } from '../components/Logo';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { Body, Caption, Heading, Label } from '../components/Typography';
import { useStore } from '../state/store';
import { colors, MIN_TOUCH, space } from '../theme';
import { CURRENCIES, formatMoney } from '../utils/money';
import brand from '../../assets/brand/brand.json';

export const SettingsScreen = () => {
  const { currency, setCurrency } = useStore();
  return (
    <Screen>
      <ScreenHeader title="Settings" />
      <Card style={styles.card}>
        <Heading>Currency</Heading>
        <Caption>Used for every amount in the app. Amounts are shown, not converted.</Caption>
        <View accessibilityRole="radiogroup" accessibilityLabel="Currency">
          {CURRENCIES.map((c, i) => {
            const selected = c.code === currency;
            return (
              <Pressable
                key={c.code}
                onPress={() => setCurrency(c.code)}
                accessibilityRole="radio"
                accessibilityLabel={`${c.name} (${c.code})`}
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, i > 0 && styles.divider, pressed && styles.pressed]}
              >
                <View style={styles.symbol}>
                  <Label color={colors.brandText}>{c.symbol}</Label>
                </View>
                <View style={styles.flex}>
                  <Label>{c.name}</Label>
                  <Caption>
                    {c.code} · e.g. {formatMoney(123456, c.code)}
                  </Caption>
                </View>
                <View style={[styles.radio, selected && styles.radioOn]}>
                  {selected ? <Icon name="check" size={16} color={colors.onBrand} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={[styles.card, styles.about]}>
        <LogoMark size={48} />
        <Heading>{brand.brandJson.name}</Heading>
        <Body muted>{brand.brandJson.tagline}</Body>
        <Caption style={styles.center}>Your data lives in memory on this device and resets when the app restarts.</Caption>
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  card: { gap: space.sm },
  option: { minHeight: MIN_TOUCH + 16, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  divider: { borderTopWidth: 1, borderTopColor: colors.surfaceAlt },
  pressed: { backgroundColor: colors.surfaceAlt },
  symbol: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: colors.brandText, borderColor: colors.brandText },
  about: { alignItems: 'center' },
  center: { textAlign: 'center' },
});
