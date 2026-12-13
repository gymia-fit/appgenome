import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Category } from '../types';
import { summarizeMonth, useStore } from '../state/store';
import { colors, fonts, radius, space } from '../theme';
import { centsToInput, currentMonthKey, monthLabel, parseAmount, spokenMoney } from '../format';
import { Screen, ScreenHeader } from '../components/layout';
import { Button, Card, Field, ProgressBar, Txt } from '../components/ui';
import { Icon } from '../components/Icon';

export function BudgetsScreen() {
  const store = useStore();
  const { money, currency } = store;
  const month = summarizeMonth(store.transactions);
  const spentBy = new Map(month.byCategory.map((c) => [c.categoryId, c.total]));
  const budgeted = store.categories.filter((c) => c.kind === 'expense');

  const rows = budgeted.map((c) => {
    const limit = store.budgets[c.id] ?? 0;
    const spent = spentBy.get(c.id) ?? 0;
    return { category: c, limit, spent, left: limit - spent };
  });
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
  const overCount = rows.filter((r) => r.left < 0).length;

  return (
    <Screen header={<ScreenHeader title="Budgets" subtitle={monthLabel(currentMonthKey())} />}>
      <Card>
        <View
          accessible
          accessibilityLabel={`Spent ${spokenMoney(totalSpent, currency)} of ${spokenMoney(totalLimit, currency)} budgeted this month. ${
            overCount > 0 ? `${overCount} ${overCount === 1 ? 'category is' : 'categories are'} over budget.` : 'All categories are within budget.'
          }`}
          style={styles.summary}
        >
          <Txt variant="label" color={colors.textMuted}>
            Spent this month
          </Txt>
          <Txt variant="title" numeric>
            {money(totalSpent)}
            <Txt variant="body" color={colors.textMuted}>
              {' '}of {money(totalLimit)}
            </Txt>
          </Txt>
          <ProgressBar
            ratio={totalLimit > 0 ? totalSpent / totalLimit : 0}
            color={totalSpent > totalLimit ? colors.dangerText : colors.accent}
            height={12}
          />
          {overCount > 0 ? (
            <View style={styles.alert}>
              <Icon name="alert" size={20} color={colors.dangerText} />
              <Txt variant="label" color={colors.dangerText} style={styles.flex}>
                {overCount} {overCount === 1 ? 'category is' : 'categories are'} over budget
              </Txt>
            </View>
          ) : (
            <Txt variant="label" color={colors.successText}>
              Every category is within budget.
            </Txt>
          )}
        </View>
      </Card>

      {rows
        .slice()
        .sort((a, b) => Number(b.left < 0) - Number(a.left < 0) || b.spent / (b.limit || 1) - a.spent / (a.limit || 1))
        .map((r) => (
          <BudgetCard key={r.category.id} {...r} />
        ))}
    </Screen>
  );
}

function BudgetCard({
  category,
  limit,
  spent,
  left,
}: {
  category: Category;
  limit: number;
  spent: number;
  left: number;
}) {
  const { money, currency, setBudget } = useStore();
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState(centsToInput(limit));
  const [error, setError] = useState<string | null>(null);
  const over = left < 0;
  const ratio = limit > 0 ? spent / limit : spent > 0 ? 1 : 0;

  const save = () => {
    const cents = parseAmount(input);
    if (cents === null) {
      setError('Enter a budget greater than zero');
      return;
    }
    setBudget(category.id, cents);
    setError(null);
    setEditing(false);
  };

  const status = over
    ? `Over budget by ${spokenMoney(-left, currency)}`
    : `${spokenMoney(left, currency)} left`;

  return (
    <Card style={over && styles.overCard}>
      <View
        accessible
        accessibilityLabel={`${category.name}: spent ${spokenMoney(spent, currency)} of ${spokenMoney(limit, currency)}. ${status}.`}
        style={styles.cardBody}
      >
        <View style={styles.head}>
          <View style={[styles.dot, { backgroundColor: category.color }]} />
          <Txt variant="bodyStrong" style={styles.flex} numberOfLines={1}>
            {category.name}
          </Txt>
          {over ? (
            <View style={styles.badge}>
              <Icon name="alert" size={16} color={colors.onAccent} />
              <Txt variant="caption" color={colors.onAccent} style={styles.badgeText}>
                Over budget
              </Txt>
            </View>
          ) : null}
        </View>
        <ProgressBar ratio={ratio} color={over ? colors.dangerText : category.color} height={10} />
        <View style={styles.numbers}>
          <Txt variant="caption" color={colors.textMuted} numeric>
            {money(spent)} of {money(limit)}
          </Txt>
          <Txt variant="label" numeric color={over ? colors.dangerText : colors.successText}>
            {over ? `${money(-left)} over` : `${money(left)} left`}
          </Txt>
        </View>
      </View>

      {editing ? (
        <View style={styles.editor}>
          <Field
            label={`Monthly budget for ${category.name} (${currency})`}
            value={input}
            onChangeText={setInput}
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={error}
            onSubmitEditing={save}
          />
          <View style={styles.actions}>
            <Button
              label="Cancel"
              tone="secondary"
              style={styles.flex}
              onPress={() => {
                setEditing(false);
                setError(null);
                setInput(centsToInput(limit));
              }}
            />
            <Button label="Save" icon="check" style={styles.flex} onPress={save} />
          </View>
        </View>
      ) : (
        <Button
          label="Edit budget"
          tone="ghost"
          compact
          style={styles.editButton}
          accessibilityLabel={`Edit budget for ${category.name}`}
          onPress={() => {
            setInput(centsToInput(limit));
            setEditing(true);
          }}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { gap: space.sm },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerSoft,
  },
  overCard: { borderColor: colors.dangerText, borderWidth: 2, backgroundColor: colors.dangerSoft },
  cardBody: { gap: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 12, height: 12, borderRadius: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.dangerText,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs,
  },
  badgeText: { fontFamily: fonts.semibold },
  numbers: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editButton: { alignSelf: 'flex-start', marginTop: space.xs, marginLeft: -space.md },
  editor: { gap: space.md, marginTop: space.md },
  actions: { flexDirection: 'row', gap: space.md },
});
