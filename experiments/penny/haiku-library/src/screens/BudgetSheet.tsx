import { useState } from 'react';
import { Button, Sheet, TextField } from 'appgenome';
import { categoryOf } from '../domain/catalog';
import { parseAmount } from '../domain/ledger';
import type { CategoryId } from '../domain/types';
import { useStore } from '../store/StoreProvider';

/** Sets or removes the monthly budget of one category. The parent gives a new `key` for each category opened. */
export const BudgetSheet = ({ categoryId, onClose }: { categoryId: CategoryId; onClose: () => void }) => {
  const { budgets, currency, setBudget } = useStore();
  const category = categoryOf(categoryId);
  const current = budgets[categoryId];
  const [amount, setAmount] = useState(current !== undefined ? String(current) : '');
  const [tried, setTried] = useState(false);
  const parsed = parseAmount(amount);
  const error = parsed === null ? 'Enter a monthly amount above zero, such as 200' : undefined;

  const save = () => {
    setTried(true);
    if (parsed === null) return;
    setBudget(categoryId, parsed);
    onClose();
  };

  return (
    <Sheet visible title={`Budget for ${category.label}`} onClose={onClose}>
      <TextField
        label={`Monthly budget for ${category.label}`}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        unit={currency}
        placeholder="0.00"
        error={tried ? error : undefined}
      />
      <Button label="Save budget" onPress={save} />
      {current !== undefined ? (
        <Button
          label="Remove budget"
          kind="secondary"
          onPress={() => {
            setBudget(categoryId, null);
            onClose();
          }}
        />
      ) : null}
      <Button label="Cancel" kind="ghost" onPress={onClose} />
    </Sheet>
  );
};
