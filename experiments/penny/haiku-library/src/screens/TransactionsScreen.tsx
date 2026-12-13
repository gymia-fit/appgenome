import { useState } from 'react';
import { View } from 'react-native';
import { EmptyState, ListGroup, Page, Row, ScreenTitle, SearchField, Select, SectionHeader, useMainAction, useTheme } from 'appgenome';
import { ACCOUNTS, CATEGORIES } from '../domain/catalog';
import { dayLabel, monthTitle, todayIso } from '../domain/dates';
import { groupByDay, matchesQuery } from '../domain/ledger';
import type { AccountId, CategoryId, Transaction } from '../domain/types';
import { useStore } from '../store/StoreProvider';
import { TransactionRow } from './TransactionRow';

type CategoryFilter = 'all' | CategoryId;
type AccountFilter = 'all' | AccountId;

const CATEGORY_OPTIONS: readonly { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'All categories' },
  ...CATEGORIES.map((c) => ({ value: c.id, label: c.label })),
];
const ACCOUNT_OPTIONS: readonly { value: AccountFilter; label: string }[] = [
  { value: 'all', label: 'All accounts' },
  ...ACCOUNTS.map((a) => ({ value: a.id, label: a.name })),
];

export const TransactionsScreen = ({ onOpen }: { onOpen: (tx: Transaction) => void }) => {
  const theme = useTheme();
  const main = useMainAction();
  const { transactions } = useStore();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [accountFilter, setAccountFilter] = useState<AccountFilter>('all');

  const visible = transactions.filter(
    (t) => (categoryFilter === 'all' || t.category === categoryFilter) && (accountFilter === 'all' || t.account === accountFilter) && matchesQuery(t, query),
  );
  const groups = groupByDay(visible);
  const clear = () => {
    setQuery('');
    setCategoryFilter('all');
    setAccountFilter('all');
  };

  return (
    <Page fab={main.floating}>
      <ScreenTitle title="Transactions" overline={monthTitle(todayIso())} right={main.inBar} />
      <SearchField label="Search transactions" value={query} onChangeText={setQuery} />
      <Row gap="inline">
        <View style={{ flex: 1 }}>
          <Select label="Category" value={categoryFilter} onChange={setCategoryFilter} options={CATEGORY_OPTIONS} />
        </View>
        <View style={{ flex: 1 }}>
          <Select label="Account" value={accountFilter} onChange={setAccountFilter} options={ACCOUNT_OPTIONS} />
        </View>
      </Row>

      {groups.length === 0 ? (
        <EmptyState icon="search" title="No transactions match" body="Try another word or clear the filters." action="Clear filters" onAction={clear} />
      ) : (
        groups.map((group) => (
          <View key={group.date} style={{ gap: theme.ui.space.tight }}>
            <SectionHeader title={dayLabel(group.date)} />
            <ListGroup>
              {group.items.map((t, i) => (
                <TransactionRow key={t.id} tx={t} last={i === group.items.length - 1} onPress={onOpen} />
              ))}
            </ListGroup>
          </View>
        ))
      )}
    </Page>
  );
};
