
import { EmptyState, IconTile, ListGroup, ListRow, Txt, useTheme } from 'appgenome';
import { dayLabel } from '../domain/dates';
import { categoryById } from '../domain/categories';
import { groupByDay } from '../domain/ledger';
import { signedMoney } from '../domain/money';
import type { Transaction } from '../domain/types';
import { useLedger } from '../state/store';

type OpenFn = (id: string) => void;

/** One transaction as a list row; tapping it opens the editor. */
export const TransactionRow = ({ transaction: t, last, onOpen }: { transaction: Transaction; last: boolean; onOpen: OpenFn }) => {
  const { currency, accounts } = useLedger();
  const theme = useTheme();
  const category = categoryById(t.categoryId);
  const account = accounts.find((a) => a.id === t.accountId);
  const title = t.note.trim() || category?.name || 'Transaction';
  const amount = signedMoney(t, currency);
  return (
    <ListRow
      leading={<IconTile icon={category?.icon ?? 'tag'} />}
      title={title}
      subtitle={category?.name ?? 'No category'}
      trailing={<Txt variant="headline" color={t.type === 'income' ? theme.colors.success : undefined}>{amount}</Txt>}
      accessibilityLabel={`${title}, ${category?.name ?? 'no category'}, ${account?.name ?? 'no account'}, ${amount}. Tap to edit.`}
      onPress={() => onOpen(t.id)}
      last={last}
    />
  );
};

/** Transactions grouped by day, newest day first, each day its own list group. */
export const TransactionGroups = ({ transactions, onOpen, empty }: { transactions: readonly Transaction[]; onOpen: OpenFn; empty?: { title: string; body: string } }) => {
  const { now } = useLedger();
  if (transactions.length === 0 && empty) {
    return <EmptyState icon="search" title={empty.title} body={empty.body} />;
  }
  return (
    <>
      {groupByDay(transactions).map((group) => (
        <ListGroup key={group.day} title={dayLabel(group.day, now)}>
          {group.items.map((t, i) => (
            <TransactionRow key={t.id} transaction={t} last={i === group.items.length - 1} onOpen={onOpen} />
          ))}
        </ListGroup>
      ))}
    </>
  );
};

