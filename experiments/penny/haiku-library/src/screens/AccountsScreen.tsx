import { useState } from 'react';
import { BackButton, Card, IconTile, ListGroup, ListRow, ScreenTitle, Txt, useTheme } from 'appgenome';
import { Screen } from '../components/Screen';
import { TransactionGroups } from '../components/TransactionRows';
import { accountBalance, totalBalance } from '../domain/ledger';
import { money } from '../domain/money';
import type { Account, AccountKind } from '../domain/types';
import { useLedger, useUi } from '../state/store';

const KIND_LABEL: Record<AccountKind, string> = { checking: 'Checking', savings: 'Savings', credit: 'Credit card' };

const AccountDetail = ({ account, onBack }: { account: Account; onBack: () => void }) => {
  const { transactions, currency } = useLedger();
  const { openTransaction } = useUi();
  const balance = accountBalance(account, transactions);
  const owed = account.kind === 'credit';
  const mine = transactions.filter((t) => t.accountId === account.id);
  return (
    <Screen>
      <BackButton label="All accounts" onPress={onBack} />
      <ScreenTitle title={account.name} overline={KIND_LABEL[account.kind]} />
      <Card tone="accent">
        <Txt variant="caption">{owed ? 'Owed on this card' : 'Balance'}</Txt>
        <Txt variant="display">{money(Math.abs(balance), currency)}</Txt>
      </Card>
      <TransactionGroups transactions={mine} onOpen={openTransaction} empty={{ title: 'No transactions yet', body: 'Add one from the Transactions section.' }} />
    </Screen>
  );
};

export const AccountsScreen = () => {
  const { accounts, transactions, currency } = useLedger();
  const theme = useTheme();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = accounts.find((a) => a.id === openId);
  if (open) return <AccountDetail account={open} onBack={() => setOpenId(null)} />;

  const net = totalBalance(accounts, transactions);
  return (
    <Screen>
      <ScreenTitle title="Accounts" />
      <Txt variant="caption">{`Net across all accounts: ${money(net, currency)}`}</Txt>
      <ListGroup>
        {accounts.map((a, i) => {
          const balance = accountBalance(a, transactions);
          const owed = a.kind === 'credit';
          return (
            <ListRow
              key={a.id}
              leading={<IconTile icon={a.icon} />}
              title={a.name}
              subtitle={owed ? 'Credit card · owed' : KIND_LABEL[a.kind]}
              trailing={<Txt variant="headline" color={owed && balance < 0 ? theme.colors.danger : undefined}>{money(Math.abs(balance), currency)}</Txt>}
              accessibilityLabel={`${a.name}, ${owed ? 'owed' : 'balance'} ${money(Math.abs(balance), currency)}. Tap to see its transactions.`}
              onPress={() => setOpenId(a.id)}
              last={i === accounts.length - 1}
            />
          );
        })}
      </ListGroup>
    </Screen>
  );
};
