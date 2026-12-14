import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useStore } from '../state/store';
import { colors, MIN_TOUCH, space } from '../theme';
import type { Transaction } from '../types';
import { formatShortDate } from '../utils/dates';
import { formatMoney } from '../utils/money';
import { Body, Caption, Label } from './Typography';

type Props = { transaction: Transaction; onPress?: (t: Transaction) => void; showDate?: boolean };

export const TransactionRow = memo(({ transaction: t, onPress, showDate }: Props) => {
  const { categoryById, accountById, currency } = useStore();
  const category = categoryById(t.categoryId);
  const account = accountById(t.accountId);
  const signed = t.type === 'income' ? t.amount : -t.amount;
  const amount = formatMoney(signed, currency, { signed: true });
  const title = t.note || category?.name || 'Transaction';
  const meta = [category?.name, account?.name, showDate ? formatShortDate(t.date) : null].filter(Boolean).join(' · ');
  const spoken = `${title}, ${t.type === 'income' ? 'income' : 'expense'} ${formatMoney(t.amount, currency)}, ${meta}`;

  const content = (
    <>
      <View style={[styles.dot, { backgroundColor: category?.color ?? colors.border }]} />
      <View style={styles.text}>
        <Label numberOfLines={1}>{title}</Label>
        <Caption numberOfLines={1}>{meta}</Caption>
      </View>
      <Body style={styles.amount} color={t.type === 'income' ? colors.success : colors.text}>
        {amount}
      </Body>
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={spoken}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => onPress(t)}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint="Opens the transaction to edit or delete it"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  dot: { width: 12, height: 12, borderRadius: 6 },
  text: { flex: 1, minWidth: 0 },
  amount: { fontVariant: ['tabular-nums'], fontFamily: 'Inter_600SemiBold' },
});
