import { useState } from 'react';
import { Button, ChipGroup, Dialog, Segmented, Sheet, TextField } from 'appgenome';
import { categoriesOf } from '../domain/categories';
import { dayKey, isDayKey } from '../domain/dates';
import { parseAmount } from '../domain/money';
import type { EntryType, Transaction } from '../domain/types';
import { useLedger, useUi } from '../state/store';

const TYPES: ReadonlyArray<{ value: EntryType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

type Draft = { type: EntryType; amount: string; categoryId: string; accountId: string; date: string; note: string };

const draftFrom = (existing: Transaction | undefined, today: string, firstAccount: string): Draft =>
  existing
    ? {
        type: existing.type,
        amount: existing.amount.toFixed(2),
        categoryId: existing.categoryId,
        accountId: existing.accountId,
        date: existing.date,
        note: existing.note,
      }
    : { type: 'expense', amount: '', categoryId: categoriesOf('expense')[0]?.id ?? '', accountId: firstAccount, date: today, note: '' };

let counter = 0;
const newId = (): string => {
  counter += 1;
  return `tx-${Date.now().toString(36)}-${counter}`;
};

/** Add or edit one transaction. Mounted only while open, so each opening starts from its own draft. */
export const TransactionSheet = ({ id }: { id: string | null }) => {
  const { transactions, accounts, currency, now, saveTransaction, deleteTransaction } = useLedger();
  const { closeSheet, notify } = useUi();
  const existing = transactions.find((t) => t.id === id);
  const [draft, setDraft] = useState<Draft>(() => draftFrom(existing, dayKey(now), accounts[0]?.id ?? ''));
  const [confirming, setConfirming] = useState(false);

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const amount = parseAmount(draft.amount);
  const dateOk = isDayKey(draft.date);
  const valid = amount !== null && dateOk && draft.categoryId !== '' && draft.accountId !== '';
  const categoryOptions = categoriesOf(draft.type).map((c) => ({ value: c.id, label: c.name }));
  const accountOptions = accounts.map((a) => ({ value: a.id, label: a.name }));

  const chooseType = (type: EntryType) => {
    const keep = categoriesOf(type).some((c) => c.id === draft.categoryId);
    update({ type, categoryId: keep ? draft.categoryId : categoriesOf(type)[0]?.id ?? '' });
  };

  const save = () => {
    if (amount === null) return;
    saveTransaction({
      id: existing?.id ?? newId(),
      type: draft.type,
      amount,
      categoryId: draft.categoryId,
      accountId: draft.accountId,
      date: draft.date,
      note: draft.note.trim(),
    });
    notify(existing ? 'Transaction updated' : 'Transaction added');
    closeSheet();
  };

  const remove = () => {
    if (!existing) return;
    deleteTransaction(existing.id);
    setConfirming(false);
    notify('Transaction deleted');
    closeSheet();
  };

  return (
    <>
      <Sheet visible title={existing ? 'Edit transaction' : 'New transaction'} onClose={closeSheet}>
        <Segmented label="Type" value={draft.type} options={TYPES} onChange={chooseType} />
        <TextField
          label="Amount"
          value={draft.amount}
          onChangeText={(amountText) => update({ amount: amountText })}
          keyboardType="decimal-pad"
          placeholder="0.00"
          unit={currency}
          error={draft.amount.trim() !== '' && amount === null ? 'Enter an amount above 0, with up to two decimals' : undefined}
        />
        <ChipGroup label="Category" single value={[draft.categoryId]} options={categoryOptions} onChange={(v) => update({ categoryId: v[0] ?? draft.categoryId })} />
        <ChipGroup label="Account" single value={[draft.accountId]} options={accountOptions} onChange={(v) => update({ accountId: v[0] ?? draft.accountId })} />
        <TextField
          label="Date"
          value={draft.date}
          onChangeText={(date) => update({ date })}
          placeholder="YYYY-MM-DD"
          error={!dateOk ? 'Use the form 2026-12-14' : undefined}
        />
        <TextField label="Note" value={draft.note} onChangeText={(note) => update({ note })} placeholder="Optional" />
        <Button label={existing ? 'Save changes' : 'Add transaction'} disabled={!valid} onPress={save} />
        {existing ? <Button label="Delete transaction" kind="secondary" tone="danger" onPress={() => setConfirming(true)} /> : null}
        <Button label="Cancel" kind="ghost" onPress={closeSheet} />
      </Sheet>
      <Dialog
        visible={confirming}
        title="Delete this transaction?"
        body="It will be removed from its account and from this month's budgets. This cannot be undone."
        confirm="Delete"
        destructive
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
};
