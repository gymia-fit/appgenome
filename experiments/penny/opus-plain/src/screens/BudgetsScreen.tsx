import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import { TextField } from '../components/TextField';
import { Body, Caption, Heading, Label } from '../components/Typography';
import { useStore } from '../state/store';
import { colors, fonts, MIN_TOUCH, radius, space } from '../theme';
import type { Category } from '../types';
import { currentMonthKey, formatMonth } from '../utils/dates';
import { centsToInput, formatMoney, parseAmountToCents } from '../utils/money';
import { inMonth, spendingByCategory } from '../utils/stats';

export const BudgetsScreen = () => {
  const { transactions, categories, budgets, currency, setBudget } = useStore();
  const [editing, setEditing] = useState<Category | null>(null);
  const month = currentMonthKey();

  const spent = useMemo(() => spendingByCategory(inMonth(transactions, month)), [transactions, month]);
  const expenseCats = categories.filter((c) => c.type === 'expense');

  const rows = expenseCats
    .map((c) => {
      const budget = budgets[c.id] ?? 0;
      const used = spent[c.id] ?? 0;
      return { category: c, budget, used, left: budget - used, over: used > budget };
    })
    // Over-budget categories first, then by share of budget used.
    .sort((a, b) => Number(b.over) - Number(a.over) || b.used / Math.max(b.budget, 1) - a.used / Math.max(a.budget, 1));

  const totalBudget = rows.reduce((s, r) => s + r.budget, 0);
  const totalUsed = rows.reduce((s, r) => s + r.used, 0);
  const overCount = rows.filter((r) => r.over).length;

  return (
    <Screen>
      <ScreenHeader title="Budgets" subtitle={formatMonth(month)} />

      <Card style={styles.summary} accessible accessibilityLabel={`Spent ${formatMoney(totalUsed, currency)} of ${formatMoney(totalBudget, currency)} budgeted. ${overCount} categories over budget.`}>
        <Caption>Spent of total budget</Caption>
        <Heading style={styles.num}>
          {formatMoney(totalUsed, currency)} <Body muted>of {formatMoney(totalBudget, currency)}</Body>
        </Heading>
        <ProgressBar value={totalUsed / Math.max(totalBudget, 1)} color={totalUsed > totalBudget ? colors.danger : colors.brand} />
        <Body color={overCount > 0 ? colors.danger : colors.success} style={styles.bold}>
          {overCount === 0 ? 'All categories within budget' : `${overCount} ${overCount === 1 ? 'category is' : 'categories are'} over budget`}
        </Body>
      </Card>

      {rows.map(({ category, budget, used, left, over }) => {
        const pct = budget > 0 ? Math.round((used / budget) * 100) : 0;
        const status = over ? `Over budget by ${formatMoney(-left, currency)}` : `${formatMoney(left, currency)} left`;
        return (
          <Pressable
            key={category.id}
            onPress={() => setEditing(category)}
            accessibilityRole="button"
            accessibilityLabel={`${category.name}: spent ${formatMoney(used, currency)} of ${formatMoney(budget, currency)}, ${pct} percent. ${status}.`}
            accessibilityHint="Edit this budget"
            style={({ pressed }) => [styles.card, over && styles.cardOver, pressed && styles.pressed]}
          >
            <View style={styles.rowTop}>
              <View style={styles.name}>
                <View style={[styles.dot, { backgroundColor: category.color }]} />
                <Label>{category.name}</Label>
              </View>
              {over ? (
                <View style={styles.badge}>
                  <Caption color="#ffffff" style={styles.bold}>
                    ! Over budget
                  </Caption>
                </View>
              ) : null}
            </View>
            <ProgressBar value={used / Math.max(budget, 1)} color={over ? colors.danger : category.color} />
            <View style={styles.rowBottom}>
              <Body style={styles.num}>
                {formatMoney(used, currency)} <Caption>of {formatMoney(budget, currency)} · {pct}%</Caption>
              </Body>
              <Body style={[styles.num, styles.bold]} color={over ? colors.danger : colors.success}>
                {over ? `${formatMoney(-left, currency)} over` : `${formatMoney(left, currency)} left`}
              </Body>
            </View>
          </Pressable>
        );
      })}

      <Caption style={styles.footnote}>Tap a category to change its monthly budget.</Caption>

      <BudgetEditor
        key={editing?.id ?? 'none'}
        category={editing}
        initialCents={editing ? budgets[editing.id] ?? 0 : 0}
        onClose={() => setEditing(null)}
        onSave={(cents) => {
          if (editing) setBudget(editing.id, cents);
          setEditing(null);
        }}
      />
    </Screen>
  );
};

type EditorProps = { category: Category | null; initialCents: number; onClose: () => void; onSave: (cents: number) => void };

const BudgetEditor = ({ category, initialCents, onClose, onSave }: EditorProps) => {
  const [value, setValue] = useState(initialCents ? centsToInput(initialCents) : '');
  const [submitted, setSubmitted] = useState(false);
  const cents = parseAmountToCents(value);
  const save = () => {
    setSubmitted(true);
    if (cents !== null) onSave(cents);
  };
  return (
    <Sheet
      visible={category !== null}
      title={category ? `${category.name} budget` : 'Budget'}
      onClose={onClose}
      footer={<Button label="Save budget" onPress={save} />}
    >
      <TextField
        label="Monthly budget"
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        inputMode="decimal"
        autoFocus
        onSubmitEditing={save}
        error={submitted && cents === null ? 'Enter an amount greater than zero' : null}
      />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  summary: { gap: space.sm },
  num: { fontVariant: ['tabular-nums'] },
  bold: { fontFamily: fonts.semibold },
  card: {
    minHeight: MIN_TOUCH,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.sm,
  },
  cardOver: { borderColor: colors.danger, borderWidth: 2, backgroundColor: '#fff8f8' },
  pressed: { opacity: 0.85 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  badge: { backgroundColor: colors.danger, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 2 },
  rowBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: space.xs },
  footnote: { textAlign: 'center' },
});
