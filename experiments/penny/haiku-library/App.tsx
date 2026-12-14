import { useState } from 'react';
import { AppgenomeProvider, AppNav, type AppNavTab, type MainAction } from 'appgenome';
import { brand, logo } from './src/brand';
import { AccountsScreen } from './src/screens/AccountsScreen';
import { BudgetsScreen } from './src/screens/BudgetsScreen';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { BudgetSheet } from './src/sheets/BudgetSheet';
import { TransactionSheet } from './src/sheets/TransactionSheet';
import { LedgerProvider, UiProvider, useUi } from './src/state/store';

type SectionId = 'overview' | 'activity' | 'budgets' | 'accounts' | 'settings';

// Tab labels are one short word so all five fit on a phone; the Activity section is the Transactions list.
const TABS: readonly AppNavTab[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'list' },
  { id: 'budgets', label: 'Budgets', icon: 'progress' },
  { id: 'accounts', label: 'Accounts', icon: 'card' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

const Shell = () => {
  const ui = useUi();
  const [section, setSection] = useState<SectionId>('overview');
  // Only the Transactions section has an action: adding a transaction.
  const action: MainAction | null = section === 'activity' ? { icon: 'plus', label: 'Add transaction', onPress: () => ui.openTransaction(null) } : null;

  const screen = (() => {
    switch (section) {
      case 'overview':
        return <OverviewScreen />;
      case 'activity':
        return <TransactionsScreen />;
      case 'budgets':
        return <BudgetsScreen />;
      case 'accounts':
        return <AccountsScreen />;
      case 'settings':
        return <SettingsScreen />;
    }
  })();

  return (
    <AppNav tabs={TABS} current={section} onPick={(id) => setSection(id as SectionId)} action={action}>
      {screen}
      {ui.sheet?.kind === 'transaction' ? <TransactionSheet key={ui.sheet.id ?? 'new'} id={ui.sheet.id} /> : null}
      {ui.sheet?.kind === 'budget' ? <BudgetSheet key={ui.sheet.categoryId} categoryId={ui.sheet.categoryId} /> : null}
    </AppNav>
  );
};

export default function App() {
  return (
    <AppgenomeProvider brand={brand} logo={logo} frame="phone">
      <LedgerProvider>
        <UiProvider>
          <Shell />
        </UiProvider>
      </LedgerProvider>
    </AppgenomeProvider>
  );
}
