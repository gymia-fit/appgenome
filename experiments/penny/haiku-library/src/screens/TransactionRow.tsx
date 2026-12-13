import { IconTile, ListRow, Txt, useTheme } from 'appgenome';
import { accountOf, categoryOf } from '../domain/catalog';
import type { Transaction } from '../domain/types';
import { useMoney } from '../store/StoreProvider';

/** One transaction as a row: category icon, note, account, and the signed amount. */
export const TransactionRow = ({ tx, last = false, onPress }: { tx: Transaction; last?: boolean; onPress: (tx: Transaction) => void }) => {
  const theme = useTheme();
  const money = useMoney();
  const category = categoryOf(tx.category);
  const account = accountOf(tx.account);
  const title = tx.note || category.label;
  const income = tx.type === 'income';
  const amount = `${income ? '+' : '-'}${money(tx.amount)}`;
  return (
    <ListRow
      leading={<IconTile icon={category.icon} />}
      title={title}
      subtitle={`${category.label} · ${account.name}`}
      accessibilityLabel={`${title}, ${category.label}, ${account.name}, ${income ? 'income' : 'expense'} ${money(tx.amount)}`}
      trailing={<Txt variant="headline" color={income ? theme.colors.success : theme.colors.text}>{amount}</Txt>}
      onPress={() => onPress(tx)}
      last={last}
    />
  );
};
