import { useMemo, useState } from 'react';
import { ChipGroup, ScreenTitle, SearchField, useMainAction } from 'appgenome';
import { Screen } from '../components/Screen';
import { TransactionGroups } from '../components/TransactionRows';
import { CATEGORIES, categoryById } from '../domain/categories';
import { monthLabel } from '../domain/dates';
import { useLedger, useUi } from '../state/store';
import type { Transaction } from '../domain/types';

const ALL = 'all';

export const TransactionsScreen = () => {
  const { transactions, accounts, now } = useLedger();
  const { openTransaction } = useUi();
  // The app bar or the floating button, as this platform places the section's one action.
  const main = useMainAction();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState(ALL);
  const [accountId, setAccountId] = useState(ALL);

  const visible = useMemo<Transaction[]>(() => {
    const needle = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (categoryId !== ALL && t.categoryId !== categoryId) return false;
      if (accountId !== ALL && t.accountId !== accountId) return false;
      if (!needle) return true;
      const category = categoryById(t.categoryId)?.name ?? '';
      const account = accounts.find((a) => a.id === t.accountId)?.name ?? '';
      return [t.note, category, account].some((text) => text.toLowerCase().includes(needle));
    });
  }, [transactions, accounts, query, categoryId, accountId]);

  const categoryOptions = [{ value: ALL, label: 'All' }, ...CATEGORIES.map((c) => ({ value: c.id, label: c.name }))];
  const accountOptions = [{ value: ALL, label: 'All accounts' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))];

  return (
    <Screen trailing={main.inBar} floating={main.floating}>
      <ScreenTitle title="Transactions" overline={monthLabel(now)} />
      <SearchField label="Search transactions" value={query} onChangeText={setQuery} />
      <ChipGroup label="Category" single value={[categoryId]} options={categoryOptions} onChange={(v) => setCategoryId(v[0] ?? ALL)} />
      <ChipGroup label="Account" single value={[accountId]} options={accountOptions} onChange={(v) => setAccountId(v[0] ?? ALL)} />
      <TransactionGroups
        transactions={visible}
        onOpen={openTransaction}
        empty={{ title: 'No transactions match', body: 'Try another word, or choose All for category and account.' }}
      />
    </Screen>
  );
};
