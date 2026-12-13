import { Image, View } from 'react-native';
import { Card, EmptyState, ListGroup, Page, Price, ProgressLine, Row, ScreenTitle, SectionHeader, StatTile, Txt, useTheme } from 'appgenome';
import { logo } from '../brand';
import { EXPENSE_CATEGORIES } from '../domain/catalog';
import { monthOf, monthTitle, todayIso } from '../domain/dates';
import { inMonth, newestFirst, spentByCategory, totalBalance, totalOf } from '../domain/ledger';
import type { Transaction } from '../domain/types';
import { TransactionRow } from './TransactionRow';
import { useMoney, useStore } from '../store/StoreProvider';

const LATEST_COUNT = 5;

export const OverviewScreen = ({ onOpen, onSeeAll }: { onOpen: (tx: Transaction) => void; onSeeAll: () => void }) => {
  const theme = useTheme();
  const { transactions, currency } = useStore();
  const money = useMoney();
  const today = todayIso();
  const thisMonth = inMonth(transactions, monthOf(today));
  const income = totalOf(thisMonth, 'income');
  const spending = totalOf(thisMonth, 'expense');
  const spent = spentByCategory(thisMonth);
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({ category: c, amount: spent[c.id] ?? 0 }))
    .filter((r) => r.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const latest = newestFirst(transactions).slice(0, LATEST_COUNT);
  const shareOfIncome = income > 0 ? spending / income : 0;

  return (
    <Page>
      <Row gap="inline">
        <Image source={logo} accessibilityLabel="Penny logo" resizeMode="contain" style={{ width: theme.ui.brandmark, height: theme.ui.brandmark }} />
        <ScreenTitle title="Overview" overline={monthTitle(today)} />
      </Row>

      <Card tone="accent">
        <Txt variant="label">Total balance</Txt>
        <Price amount={totalBalance(transactions)} currency={currency} exact size="lg" />
        <Txt muted>Across checking, savings and your credit card</Txt>
      </Card>

      <Row gap="inline">
        <StatTile label="Income" value={money(income)} />
        <StatTile label="Spent" value={money(spending)} better="down" />
      </Row>

      <Card>
        <Txt variant="headline">Income against spending</Txt>
        <ProgressLine value={shareOfIncome} />
        <Txt muted>
          {income > 0 ? `${Math.round(shareOfIncome * 100)}% of this month's income is spent` : 'No income recorded this month yet'}
        </Txt>
      </Card>

      <Card>
        <Txt variant="headline">Spending by category</Txt>
        {byCategory.length === 0 ? (
          <EmptyState icon="bag" title="Nothing spent yet" body="Expenses this month appear here." />
        ) : (
          byCategory.map((r) => (
            <View
              key={r.category.id}
              accessible
              accessibilityLabel={`${r.category.label}, ${money(r.amount)}, ${Math.round((r.amount / spending) * 100)}% of spending`}
              style={{ gap: theme.ui.space.tight }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.ui.space.inline }}>
                <Txt style={{ flexShrink: 1 }}>{r.category.label}</Txt>
                <Txt variant="headline">{money(r.amount)}</Txt>
              </View>
              <ProgressLine value={r.amount / spending} />
            </View>
          ))
        )}
      </Card>

      <SectionHeader title="Latest transactions" action="See all" onAction={onSeeAll} />
      {latest.length === 0 ? (
        <EmptyState icon="list" title="No transactions yet" body="Add one from the Transactions tab." />
      ) : (
        <ListGroup>
          {latest.map((t, i) => (
            <TransactionRow key={t.id} tx={t} last={i === latest.length - 1} onPress={onOpen} />
          ))}
        </ListGroup>
      )}
    </Page>
  );
};
