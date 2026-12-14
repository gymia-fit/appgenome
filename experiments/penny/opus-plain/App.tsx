// Per-weight imports so only the weights we use end up in the bundle.
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display/400Regular';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { TabBar } from './src/components/TabBar';
import { TransactionFormSheet, type FormTarget } from './src/components/TransactionForm';
import { AccountsScreen } from './src/screens/AccountsScreen';
import { BudgetsScreen } from './src/screens/BudgetsScreen';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { StoreProvider } from './src/state/store';
import { colors } from './src/theme';
import type { TabKey, Transaction } from './src/types';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    DMSerifDisplay_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loading} accessibilityLabel="Loading Penny">
        <ActivityIndicator color={colors.brandText} size="large" />
      </View>
    );
  }

  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

const Shell = () => {
  const [tab, setTab] = useState<TabKey>('overview');
  const [formTarget, setFormTarget] = useState<FormTarget>(null);
  const [formAccountId, setFormAccountId] = useState<string | undefined>(undefined);

  const edit = (t: Transaction) => setFormTarget(t);
  const add = (accountId?: string) => {
    setFormAccountId(accountId);
    setFormTarget('new');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        {tab === 'overview' && <OverviewScreen onNavigate={setTab} onEdit={edit} onAdd={() => add()} />}
        {tab === 'transactions' && <TransactionsScreen onEdit={edit} onAdd={() => add()} />}
        {tab === 'budgets' && <BudgetsScreen />}
        {tab === 'accounts' && <AccountsScreen onEdit={edit} onAdd={add} />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <TabBar active={tab} onChange={setTab} />
      <TransactionFormSheet target={formTarget} onClose={() => setFormTarget(null)} defaultAccountId={formAccountId} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
