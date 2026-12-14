import { Card, IconTile, ProgressLine, Row, ScreenTitle, StatTile, Txt, useTheme } from 'appgenome';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { categoryById } from '../domain/categories';
import { monthLabel } from '../domain/dates';
import { budgetRows, inMonth, type BudgetRow } from '../domain/ledger';
import { money } from '../domain/money';
import { useLedger, useUi } from '../state/store';

const BudgetCard = ({ row }: { row: BudgetRow }) => {
  const { currency } = useLedger();
  const { openBudget } = useUi();
  const theme = useTheme();
  const icon = categoryById(row.categoryId)?.icon ?? 'tag';
  const status = row.over
    ? `${money(-row.left, currency)} over budget`
    : `${money(row.left, currency)} left`;
  const label = `${row.name}: ${money(row.spent, currency)} spent of ${money(row.limit, currency)}. ${status}. Tap to change the limit.`;
  return (
    <Card onPress={() => openBudget(row.categoryId)} accessibilityLabel={label}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.ui.space.inline }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline, flexShrink: 1 }}>
          <IconTile icon={icon} />
          <Txt variant="headline">{row.name}</Txt>
        </View>
      </View>
      <ProgressLine value={Math.min(row.ratio, 1)} />
      <Txt variant="caption">{`${money(row.spent, currency)} of ${money(row.limit, currency)} spent`}</Txt>
      <Txt variant="label" color={row.over ? theme.colors.danger : undefined}>{status}</Txt>
    </Card>
  );
};

export const BudgetsScreen = () => {
  const { budgets, transactions, currency, now } = useLedger();
  const rows = budgetRows(budgets, inMonth(transactions, now));
  const spent = rows.reduce((sum, r) => sum + r.spent, 0);
  const left = rows.reduce((sum, r) => sum + r.left, 0);
  const overCount = rows.filter((r) => r.over).length;

  return (
    <Screen>
      <ScreenTitle title="Budgets" overline={monthLabel(now)} />
      <Row gap="inline">
        <StatTile label="Spent on budgets" value={money(spent, currency)} />
        <StatTile label="Left" value={money(left, currency)} />
      </Row>
      <Txt variant="caption">
        {overCount === 0 ? 'Every category is within its limit.' : `${overCount} ${overCount === 1 ? 'category is' : 'categories are'} over budget.`} Tap a category to change its monthly limit.
      </Txt>
      {rows.map((row) => (
        <BudgetCard key={row.categoryId} row={row} />
      ))}
    </Screen>
  );
};
