import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Account, AccountType } from '../types';
import { sortByDateDesc, useStore } from '../state/store';
import { colors, radius, space, touchTarget } from '../theme';
import { dayHeading, spokenMoney } from '../format';
import { Screen, ScreenHeader } from '../components/layout';
import { Button, Card, IconButton, Txt } from '../components/ui';
import { Icon } from '../components/Icon';
import { TransactionRow } from '../components/TransactionRow';
import { useTransactionEditor } from '../components/TransactionEditor';

const TYPE_LABEL: Record<AccountType, string> = {
  checking: 'Checking',
  savings: 'Savings',
  credit: 'Credit card',
};

export function AccountsScreen() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const store = useStore();
  const selected = selectedId ? store.account(selectedId) : undefined;
  if (selected) return <AccountDetail account={selected} onBack={() => setSelectedId(null)} />;

  const total = store.accounts.reduce((s, a) => s + store.accountBalance(a.id), 0);

  return (
    <Screen
      header={
        <ScreenHeader
          title="Accounts"
          subtitle={`Net worth ${store.money(total)}`}
        />
      }
    >
      {store.accounts.map((a) => {
        const balance = store.accountBalance(a.id);
        const count = store.transactions.filter((t) => t.accountId === a.id).length;
        return (
          <Pressable
            key={a.id}
            onPress={() => setSelectedId(a.id)}
            accessibilityRole="button"
            accessibilityLabel={`${a.name}, ${TYPE_LABEL[a.type]}, ${
              a.type === 'credit' && balance < 0 ? 'owed ' : 'balance '
            }${spokenMoney(Math.abs(balance), store.currency)}, ${count} transactions`}
            accessibilityHint="Shows this account's transactions"
            style={({ pressed }) => [styles.accountCard, pressed && styles.pressed]}
          >
            <View style={[styles.typeIcon, a.type === 'credit' && styles.typeIconCredit]}>
              <Icon name="wallet" color={colors.onAccent} />
            </View>
            <View style={styles.flex}>
              <Txt variant="bodyStrong">{a.name}</Txt>
              <Txt variant="caption" color={colors.textMuted}>
                {TYPE_LABEL[a.type]} · {count} transactions
              </Txt>
            </View>
            <View style={styles.balance}>
              <Txt variant="bodyStrong" numeric color={balance < 0 ? colors.dangerText : colors.text}>
                {store.money(balance)}
              </Txt>
              {a.type === 'credit' && balance < 0 ? (
                <Txt variant="caption" color={colors.textMuted}>
                  owed
                </Txt>
              ) : null}
            </View>
            <Icon name="chevron" size={20} color={colors.textMuted} />
          </Pressable>
        );
      })}
    </Screen>
  );
}

function AccountDetail({ account, onBack }: { account: Account; onBack: () => void }) {
  const store = useStore();
  const editor = useTransactionEditor();
  const balance = store.accountBalance(account.id);
  const txs = sortByDateDesc(store.transactions.filter((t) => t.accountId === account.id));
  const moneyIn = txs.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const moneyOut = txs.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <Screen
      header={
        <ScreenHeader
          title={account.name}
          subtitle={TYPE_LABEL[account.type]}
          left={<IconButton icon="back" label="Back to accounts" onPress={onBack} />}
        />
      }
    >
      <Card>
        <View accessible accessibilityLabel={`Balance ${spokenMoney(balance, store.currency)}`}>
          <Txt variant="label" color={colors.textMuted}>
            {account.type === 'credit' ? 'Current balance (negative is owed)' : 'Current balance'}
          </Txt>
          <Txt variant="title" numeric color={balance < 0 ? colors.dangerText : colors.text}>
            {store.money(balance)}
          </Txt>
        </View>
        <View style={styles.inOut}>
          <View style={styles.flex} accessible accessibilityLabel={`Money in ${spokenMoney(moneyIn, store.currency)}`}>
            <Txt variant="caption" color={colors.textMuted}>
              Money in
            </Txt>
            <Txt variant="bodyStrong" numeric color={colors.successText}>
              {store.money(moneyIn, true)}
            </Txt>
          </View>
          <View style={styles.flex} accessible accessibilityLabel={`Money out ${spokenMoney(moneyOut, store.currency)}`}>
            <Txt variant="caption" color={colors.textMuted}>
              Money out
            </Txt>
            <Txt variant="bodyStrong" numeric>
              {store.money(-moneyOut)}
            </Txt>
          </View>
        </View>
      </Card>

      <Button
        label="Add transaction to this account"
        icon="plus"
        onPress={() => editor.openNew({ accountId: account.id })}
      />

      <Card>
        <Txt variant="heading" accessibilityRole="header" style={styles.listTitle}>
          Transactions
        </Txt>
        {txs.length === 0 ? (
          <Txt color={colors.textMuted}>No transactions in this account yet.</Txt>
        ) : (
          txs.map((tx, i) => {
            const showDay = i === 0 || txs[i - 1].date !== tx.date;
            return (
              <View key={tx.id}>
                {showDay ? (
                  <Txt variant="label" color={colors.textMuted} accessibilityRole="header" style={styles.day}>
                    {dayHeading(tx.date)}
                  </Txt>
                ) : null}
                <TransactionRow tx={tx} onPress={editor.openEdit} showAccount={false} />
              </View>
            );
          })
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touchTarget + 28,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  typeIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  typeIconCredit: { backgroundColor: colors.brandDark },
  balance: { alignItems: 'flex-end' },
  inOut: {
    flexDirection: 'row',
    gap: space.lg,
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  listTitle: { marginBottom: space.xs },
  day: { marginTop: space.md },
});
