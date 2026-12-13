import { useState } from 'react';
import { BackButton, Card, EmptyState, IconTile, ListGroup, ListRow, Page, Price, ScreenTitle, Txt, useTheme } from 'appgenome';
import { ACCOUNTS } from '../domain/catalog';
import { newestFirst, balanceOf } from '../domain/ledger';
import type { Account, AccountId, Transaction } from '../domain/types';
import { useMoney, useStore } from '../store/StoreProvider';
import { TransactionRow } from './TransactionRow';

export const AccountsScreen = ({ onOpen }: { onOpen: (tx: Transaction) => void }) => {
  const theme = useTheme();
  const { transactions, currency } = useStore();
  const money = useMoney();
  const [selected, setSelected] = useState<AccountId | null>(null);
  const account = ACCOUNTS.find((a) => a.id === selected) ?? null;

  if (account) return <AccountDetail account={account} onBack={() => setSelected(null)} onOpen={onOpen} />;

  return (
    <Page>
      <ScreenTitle title="Accounts" overline="Balances today" />
      <ListGroup title="Your accounts">
        {ACCOUNTS.map((a, i) => {
          const balance = balanceOf(a, transactions);
          return (
            <ListRow
              key={a.id}
              leading={<IconTile icon={a.icon} />}
              title={a.name}
              subtitle={a.kindLabel}
              accessibilityLabel={`${a.name}, ${a.kindLabel}, balance ${money(balance)}`}
              trailing={<Price amount={balance} currency={currency} exact />}
              onPress={() => setSelected(a.id)}
              last={i === ACCOUNTS.length - 1}
            />
          );
        })}
      </ListGroup>
      <Card tone="soft">
        <Txt variant="caption" muted color={theme.colors.textMuted}>
          Tap an account to see its transactions. A credit card balance below zero is what you owe.
        </Txt>
      </Card>
    </Page>
  );
};

const AccountDetail = ({ account, onBack, onOpen }: { account: Account; onBack: () => void; onOpen: (tx: Transaction) => void }) => {
  const { transactions, currency } = useStore();
  const own = newestFirst(transactions.filter((t) => t.account === account.id));
  const balance = balanceOf(account, transactions);
  return (
    <Page>
      <BackButton label="Accounts" onPress={onBack} />
      <ScreenTitle title={account.name} overline={account.kindLabel} />
      <Card tone="accent">
        <Txt variant="label">Current balance</Txt>
        <Price amount={balance} currency={currency} exact size="lg" />
        <Txt muted>{account.kind === 'credit' && balance < 0 ? 'Owed on this card' : 'Available'}</Txt>
      </Card>
      {own.length === 0 ? (
        <EmptyState icon="list" title="No transactions here" body="Movements on this account appear here." />
      ) : (
        <ListGroup title="Transactions">
          {own.map((t, i) => (
            <TransactionRow key={t.id} tx={t} last={i === own.length - 1} onPress={onOpen} />
          ))}
        </ListGroup>
      )}
    </Page>
  );
};
