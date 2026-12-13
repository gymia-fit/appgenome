import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TabKey } from './types';
import { colors } from './theme';
import { TabBar } from './components/TabBar';
import { useInsets } from './components/layout';
import { OverviewScreen } from './screens/OverviewScreen';
import { TransactionsScreen } from './screens/TransactionsScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { AccountsScreen } from './screens/AccountsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

/** Tab navigation kept in component state; no navigation library. */
export function AppShell() {
  const [tab, setTab] = useState<TabKey>('overview');
  const insets = useInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.content} accessibilityRole="none">
        {tab === 'overview' && <OverviewScreen onNavigate={setTab} />}
        {tab === 'transactions' && <TransactionsScreen />}
        {tab === 'budgets' && <BudgetsScreen />}
        {tab === 'accounts' && <AccountsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <TabBar active={tab} onChange={setTab} bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1 },
});
