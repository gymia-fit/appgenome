import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { DayGroups } from '../components/DayGroups';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { Body, Caption, Display, Label } from '../components/Typography';
import { useStore } from '../state/store';
import { colors, fonts, MIN_TOUCH, radius, space } from '../theme';
import type { Account, AccountKind, Transaction } from '../types';
import { formatMoney } from '../utils/money';

const KIND_LABEL: Record<AccountKind, string> = { checking: 'Checking', savings: 'Savings', credit: 'Credit card' };

type Props = { onEdit: (t: Transaction) => void; onAdd: (accountId: string) => void };

export const AccountsScreen = ({ onEdit, onAdd }: Props) => {
  const { accounts, balanceOf, currency } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = accounts.find((a) => a.id === selectedId);

  if (selected) {
    return <AccountDetail account={selected} onBack={() => setSelectedId(null)} onEdit={onEdit} onAdd={() => onAdd(selected.id)} />;
  }

  const net = accounts.reduce((s, a) => s + balanceOf(a.id), 0);

  return (
    <Screen>
      <ScreenHeader title="Accounts" />
      <Card accessible accessibilityLabel={`Net worth across accounts: ${formatMoney(net, currency)}`}>
        <Caption>Net across accounts</Caption>
        <Display style={styles.num}>{formatMoney(net, currency)}</Display>
      </Card>
      {accounts.map((a) => {
        const balance = balanceOf(a.id);
        const isCredit = a.kind === 'credit';
        const balanceText = isCredit && balance < 0 ? `${formatMoney(-balance, currency)} owed` : formatMoney(balance, currency);
        return (
          <Pressable
            key={a.id}
            onPress={() => setSelectedId(a.id)}
            accessibilityRole="button"
            accessibilityLabel={`${a.name}, ${KIND_LABEL[a.kind]}, balance ${balanceText}`}
            accessibilityHint="Shows this account's transactions"
            style={({ pressed }) => [styles.account, pressed && styles.pressed]}
          >
            <View style={[styles.kindBadge, isCredit && styles.kindCredit]}>
              <Icon name="accounts" size={22} color={isCredit ? colors.danger : colors.brandText} />
            </View>
            <View style={styles.flex}>
              <Label numberOfLines={1}>{a.name}</Label>
              <Caption>{KIND_LABEL[a.kind]}</Caption>
            </View>
            <Body style={styles.balance} color={balance < 0 ? colors.danger : colors.text}>
              {balanceText}
            </Body>
            <Icon name="chevron" size={20} color={colors.textMuted} />
          </Pressable>
        );
      })}
    </Screen>
  );
};

type DetailProps = { account: Account; onBack: () => void; onEdit: (t: Transaction) => void; onAdd: () => void };

const AccountDetail = ({ account, onBack, onEdit, onAdd }: DetailProps) => {
  const { transactions, balanceOf, currency } = useStore();
  const list = transactions.filter((t) => t.accountId === account.id);
  const balance = balanceOf(account.id);
  return (
    <Screen>
      <ScreenHeader
        title={account.name}
        subtitle={KIND_LABEL[account.kind]}
        left={<IconButton icon="back" label="Back to accounts" onPress={onBack} />}
      />
      <Card style={styles.detailCard} accessible accessibilityLabel={`Balance ${formatMoney(balance, currency)}`}>
        <Caption>{account.kind === 'credit' ? 'Current balance (negative = owed)' : 'Current balance'}</Caption>
        <Display style={styles.num} color={balance < 0 ? colors.danger : colors.text}>
          {formatMoney(balance, currency)}
        </Display>
        <Caption>Opening balance {formatMoney(account.openingBalance, currency)}</Caption>
      </Card>
      <Button label="Add transaction to this account" icon="plus" onPress={onAdd} />
      {list.length === 0 ? <Body muted>No transactions on this account yet.</Body> : <DayGroups transactions={list} onPressItem={onEdit} />}
    </Screen>
  );
};

const styles = StyleSheet.create({
  num: { fontVariant: ['tabular-nums'] },
  account: {
    minHeight: MIN_TOUCH + 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  kindBadge: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  kindCredit: { backgroundColor: colors.dangerSoft },
  flex: { flex: 1, minWidth: 0 },
  balance: { fontFamily: fonts.semibold, fontVariant: ['tabular-nums'] },
  detailCard: { gap: space.xs },
});
