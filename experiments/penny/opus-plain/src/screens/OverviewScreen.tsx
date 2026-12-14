import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LogoMark } from '../components/Logo';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { TransactionRow } from '../components/TransactionRow';
import { Body, Caption, Display, Heading, Label } from '../components/Typography';
import { sortByDateDesc, useStore } from '../state/store';
import { colors, fonts, space } from '../theme';
import type { TabKey, Transaction } from '../types';
import { currentMonthKey, formatMonth } from '../utils/dates';
import { formatMoney } from '../utils/money';
import { inMonth, spendingByCategory, totals } from '../utils/stats';
import brand from '../../assets/brand/brand.json';

type Props = { onNavigate: (tab: TabKey) => void; onEdit: (t: Transaction) => void; onAdd: () => void };

export const OverviewScreen = ({ onNavigate, onEdit, onAdd }: Props) => {
  const { transactions, accounts, balanceOf, currency, categoryById } = useStore();
  const month = currentMonthKey();

  const { income, expense, byCategory, latest } = useMemo(() => {
    const monthTx = inMonth(transactions, month);
    const t = totals(monthTx);
    const cats = Object.entries(spendingByCategory(monthTx)).sort((a, b) => b[1] - a[1]);
    return { ...t, byCategory: cats, latest: sortByDateDesc(transactions).slice(0, 5) };
  }, [transactions, month]);

  const total = accounts.reduce((s, a) => s + balanceOf(a.id), 0);
  const net = income - expense;
  const maxFlow = Math.max(income, expense, 1);
  const maxCat = byCategory[0]?.[1] ?? 1;

  return (
    <Screen>
      <View style={styles.brandRow}>
        <LogoMark size={36} />
        <View>
          <Heading accessibilityRole="header" style={styles.brandName}>
            {brand.brandJson.name}
          </Heading>
          <Caption>{brand.brandJson.tagline}</Caption>
        </View>
      </View>

      <Card style={styles.hero} accessible accessibilityLabel={`Total balance across all accounts: ${formatMoney(total, currency)}`}>
        <Caption color="#d9f4f4">Total balance</Caption>
        <Display color="#ffffff" style={styles.heroAmount}>
          {formatMoney(total, currency)}
        </Display>
        <Caption color="#d9f4f4">Across {accounts.length} accounts</Caption>
      </Card>

      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Heading>This month</Heading>
          <Caption>{formatMonth(month)}</Caption>
        </View>
        <View accessible accessibilityLabel={`Income ${formatMoney(income, currency)}`} style={styles.flowRow}>
          <View style={styles.flowLabel}>
            <Label>Income</Label>
            <Body style={styles.num} color={colors.success}>
              {formatMoney(income, currency)}
            </Body>
          </View>
          <ProgressBar value={income / maxFlow} color={colors.success} />
        </View>
        <View accessible accessibilityLabel={`Spending ${formatMoney(expense, currency)}`} style={styles.flowRow}>
          <View style={styles.flowLabel}>
            <Label>Spending</Label>
            <Body style={styles.num} color={colors.danger}>
              {formatMoney(expense, currency)}
            </Body>
          </View>
          <ProgressBar value={expense / maxFlow} color={colors.danger} />
        </View>
        <View style={[styles.netBox, { backgroundColor: net >= 0 ? colors.successSoft : colors.dangerSoft }]} accessible>
          <Body>{net >= 0 ? 'You saved' : 'You overspent by'}</Body>
          <Label color={net >= 0 ? colors.success : colors.danger} style={styles.num}>
            {formatMoney(Math.abs(net), currency)}
          </Label>
        </View>
      </Card>

      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Heading>Spending by category</Heading>
        </View>
        {byCategory.length === 0 ? (
          <Body muted>No spending yet this month.</Body>
        ) : (
          byCategory.map(([id, cents]) => {
            const cat = categoryById(id);
            const share = expense > 0 ? Math.round((cents / expense) * 100) : 0;
            return (
              <View
                key={id}
                style={styles.catRow}
                accessible
                accessibilityLabel={`${cat?.name ?? id}: ${formatMoney(cents, currency)}, ${share} percent of spending`}
              >
                <View style={styles.flowLabel}>
                  <View style={styles.catName}>
                    <View style={[styles.dot, { backgroundColor: cat?.color }]} />
                    <Body>{cat?.name ?? id}</Body>
                  </View>
                  <Body style={styles.num}>
                    {formatMoney(cents, currency)} <Caption>{share}%</Caption>
                  </Body>
                </View>
                <ProgressBar value={cents / maxCat} color={cat?.color} height={8} />
              </View>
            );
          })
        )}
      </Card>

      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Heading>Latest transactions</Heading>
        </View>
        {latest.length === 0 ? <Body muted>No transactions yet.</Body> : null}
        {latest.map((t) => (
          <TransactionRow key={t.id} transaction={t} onPress={onEdit} showDate />
        ))}
        <View style={styles.actions}>
          <Button label="See all" variant="secondary" onPress={() => onNavigate('transactions')} style={styles.flex} accessibilityLabel="See all transactions" />
          <Button label="Add" icon="plus" onPress={onAdd} style={styles.flex} accessibilityLabel="Add transaction" />
        </View>
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  brandName: { fontSize: 26, lineHeight: 30, color: colors.brandDark },
  hero: { backgroundColor: colors.brandDark, borderColor: colors.brandDark, gap: space.xs, paddingVertical: space.xl },
  heroAmount: { fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'] },
  section: { gap: space.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' },
  flowRow: { gap: space.xs },
  flowLabel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  num: { fontFamily: fonts.semibold, fontVariant: ['tabular-nums'] },
  netBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: space.md, borderRadius: 10 },
  catRow: { gap: 6 },
  catName: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  actions: { flexDirection: 'row', gap: space.md, marginTop: space.xs },
  flex: { flex: 1 },
});
