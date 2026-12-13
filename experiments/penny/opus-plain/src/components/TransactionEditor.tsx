import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { Transaction, TxKind } from '../types';
import { useStore } from '../state/store';
import { colors, maxContentWidth, radius, space } from '../theme';
import { addDays, centsToInput, longDate, parseAmount, parseISODate, todayISO } from '../format';
import { Button, Chip, Field, IconButton, Segmented, Txt } from './ui';
import { useInsets } from './layout';

type Draft = Partial<Pick<Transaction, 'accountId' | 'categoryId' | 'kind'>>;

interface EditorApi {
  openNew: (defaults?: Draft) => void;
  openEdit: (tx: Transaction) => void;
}

const EditorContext = createContext<EditorApi | null>(null);

export function useTransactionEditor(): EditorApi {
  const api = useContext(EditorContext);
  if (!api) throw new Error('useTransactionEditor must be used inside <TransactionEditorProvider>');
  return api;
}

type EditorState = { mode: 'new'; defaults: Draft } | { mode: 'edit'; tx: Transaction } | null;

export function TransactionEditorProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<EditorState>(null);
  const openNew = useCallback((defaults: Draft = {}) => setState({ mode: 'new', defaults }), []);
  const openEdit = useCallback((tx: Transaction) => setState({ mode: 'edit', tx }), []);
  const api = useMemo(() => ({ openNew, openEdit }), [openNew, openEdit]);
  const close = useCallback(() => setState(null), []);

  return (
    <EditorContext.Provider value={api}>
      {children}
      <Modal visible={state !== null} animationType="slide" transparent onRequestClose={close}>
        {state ? (
          <EditorSheet
            key={state.mode === 'edit' ? state.tx.id : 'new'}
            initial={state.mode === 'edit' ? state.tx : null}
            defaults={state.mode === 'new' ? state.defaults : {}}
            onClose={close}
          />
        ) : null}
      </Modal>
    </EditorContext.Provider>
  );
}

function EditorSheet({
  initial,
  defaults,
  onClose,
}: {
  initial: Transaction | null;
  defaults: Draft;
  onClose: () => void;
}) {
  const store = useStore();
  const insets = useInsets();
  const startKind: TxKind = initial?.kind ?? defaults.kind ?? 'expense';

  const [kind, setKind] = useState<TxKind>(startKind);
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amount) : '');
  const [categoryId, setCategoryId] = useState<string>(
    initial?.categoryId ??
      defaults.categoryId ??
      store.categories.find((c) => c.kind === startKind)?.id ??
      '',
  );
  const [accountId, setAccountId] = useState(initial?.accountId ?? defaults.accountId ?? store.accounts[0].id);
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [note, setNote] = useState(initial?.note ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categories = store.categories.filter((c) => c.kind === kind);
  const amountCents = parseAmount(amount);
  const dateValid = parseISODate(date) !== null;
  const categoryValid = categories.some((c) => c.id === categoryId);

  const changeKind = (next: TxKind) => {
    setKind(next);
    if (!store.categories.some((c) => c.kind === next && c.id === categoryId)) {
      setCategoryId(store.categories.find((c) => c.kind === next)?.id ?? '');
    }
  };

  const save = () => {
    setSubmitted(true);
    if (amountCents === null || !dateValid || !categoryValid) return;
    const data = { amount: amountCents, kind, categoryId, accountId, date, note: note.trim() };
    if (initial) store.updateTransaction({ ...data, id: initial.id });
    else store.addTransaction(data);
    onClose();
  };

  const remove = () => {
    if (!initial) return;
    store.deleteTransaction(initial.id);
    onClose();
  };

  const title = initial ? 'Edit transaction' : 'New transaction';

  return (
    <View style={styles.backdrop}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close without saving"
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
        pointerEvents="box-none"
      >
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]} accessibilityViewIsModal>
          <View style={styles.sheetHeader}>
            <Txt variant="heading" accessibilityRole="header" style={styles.flex}>
              {title}
            </Txt>
            <IconButton icon="close" label="Close without saving" onPress={onClose} />
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Segmented
              label="Type"
              value={kind}
              onChange={changeKind}
              options={[
                { value: 'expense', label: 'Expense' },
                { value: 'income', label: 'Income' },
              ]}
            />

            <Field
              label={`Amount (${store.currency})`}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              inputMode="decimal"
              error={submitted && amountCents === null ? 'Enter an amount greater than zero, like 12.50' : null}
              inputStyle={styles.amountInput}
            />

            <ChoiceGroup label="Category">
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  dotColor={c.color}
                  selected={c.id === categoryId}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </ChoiceGroup>
            {submitted && !categoryValid ? (
              <Txt variant="caption" color={colors.dangerText}>
                Choose a category.
              </Txt>
            ) : null}

            <ChoiceGroup label="Account">
              {store.accounts.map((a) => (
                <Chip key={a.id} label={a.name} selected={a.id === accountId} onPress={() => setAccountId(a.id)} />
              ))}
            </ChoiceGroup>

            <View style={styles.dateRow}>
              <IconButton icon="back" label="Previous day" onPress={() => dateValid && setDate(addDays(date, -1))} />
              <Field
                label="Date (YYYY-MM-DD)"
                value={date}
                onChangeText={setDate}
                autoCorrect={false}
                autoCapitalize="none"
                maxLength={10}
                containerStyle={styles.flex}
                accessibilityHint={dateValid ? longDate(date) : 'Not a valid date. Use the format 2025-12-31'}
              />
              <IconButton icon="chevron" label="Next day" onPress={() => dateValid && setDate(addDays(date, 1))} />
            </View>
            {dateValid ? (
              <Txt variant="caption" color={colors.textMuted}>
                {longDate(date)}
              </Txt>
            ) : (
              <Txt variant="caption" color={colors.dangerText} accessibilityLiveRegion="polite">
                Not a valid date. Use the format 2025-12-31.
              </Txt>
            )}

            <Field label="Note" value={note} onChangeText={setNote} placeholder="What was it for?" maxLength={80} />

            <View style={styles.actions}>
              <Button label="Cancel" tone="secondary" onPress={onClose} style={styles.flex} />
              <Button
                label={initial ? 'Save changes' : 'Add transaction'}
                icon="check"
                onPress={save}
                style={styles.flex}
              />
            </View>

            {initial ? (
              confirmDelete ? (
                <View style={styles.confirm} accessibilityLiveRegion="polite">
                  <Txt variant="bodyStrong" color={colors.dangerText}>
                    Delete this transaction? This cannot be undone.
                  </Txt>
                  <View style={styles.actions}>
                    <Button label="Keep it" tone="secondary" onPress={() => setConfirmDelete(false)} style={styles.flex} />
                    <Button label="Delete" tone="danger" icon="trash" onPress={remove} style={styles.flex} />
                  </View>
                </View>
              ) : (
                <Button
                  label="Delete transaction"
                  tone="ghost"
                  icon="trash"
                  onPress={() => setConfirmDelete(true)}
                />
              )
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function ChoiceGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Txt variant="label" color={colors.textMuted}>
        {label}
      </Txt>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheetWrap: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', maxHeight: '92%' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.sm,
    flexShrink: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.xs,
  },
  form: { paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.lg },
  amountInput: { fontSize: 24, minHeight: 56 },
  group: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  dateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs },
  actions: { flexDirection: 'row', gap: space.md },
  confirm: {
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
});
