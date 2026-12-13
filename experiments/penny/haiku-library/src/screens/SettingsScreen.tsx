import { Card, Page, RadioGroup, ScreenTitle, Txt } from 'appgenome';
import type { Currency } from '../domain/types';
import { useStore } from '../store/StoreProvider';

const CURRENCIES: readonly { value: Currency; label: string }[] = [
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'USD', label: 'US dollar (USD)' },
  { value: 'GBP', label: 'Pound sterling (GBP)' },
];

export const SettingsScreen = () => {
  const { currency, setCurrency } = useStore();
  return (
    <Page>
      <ScreenTitle title="Settings" />
      <Card>
        <RadioGroup label="Currency" value={currency} onChange={setCurrency} options={CURRENCIES} />
        <Txt muted variant="caption">Every amount in Penny is shown in this currency.</Txt>
      </Card>
    </Page>
  );
};
