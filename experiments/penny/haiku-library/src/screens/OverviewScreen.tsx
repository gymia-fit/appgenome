import { View } from 'react-native';
import { Card, ListGroup, ProgressLine, Row, ScreenTitle, SectionHeader, StatTile, Txt, useTheme } from 'appgenome';
import { Screen } from '../components/Screen';
import { TransactionRow } from '../components/TransactionRows';
import { categoryById } from '../domain/categories';
import { monthLabel } from '../domain/dates';
import { groupByDay, inMonth, monthTotals, spendingByCategory, totalBalance } from '../domain/ledger';
import { money } from '../domain/money';
import { useLedger, useUi } from '../state/store';

export const OverviewScreen = () => {
  const { accounts, transactions, currency, now } = useLedger();
  const { openTransaction } = useUi();
  const theme = useTheme();
  const total = totalBalance(accounts, transactions);
  const month = inMonth(transactions, now);
  const { income, spending } = monthTotals(month);
  const byCategory = spendingByCategory(month);
  const latest = groupByDay(transactions).flatMap((g) => g.items).slice(0, 5);
  const spread = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: theme.ui.space.inline };

  return (
    <Screen>
      <ScreenTitle title="Overview" overline={monthLabel(now)} />
      <Card tone="accent">
        <Txt variant="caption">Total balance</Txt>
        <Txt variant="display">{money(total, currency)}</Txt>
        <Txt variant="caption">Across {accounts.length} accounts</Txt>
      </Card>

      <SectionHeader title="This month" />
      <Row gap="inline">
        <StatTile label="Income" value={money(income, currency)} />
        <StatTile label="Spending" value={money(spending, currency)} />
      </Row>

      <SectionHeader title="Spending by category" />
      <Card>
        {byCategory.length === 0 ? <Txt variant="caption">No spending yet this month.</Txt> : null}
        {byCategory.map((row) => (
          <View key={row.categoryId} style={{ gap: theme.ui.space.tight }}>
            <View style={spread}>
              <Txt>{categoryById(row.categoryId)?.name ?? 'Other'}</Txt>
              <Txt variant="headline">{money(row.spent, currency)}</Txt>
            </View>
            <ProgressLine value={spending > 0 ? row.spent / spending : 0} />
          </View>
        ))}
      </Card>

      <SectionHeader title="Latest transactions" />
      <ListGroup>
        {latest.map((t, i) => (
          <TransactionRow key={t.id} transaction={t} last={i === latest.length - 1} onOpen={openTransaction} />
        ))}
      </ListGroup>
    </Screen>
  );
};
