import { useState } from 'react';
import { Card, Page, ProgressLine, Row, ScreenTitle, Txt, useTheme } from 'appgenome';
import { EXPENSE_CATEGORIES } from '../domain/catalog';
import { monthOf, monthTitle, todayIso } from '../domain/dates';
import { cents, inMonth, spentByCategory } from '../domain/ledger';
import type { CategoryId } from '../domain/types';
import { useMoney, useStore } from '../store/StoreProvider';
import { BudgetSheet } from './BudgetSheet';

export const BudgetsScreen = () => {
  const theme = useTheme();
  const { transactions, budgets } = useStore();
  const money = useMoney();
  const [editing, setEditing] = useState<{ key: number; id: CategoryId } | null>(null);
  const today = todayIso();
  const spent = spentByCategory(inMonth(transactions, monthOf(today)));

  const budgeted = EXPENSE_CATEGORIES.filter((c) => budgets[c.id] !== undefined);
  const budgetedTotal = cents(budgeted.reduce((sum, c) => sum + (budgets[c.id] ?? 0), 0));
  const budgetedSpent = cents(budgeted.reduce((sum, c) => sum + (spent[c.id] ?? 0), 0));
  const overCount = budgeted.filter((c) => (spent[c.id] ?? 0) > (budgets[c.id] ?? 0)).length;

  return (
    <Page>
      <ScreenTitle title="Budgets" overline={monthTitle(today)} />

      <Card>
        <Txt variant="label">Budgeted this month</Txt>
        <Txt variant="headline">{`${money(budgetedSpent)} of ${money(budgetedTotal)} spent`}</Txt>
        <Txt muted>{overCount === 0 ? 'Every budgeted category is within its limit' : `${overCount} ${overCount === 1 ? 'category is' : 'categories are'} over budget`}</Txt>
      </Card>

      {EXPENSE_CATEGORIES.map((c) => {
        const budget = budgets[c.id];
        const amountSpent = spent[c.id] ?? 0;
        const over = budget !== undefined && amountSpent > budget;
        const difference = budget === undefined ? 0 : cents(Math.abs(budget - amountSpent));
        const status =
          budget === undefined
            ? 'No budget set. Tap to add one.'
            : over
              ? `Over budget by ${money(difference)}`
              : `${money(difference)} left`;
        return (
          <Card
            key={c.id}
            accessibilityLabel={`${c.label}: ${money(amountSpent)} spent${budget !== undefined ? ` of ${money(budget)}` : ''}. ${status}. Tap to change the budget.`}
            onPress={() => setEditing({ key: Date.now(), id: c.id })}
          >
            <Row gap="inline">
              <Txt variant="headline" style={{ flex: 1 }}>{c.label}</Txt>
              <Txt variant="headline">{budget !== undefined ? `${money(amountSpent)} / ${money(budget)}` : money(amountSpent)}</Txt>
            </Row>
            {budget !== undefined ? <ProgressLine value={Math.min(1, amountSpent / budget)} color={over ? theme.colors.danger : undefined} /> : null}
            <Txt variant="caption" color={over ? theme.colors.danger : undefined} muted={budget === undefined}>
              {status}
            </Txt>
          </Card>
        );
      })}

      {editing ? <BudgetSheet key={editing.key} categoryId={editing.id} onClose={() => setEditing(null)} /> : null}
    </Page>
  );
};
