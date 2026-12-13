import React, { useMemo, useState } from 'react';
import { ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import type { Transaction } from '../types';
import { sortByDateDesc, useStore } from '../state/store';
import { colors, fonts, radius, space, touchTarget } from '../theme';
import { dayHeading, spokenMoney } from '../format';
import { ScreenHeader, layoutStyles } from '../components/layout';
import { Button, Chip, IconButton, Txt } from '../components/ui';
import { Icon } from '../components/Icon';
import { TransactionRow } from '../components/TransactionRow';
import { useTransactionEditor } from '../components/TransactionEditor';

const ALL = 'all';

export function TransactionsScreen() {
  const store = useStore();
  const editor = useTransactionEditor();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string>(ALL);
  const [accountId, setAccountId] = useState<string>(ALL);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortByDateDesc(store.transactions).filter((t) => {
      if (categoryId !== ALL && t.categoryId !== categoryId) return false;
      if (accountId !== ALL && t.accountId !== accountId) return false;
      if (!q) return true;
      const cat = store.category(t.categoryId)?.name ?? '';
      const acc = store.account(t.accountId)?.name ?? '';
      const amount = (t.amount / 100).toFixed(2);
      return [t.note, cat, acc, amount].some((s) => s.toLowerCase().includes(q));
    });
  }, [store, query, categoryId, accountId]);

  const sections = useMemo(() => groupByDay(filtered), [filtered]);
  const filtersActive = query !== '' || categoryId !== ALL || accountId !== ALL;

  const header = (
    <View style={[layoutStyles.column, styles.headerBlock]}>
      <ScreenHeader
        title="Transactions"
        subtitle={`${filtered.length} ${filtered.length === 1 ? 'transaction' : 'transactions'}${filtersActive ? ' match' : ''}`}
        right={
          <Button
            label="Add"
            icon="plus"
            compact
            onPress={() =>
              editor.openNew({
                accountId: accountId !== ALL ? accountId : undefined,
                categoryId: categoryId !== ALL ? categoryId : undefined,
                kind: categoryId !== ALL ? store.category(categoryId)?.kind : undefined,
              })
            }
            accessibilityLabel="Add transaction"
          />
        }
      />
      <View style={styles.search}>
        <Icon name="search" size={20} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes, categories, amounts"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search transactions"
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? <IconButton icon="close" label="Clear search" onPress={() => setQuery('')} color={colors.textMuted} /> : null}
      </View>

      <FilterRow label="Category">
        <Chip label="All categories" selected={categoryId === ALL} onPress={() => setCategoryId(ALL)} />
        {store.categories.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            dotColor={c.color}
            selected={categoryId === c.id}
            onPress={() => setCategoryId(c.id)}
          />
        ))}
      </FilterRow>
      <FilterRow label="Account">
        <Chip label="All accounts" selected={accountId === ALL} onPress={() => setAccountId(ALL)} />
        {store.accounts.map((a) => (
          <Chip key={a.id} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
        ))}
      </FilterRow>
      {filtersActive ? (
        <Button
          label="Clear filters"
          tone="ghost"
          compact
          style={styles.clear}
          onPress={() => {
            setQuery('');
            setCategoryId(ALL);
            setAccountId(ALL);
          }}
        />
      ) : null}
    </View>
  );

  return (
    <SectionList
      sections={sections}
      keyExtractor={(t) => t.id}
      ListHeaderComponent={header}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.listContent}
      renderSectionHeader={({ section }) => (
        <View
          style={[layoutStyles.column, styles.dayHeader]}
          accessible
          accessibilityRole="header"
          accessibilityLabel={`${section.title}, net ${spokenMoney(section.net, store.currency)}`}
        >
          <Txt variant="label" color={colors.textMuted}>
            {section.title}
          </Txt>
          <Txt variant="caption" color={colors.textMuted} numeric>
            {store.money(section.net, true)}
          </Txt>
        </View>
      )}
      renderItem={({ item }) => (
        <View style={layoutStyles.column}>
          <TransactionRow tx={item} onPress={editor.openEdit} />
        </View>
      )}
      ListEmptyComponent={
        <View style={[layoutStyles.column, styles.empty]}>
          <Txt variant="bodyStrong">No transactions found</Txt>
          <Txt color={colors.textMuted}>Try another search or clear the filters.</Txt>
        </View>
      }
    />
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.filter}>
      <Txt variant="label" color={colors.textMuted}>
        Filter by {label.toLowerCase()}
      </Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="radiogroup"
        accessibilityLabel={`Filter by ${label.toLowerCase()}`}
      >
        {children}
      </ScrollView>
    </View>
  );
}

interface DaySection {
  title: string;
  date: string;
  net: number;
  data: Transaction[];
}

function groupByDay(list: Transaction[]): DaySection[] {
  const sections: DaySection[] = [];
  for (const t of list) {
    let last = sections[sections.length - 1];
    if (!last || last.date !== t.date) {
      last = { title: dayHeading(t.date), date: t.date, net: 0, data: [] };
      sections.push(last);
    }
    last.data.push(t);
    last.net += t.kind === 'income' ? t.amount : -t.amount;
  }
  return sections;
}

const styles = StyleSheet.create({
  listContent: { paddingBottom: space.xxl },
  headerBlock: { gap: space.md, paddingBottom: space.sm },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touchTarget + 4,
    paddingLeft: space.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: touchTarget,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  filter: { gap: space.xs + space.xxs },
  chips: { gap: space.sm, paddingRight: space.lg },
  clear: { alignSelf: 'flex-start' },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: space.lg,
    paddingBottom: space.xs,
  },
  empty: { paddingVertical: space.xxl, alignItems: 'center', gap: space.xs },
});
