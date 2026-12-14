import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Button, IconButton } from '../components/Button';
import { Chip } from '../components/Chip';
import { DayGroups } from '../components/DayGroups';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { Body, Caption, Label } from '../components/Typography';
import { useStore } from '../state/store';
import { colors, fonts, MIN_TOUCH, radius, space } from '../theme';
import type { Transaction } from '../types';
import { formatMoney } from '../utils/money';

type Props = { onEdit: (t: Transaction) => void; onAdd: () => void };

const ALL = 'all';

export const TransactionsScreen = ({ onEdit, onAdd }: Props) => {
  const { transactions, categories, accounts, categoryById, accountById, currency } = useStore();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState(ALL);
  const [accountId, setAccountId] = useState(ALL);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (categoryId !== ALL && t.categoryId !== categoryId) return false;
      if (accountId !== ALL && t.accountId !== accountId) return false;
      if (!q) return true;
      const haystack = [t.note, categoryById(t.categoryId)?.name, accountById(t.accountId)?.name, (t.amount / 100).toFixed(2)]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [transactions, query, categoryId, accountId, categoryById, accountById]);

  const filtersActive = query !== '' || categoryId !== ALL || accountId !== ALL;
  const net = filtered.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);

  const clear = () => {
    setQuery('');
    setCategoryId(ALL);
    setAccountId(ALL);
  };

  return (
    <Screen>
      <ScreenHeader title="Transactions" right={<IconButton icon="plus" label="Add transaction" onPress={onAdd} filled />} />

      <View style={styles.search}>
        <Icon name="search" size={20} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes, categories, accounts"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search transactions"
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? <IconButton icon="close" label="Clear search" onPress={() => setQuery('')} color={colors.textMuted} /> : null}
      </View>

      <View style={styles.filterBlock}>
        <Label>Category</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Filter by category">
          <Chip label="All" selected={categoryId === ALL} onPress={() => setCategoryId(ALL)} accessibilityLabel="Category: All" />
          {categories.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              swatch={c.color}
              selected={categoryId === c.id}
              onPress={() => setCategoryId(c.id)}
              accessibilityLabel={`Category: ${c.name}`}
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.filterBlock}>
        <Label>Account</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Filter by account">
          <Chip label="All" selected={accountId === ALL} onPress={() => setAccountId(ALL)} accessibilityLabel="Account: All" />
          {accounts.map((a) => (
            <Chip key={a.id} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} accessibilityLabel={`Account: ${a.name}`} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.summary}>
        <Caption accessibilityLiveRegion="polite">
          {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'} · net {formatMoney(net, currency, { signed: true })}
        </Caption>
        {filtersActive ? <Button label="Clear filters" variant="ghost" onPress={clear} /> : null}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Body muted>No transactions match.</Body>
          {filtersActive ? <Button label="Clear filters" variant="secondary" onPress={clear} /> : <Button label="Add transaction" icon="plus" onPress={onAdd} />}
        </View>
      ) : (
        <DayGroups transactions={filtered} onPressItem={onEdit} />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: MIN_TOUCH + 4,
    paddingLeft: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, minHeight: MIN_TOUCH, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  filterBlock: { gap: space.sm },
  chips: { gap: space.sm, paddingRight: space.lg },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: MIN_TOUCH },
  empty: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
});
