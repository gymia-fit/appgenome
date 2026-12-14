import { Card, ScreenTitle, Segmented, Txt } from 'appgenome';
import { Screen } from '../components/Screen';
import type { Currency } from '../domain/types';
import { useLedger } from '../state/store';

const CURRENCIES: ReadonlyArray<{ value: Currency; label: string }> = [
  { value: 'EUR', label: 'EUR' },
  { value: 'USD', label: 'USD' },
  { value: 'GBP', label: 'GBP' },
];

export const SettingsScreen = () => {
  const { currency, setCurrency } = useLedger();
  return (
    <Screen>
      <ScreenTitle title="Settings" />
      <Card>
        <Txt variant="headline">Currency</Txt>
        <Segmented label="Currency" value={currency} options={CURRENCIES} onChange={setCurrency} />
        <Txt variant="caption">Every amount in Penny is shown in this currency. Amounts are not converted.</Txt>
      </Card>
      <Card>
        <Txt variant="headline">About Penny</Txt>
        <Txt variant="caption">Your data is kept in memory for this preview, so it starts again with sample transactions when the app restarts.</Txt>
      </Card>
    </Screen>
  );
};
