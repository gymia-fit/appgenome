import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { TabKey } from '../types';
import { sortByDateDesc, summarizeMonth, useStore } from '../state/store';
import { colors, space } from '../theme';
import { currentMonthKey, monthLabel, spokenMoney } from '../format';
import { Screen } from '../components/layout';
import { Logo } from '../components/Logo';
import { Button, Card, ProgressBar, SectionTitle, Txt } from '../components/ui';
import { TransactionRow } from '../components/TransactionRow';
import { useTransactionEditor } from '../components/TransactionEditor';

export function OverviewScreen({ onNavigate }: { onNavigate: (tab: TabKey) => void }) {
  const store = useStore();
  const editor = useTransactionEditor();
  const { money, currency } = store;
  const total = store.accounts.reduce((sum, a) => sum + store.accountBalance(a.id), 0);
  const month = summarizeMonth(store.transactions);
  const net = month.income - month.spending;
  const maxFlow = Math.max(month.income, month.spending, 1);
  const latest = sortByDateDesc(store.transactions).slice(0, 5);

  return (
    <Screen
      header={
        <View style={styles.brandRow}>
          <Logo size={36} />
          <View style={styles.flex}>
            <Txt variant="heading" accessibilityRole="header">
              Penny
            </Txt>
            <Txt variant="caption" color={colors.textMuted}>
              Money, calmly.
            </Txt>
          </View>
          <Button label="Add" icon="plus" compact onPress={() => editor.openNew()} accessibilityLabel="Add transaction" />
        </View>
      }
    >
      <View
        style={styles.hero}
        accessible
        accessibilityLabel={`Total balance across ${store.accounts.length} accounts: ${spokenMoney(total, currency)}`}
      >
        <Txt variant="label" color={colors.accentSoft}>
          Total balance
        </Txt>
        <Txt variant="display" color={colors.onAccent} numeric adjustsFontSizeToFit numberOfLines={1}>
          {money(total)}
        </Txt>
        <Txt variant="caption" color={colors.onAccent}>
          Across {store.accounts.length} accounts
        </Txt>
      </View>

      <Card>
        <SectionTitle>{monthLabel(currentMonthKey())}</SectionTitle>
        <FlowBar
          label="Income"
          amount={money(month.income)}
          spoken={spokenMoney(month.income, currency)}
          ratio={month.income / maxFlow}
          color={colors.success}
        />
        <FlowBar
          label="Spending"
          amount={money(month.spending)}
          spoken={spokenMoney(month.spending, currency)}
          ratio={month.spending / maxFlow}
          color={colors.dangerText}
        />
        <View style={styles.netRow} accessible accessibilityLabel={`Net this month: ${spokenMoney(net, currency)}`}>
          <Txt variant="label" color={colors.textMuted}>
            {net >= 0 ? 'Left over this month' : 'Overspent this month'}
          </Txt>
          <Txt variant="bodyStrong" numeric color={net >= 0 ? colors.successText : colors.dangerText}>
            {money(net, true)}
          </Txt>
        </View>
      </Card>

      <Card>
        <SectionTitle>Spending by category</SectionTitle>
        {month.byCategory.length === 0 ? (
          <Txt color={colors.textMuted}>No spending yet this month.</Txt>
        ) : (
          <View style={styles.catList}>
            {month.byCategory.map(({ categoryId, total: catTotal }) => {
              const cat = store.category(categoryId);
              const share = month.spending > 0 ? catTotal / month.spending : 0;
              const pct = Math.round(share * 100);
              return (
                <View
                  key={categoryId}
                  style={styles.catRow}
                  accessible
                  accessibilityLabel={`${cat?.name ?? categoryId}: ${spokenMoney(catTotal, currency)}, ${pct} percent of spending`}
                >
                  <View style={styles.catHead}>
                    <View style={[styles.dot, { backgroundColor: cat?.color ?? colors.textMuted }]} />
                    <Txt variant="label" style={styles.flex} numberOfLines={1}>
                      {cat?.name ?? categoryId}
                    </Txt>
                    <Txt variant="caption" color={colors.textMuted} numeric>
                      {pct}%
                    </Txt>
                    <Txt variant="label" numeric style={styles.catAmount}>
                      {money(catTotal)}
                    </Txt>
                  </View>
                  <ProgressBar ratio={share} color={cat?.color ?? colors.textMuted} />
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle
          action={
            <Button
              label="See all"
              tone="ghost"
              compact
              onPress={() => onNavigate('transactions')}
              accessibilityLabel="See all transactions"
            />
          }
        >
          Latest transactions
        </SectionTitle>
        {latest.length === 0 ? (
          <Txt color={colors.textMuted}>No transactions yet.</Txt>
        ) : (
          latest.map((tx) => <TransactionRow key={tx.id} tx={tx} onPress={editor.openEdit} showDate />)
        )}
      </Card>
    </Screen>
  );
}

function FlowBar({
  label,
  amount,
  spoken,
  ratio,
  color,
}: {
  label: string;
  amount: string;
  spoken: string;
  ratio: number;
  color: string;
}) {
  return (
    <View style={styles.flow} accessible accessibilityLabel={`${label} this month: ${spoken}`}>
      <View style={styles.flowHead}>
        <Txt variant="label" color={colors.textMuted}>
          {label}
        </Txt>
        <Txt variant="bodyStrong" numeric>
          {amount}
        </Txt>
      </View>
      <ProgressBar ratio={ratio} color={color} height={12} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.lg },
  hero: {
    backgroundColor: colors.brandDark,
    borderRadius: 18,
    padding: space.xl,
    gap: space.xs,
  },
  flow: { gap: space.xs + space.xxs, marginBottom: space.md },
  flowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  catList: { gap: space.md },
  catRow: { gap: space.xs + space.xxs },
  catHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  catAmount: { minWidth: 84, textAlign: 'right' },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
