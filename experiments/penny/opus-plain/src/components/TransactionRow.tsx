import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Transaction } from '../types';
import { useStore } from '../state/store';
import { colors, radius, space, touchTarget } from '../theme';
import { longDate, shortDate, spokenMoney } from '../format';
import { Txt } from './ui';

export function TransactionRow({
  tx,
  onPress,
  showDate = false,
  showAccount = true,
}: {
  tx: Transaction;
  onPress: (tx: Transaction) => void;
  showDate?: boolean;
  showAccount?: boolean;
}) {
  const { category, account, money, currency } = useStore();
  const cat = category(tx.categoryId);
  const acc = account(tx.accountId);
  const signed = tx.kind === 'income' ? tx.amount : -tx.amount;
  const title = tx.note || cat?.name || 'Transaction';
  const meta = [cat?.name, showAccount ? acc?.name : null, showDate ? shortDate(tx.date) : null]
    .filter(Boolean)
    .join(' · ');
  const a11y = `${title}, ${tx.kind === 'income' ? 'income' : 'expense'} ${spokenMoney(tx.amount, currency)}, ${
    cat?.name ?? ''
  }, ${acc?.name ?? ''}, ${longDate(tx.date)}`;

  return (
    <Pressable
      onPress={() => onPress(tx)}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint="Opens the transaction to edit or delete it"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.badge, { backgroundColor: cat?.color ?? colors.textMuted }]}>
        <Txt variant="label" color={colors.onAccent}>
          {(cat?.name ?? '?').charAt(0)}
        </Txt>
      </View>
      <View style={styles.text}>
        <Txt variant="bodyStrong" numberOfLines={1}>
          {title}
        </Txt>
        <Txt variant="caption" color={colors.textMuted} numberOfLines={1}>
          {meta}
        </Txt>
      </View>
      <Txt variant="bodyStrong" numeric color={tx.kind === 'income' ? colors.successText : colors.text}>
        {money(signed, true)}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touchTarget + 12,
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  badge: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: space.xxs },
});
