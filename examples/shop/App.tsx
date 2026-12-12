import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { AppgenomeProvider, TabBar, useTheme, type IconName } from '../../src/ui';
import { storeSpec } from './brands';
import { isFlow, NavProvider, useShopNav, type Route, type Tab } from './nav';
import { AccountScreen, WishlistScreen } from './screens/Account';
import { BagScreen } from './screens/Bag';
import { CheckoutScreen } from './screens/Checkout';
import { HomeScreen } from './screens/Home';
import { ConfirmationScreen, OrderScreen, OrdersScreen } from './screens/Orders';
import { ProductScreen } from './screens/Product';
import { SearchScreen } from './screens/Search';
import { ShopStateProvider, useShop } from './store';
import { ToastProvider } from './ui';
import rules from '../../appgenome.rules';

/**
 * A shop built on appgenome. State and navigation live above the brand, so
 * switching store in Account restyles everything without losing your bag or
 * your place.
 */

const TABS: readonly { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'bag', label: 'Bag', icon: 'bag' },
  { id: 'account', label: 'Account', icon: 'profile' },
];

const rootScreen = (tab: Tab): ReactNode => {
  if (tab === 'search') return <SearchScreen />;
  if (tab === 'bag') return <BagScreen />;
  if (tab === 'account') return <AccountScreen />;
  return <HomeScreen />;
};

const routeScreen = (r: Route): ReactNode => {
  switch (r.name) {
    case 'product':
      return <ProductScreen id={r.id} />;
    case 'checkout':
      return <CheckoutScreen />;
    case 'confirmation':
      return <ConfirmationScreen orderId={r.orderId} />;
    case 'orders':
      return <OrdersScreen />;
    case 'order':
      return <OrderScreen id={r.id} />;
    case 'wishlist':
      return <WishlistScreen />;
  }
};

const routeKey = (tab: Tab, depth: number, r: Route | undefined) => `${tab}/${depth}/${r ? `${r.name}:${'id' in r ? r.id : 'orderId' in r ? r.orderId : ''}` : 'root'}`;

/** The tabs, with the bag's item count on the Bag tab (drawn on its icon, and read as "Bag, 2 items"). */
const ShopTabs = () => {
  const nav = useShopNav();
  const { totals } = useShop();
  return (
    <TabBar
      items={TABS.map((t) => ({
        id: t.id,
        label: t.label,
        icon: t.icon,
        active: nav.tab === t.id,
        onPress: () => nav.selectTab(t.id),
        ...(t.id === 'bag' && totals.count > 0 ? { badge: totals.count, badgeLabel: `${totals.count} ${totals.count === 1 ? 'item' : 'items'}` } : {}),
      }))}
    />
  );
};

const Shell = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const flow = isFlow(nav.route);
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <View key={routeKey(nav.tab, nav.depth, nav.route)} style={{ flex: 1 }}>
        {nav.route ? routeScreen(nav.route) : rootScreen(nav.tab)}
      </View>
      {flow ? null : <ShopTabs />}
    </View>
  );
};

const Branded = () => {
  const { store } = useShop();
  const spec = useMemo(() => storeSpec(store), [store]);
  return (
    // Phone-first: on a wide browser window the app sits in a phone-width column, and its sheets open inside it.
    <AppgenomeProvider brand={spec} frame="phone" rules={rules}>
      <Shell />
    </AppgenomeProvider>
  );
};

export const ShopApp = () => (
  <ShopStateProvider>
    <NavProvider>
      <ToastProvider>
        <Branded />
      </ToastProvider>
    </NavProvider>
  </ShopStateProvider>
);
