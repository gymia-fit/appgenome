import { StyleSheet, View } from 'react-native';
import { signedAmount, sortByDateDesc, useStore } from '../state/store';
import { colors, space } from '../theme';
import type { Transaction } from '../types';
import { formatDayHeading } from '../utils/dates';
import { formatMoney } from '../utils/money';
import { Card } from './Card';
import { TransactionRow } from './TransactionRow';
import { Caption, Label } from './Typography';

type Props = { transactions: Transaction[]; onPressItem: (t: Transaction) => void };

export const groupByDay = (list: Transaction[]): { date: string; items: Transaction[] }[] => {
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const t of sortByDateDesc(list)) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }
  return groups;
};

/** Transactions grouped under a heading per day, with each day's net total. */
export const DayGroups = ({ transactions, onPressItem }: Props) => {
  const { currency } = useStore();
  return (
    <View style={styles.list}>
      {groupByDay(transactions).map((g) => {
        const net = g.items.reduce((s, t) => s + signedAmount(t), 0);
        return (
          <View key={g.date} style={styles.group}>
            <View style={styles.groupHeader} accessibilityRole="header">
              <Label>{formatDayHeading(g.date)}</Label>
              <Caption accessibilityLabel={`Net for the day ${formatMoney(net, currency)}`}>
                {formatMoney(net, currency, { signed: true })}
              </Caption>
            </View>
            <Card style={styles.card}>
              {g.items.map((t, i) => (
                <View key={t.id} style={i > 0 ? styles.divider : null}>
                  <TransactionRow transaction={t} onPress={onPressItem} />
                </View>
              ))}
            </Card>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { gap: space.lg },
  group: { gap: space.sm },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: space.xs },
  card: { paddingVertical: space.xs, paddingHorizontal: space.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.surfaceAlt },
});
