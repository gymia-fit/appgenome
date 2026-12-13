import { useState } from 'react';
import { AppNav, type AppNavTab, type MainAction } from 'appgenome';
import { AccountsScreen } from './screens/AccountsScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { OverviewScreen } from './screens/OverviewScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TransactionSheet } from './screens/TransactionSheet';
import { TransactionsScreen } from './screens/TransactionsScreen';
import type { Transaction } from './domain/types';

const SECTIONS = ['overview', 'transactions', 'budgets', 'accounts', 'settings'] as const;
type SectionId = (typeof SECTIONS)[number];

const isSection = (id: string): id is SectionId => (SECTIONS as readonly string[]).includes(id);

const TABS: readonly AppNavTab[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'transactions', label: 'Activity', icon: 'list' },
  { id: 'budgets', label: 'Budgets', icon: 'progress' },
  { id: 'accounts', label: 'Accounts', icon: 'card' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

/** The open transaction sheet: `tx` null for a new one. `key` makes the form start fresh each time it opens. */
type Editor = { key: number; tx: Transaction | null };

export const Penny = () => {
  const [section, setSection] = useState<SectionId>('overview');
  const [editor, setEditor] = useState<Editor | null>(null);

  const openNew = () => setEditor({ key: Date.now(), tx: null });
  const openEdit = (tx: Transaction) => setEditor({ key: Date.now(), tx });
  const closeEditor = () => setEditor(null);

  const action: MainAction | null = section === 'transactions' ? { icon: 'plus', label: 'Add transaction', onPress: openNew } : null;

  const screen = (() => {
    switch (section) {
      case 'overview':
        return <OverviewScreen onOpen={openEdit} onSeeAll={() => setSection('transactions')} />;
      case 'transactions':
        return <TransactionsScreen onOpen={openEdit} />;
      case 'budgets':
        return <BudgetsScreen />;
      case 'accounts':
        return <AccountsScreen onOpen={openEdit} />;
      case 'settings':
        return <SettingsScreen />;
    }
  })();

  return (
    <AppNav tabs={TABS} current={section} onPick={(id) => setSection(isSection(id) ? id : 'overview')} action={action}>
      {screen}
      <TransactionSheet key={editor?.key ?? 'closed'} visible={editor !== null} editing={editor?.tx ?? null} onClose={closeEditor} />
    </AppNav>
  );
};
