import { useState } from 'react';
import { Button, Sheet, Txt, TextField } from 'appgenome';
import { categoryById } from '../domain/categories';
import { parseAmount } from '../domain/money';
import { useLedger, useUi } from '../state/store';

/** Sets the monthly limit for one expense category. */
export const BudgetSheet = ({ categoryId }: { categoryId: string }) => {
  const { budgets, currency, setBudget } = useLedger();
  const { closeSheet, notify } = useUi();
  const name = categoryById(categoryId)?.name ?? 'category';
  const [text, setText] = useState(() => (budgets[categoryId] !== undefined ? budgets[categoryId].toFixed(2) : ''));
  const limit = parseAmount(text);

  const save = () => {
    if (limit === null) return;
    setBudget(categoryId, limit);
    notify(`${name} budget saved`);
    closeSheet();
  };

  return (
    <Sheet visible title={`Budget for ${name}`} onClose={closeSheet}>
      <Txt variant="caption">Spending above this limit in the month shows as over budget.</Txt>
      <TextField
        label="Monthly limit"
        value={text}
        onChangeText={setText}
        keyboardType="decimal-pad"
        placeholder="0.00"
        unit={currency}
        error={text.trim() !== '' && limit === null ? 'Enter an amount above 0, with up to two decimals' : undefined}
      />
      <Button label="Save limit" disabled={limit === null} onPress={save} />
      <Button label="Cancel" kind="ghost" onPress={closeSheet} />
    </Sheet>
  );
};
