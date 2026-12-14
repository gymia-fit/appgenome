import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useStore } from '../state/store';
import { colors, space } from '../theme';
import type { Transaction, TransactionType } from '../types';
import { addDays, parseIsoDate, todayIso } from '../utils/dates';
import { centsToInput, CURRENCIES, parseAmountToCents } from '../utils/money';
import { Button } from './Button';
import { Chip } from './Chip';
import { ChoiceGroup } from './ChoiceGroup';
import { Sheet } from './Sheet';
import { TextField } from './TextField';
import { Body, Label } from './Typography';

/** `null` = closed, `'new'` = add, a transaction = edit it. */
export type FormTarget = Transaction | 'new' | null;

type Props = { target: FormTarget; onClose: () => void; defaultAccountId?: string };

export const TransactionFormSheet = ({ target, onClose, defaultAccountId }: Props) => {
  const key = target === null ? 'closed' : target === 'new' ? 'new' : target.id;
  return (
    <TransactionForm
      key={key}
      visible={target !== null}
      editing={target && target !== 'new' ? target : null}
      onClose={onClose}
      defaultAccountId={defaultAccountId}
    />
  );
};

type FormProps = { visible: boolean; editing: Transaction | null; onClose: () => void; defaultAccountId?: string };

const TransactionForm = ({ visible, editing, onClose, defaultAccountId }: FormProps) => {
  const store = useStore();
  const { categories, accounts, currency } = store;

  const [type, setType] = useState<TransactionType>(editing?.type ?? 'expense');
  const [amount, setAmount] = useState(editing ? centsToInput(editing.amount) : '');
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? 'groceries');
  const [accountId, setAccountId] = useState(editing?.accountId ?? defaultAccountId ?? accounts[0].id);
  const [date, setDate] = useState(editing?.date ?? todayIso());
  const [note, setNote] = useState(editing?.note ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const typeCategories = categories.filter((c) => c.type === type);
  const cents = parseAmountToCents(amount);
  const amountError = submitted && cents === null ? 'Enter an amount greater than zero, like 12.50' : null;
  const dateError = submitted && !parseIsoDate(date) ? 'Enter a date as YYYY-MM-DD, like 2026-12-01' : null;
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '';

  const changeType = (next: TransactionType) => {
    setType(next);
    if (categories.find((c) => c.id === categoryId)?.type !== next) {
      setCategoryId(categories.find((c) => c.type === next)?.id ?? '');
    }
  };

  const save = () => {
    setSubmitted(true);
    if (cents === null || !parseIsoDate(date)) return;
    const draft = { amount: cents, type, categoryId, accountId, date, note: note.trim() };
    if (editing) store.updateTransaction(editing.id, draft);
    else store.addTransaction(draft);
    onClose();
  };

  const remove = () => {
    if (!editing) return;
    store.deleteTransaction(editing.id);
    onClose();
  };

  const today = todayIso();
  const yesterday = addDays(today, -1);

  const footer = confirmingDelete ? (
    <View style={styles.footerCol}>
      <Body accessibilityLiveRegion="polite">Delete this transaction? This cannot be undone.</Body>
      <View style={styles.footerRow}>
        <Button label="Keep it" variant="secondary" onPress={() => setConfirmingDelete(false)} style={styles.flex} />
        <Button label="Delete" variant="danger" onPress={remove} style={styles.flex} accessibilityLabel="Confirm delete" />
      </View>
    </View>
  ) : (
    <View style={styles.footerRow}>
      {editing ? (
        <Button label="Delete" variant="secondary" onPress={() => setConfirmingDelete(true)} style={styles.flex} accessibilityLabel="Delete transaction" />
      ) : null}
      <Button label={editing ? 'Save changes' : 'Add transaction'} onPress={save} style={styles.flexWide} />
    </View>
  );

  return (
    <Sheet visible={visible} title={editing ? 'Edit transaction' : 'New transaction'} onClose={onClose} footer={footer}>
      <ChoiceGroup
        label="Type"
        value={type}
        onChange={(v) => changeType(v as TransactionType)}
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
      />
      <TextField
        label={`Amount (${symbol})`}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        inputMode="decimal"
        placeholder="0.00"
        error={amountError}
        autoFocus={!editing}
      />
      <ChoiceGroup
        label="Category"
        value={categoryId}
        onChange={setCategoryId}
        options={typeCategories.map((c) => ({ value: c.id, label: c.name, swatch: c.color }))}
      />
      <ChoiceGroup
        label="Account"
        value={accountId}
        onChange={setAccountId}
        options={accounts.map((a) => ({ value: a.id, label: a.name }))}
      />
      <View style={styles.dateBlock}>
        <TextField
          label="Date"
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          hint="Format: YYYY-MM-DD"
          autoCapitalize="none"
          autoCorrect={false}
          error={dateError}
        />
        <View style={styles.quickDates}>
          <Label muted style={styles.quickLabel}>
            Quick pick
          </Label>
          <Chip label="Today" role="button" selected={date === today} onPress={() => setDate(today)} accessibilityLabel="Set date to today" />
          <Chip
            label="Yesterday"
            role="button"
            selected={date === yesterday}
            onPress={() => setDate(yesterday)}
            accessibilityLabel="Set date to yesterday"
          />
        </View>
      </View>
      <TextField label="Note (optional)" value={note} onChangeText={setNote} placeholder="What was it for?" maxLength={80} />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  footerRow: { flexDirection: 'row', gap: space.md },
  footerCol: { gap: space.md },
  flex: { flex: 1 },
  flexWide: { flex: 2 },
  dateBlock: { gap: space.sm },
  quickDates: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  quickLabel: { color: colors.textMuted },
});
