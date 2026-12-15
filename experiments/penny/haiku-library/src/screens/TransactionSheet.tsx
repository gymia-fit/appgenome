import { useState } from 'react';
import { Button, Dialog, Field, ScrollArea, Segmented, Sheet, TextField } from 'appgenome';
import { ACCOUNTS, categoriesFor, defaultCategoryFor } from '../domain/catalog';
import { parseIso, todayIso } from '../domain/dates';
import { parseAmount } from '../domain/ledger';
import type { AccountId, CategoryId, Transaction, TxType } from '../domain/types';
import { useStore } from '../store/StoreProvider';

const NOTE_LIMIT = 80;

/** Add or edit one transaction. The parent gives a new `key` each time it opens, so the form starts from that transaction. */
export const TransactionSheet = ({ visible, editing, onClose }: { visible: boolean; editing: Transaction | null; onClose: () => void }) => {
  const store = useStore();
  const [type, setType] = useState<TxType>(editing?.type ?? 'expense');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [category, setCategory] = useState<CategoryId>(editing?.category ?? defaultCategoryFor('expense'));
  const [account, setAccount] = useState<AccountId>(editing?.account ?? 'checking');
  const [date, setDate] = useState(editing?.date ?? todayIso());
  const [note, setNote] = useState(editing?.note ?? '');
  const [tried, setTried] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const parsedAmount = parseAmount(amount);
  const amountError = parsedAmount === null ? 'Enter an amount above zero, such as 12.50' : undefined;
  const dateError = parseIso(date) === null ? 'Use the form 2026-12-31 with a real date' : undefined;
  const noteError = note.length > NOTE_LIMIT ? `Keep the note under ${NOTE_LIMIT} characters` : undefined;

  const changeType = (next: TxType) => {
    setType(next);
    if (!categoriesFor(next).some((c) => c.id === category)) setCategory(defaultCategoryFor(next));
  };

  const save = () => {
    setTried(true);
    if (parsedAmount === null || dateError || noteError) return;
    store.saveTransaction({ id: editing?.id ?? store.newId(), type, amount: parsedAmount, category, account, date, note: note.trim() });
    onClose();
  };

  const remove = () => {
    if (editing) store.deleteTransaction(editing.id);
    setConfirming(false);
    onClose();
  };

  return (
    <>
      <Sheet visible={visible} title={editing ? 'Edit transaction' : 'New transaction'} onClose={onClose}>
        <ScrollArea>
          <Segmented label="Type" value={type} onChange={changeType} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
          <TextField
            label="Amount"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            unit={store.currency}
            placeholder="0.00"
            error={tried ? amountError : undefined}
          />
          <Field ask="pick" label="Category" value={category} onChange={setCategory} options={categoriesFor(type).map((c) => ({ value: c.id, label: c.label }))} />
          <Field ask="pick" label="Account" value={account} onChange={setAccount} options={ACCOUNTS.map((a) => ({ value: a.id, label: a.name }))} />
          <TextField label="Date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" error={tried ? dateError : undefined} />
          <TextField label="Note" value={note} onChangeText={setNote} placeholder="Optional" error={tried ? noteError : undefined} />
          <Button label={editing ? 'Save changes' : 'Add transaction'} onPress={save} />
          {editing ? <Button label="Delete transaction" emphasis="low" tone="danger" onPress={() => setConfirming(true)} /> : null}
          <Button label="Cancel" kind="ghost" onPress={onClose} />
        </ScrollArea>
      </Sheet>
      <Dialog
        visible={confirming}
        title="Delete this transaction?"
        body="It will be removed from your balance and your budgets."
        confirm="Delete"
        destructive
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
};
