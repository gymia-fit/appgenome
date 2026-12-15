import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { AppgenomeProvider, AppNav, parseTuning, type IconName } from '../../src/ui';
import tuningJson from './tuning.json';
import { storeSpec } from './brands';
import { SHOP_SECTIONS } from './model';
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
import { PlatformChoiceProvider, usePlatformChoice } from '../platform';

/**
 * A shop built on appgenome. State and navigation live above the brand, so
 * switching store in Account restyles everything without losing your bag or
 * your place.
 */

/** The engine designed the sections (model.ts); the shop picks each one's icon. */
const tuning = parseTuning(tuningJson);

const ICONS: Readonly<Record<Tab, IconName>> = { home: 'home', search: 'search', bag: 'bag', account: 'profile' };
const TABS: readonly { id: Tab; label: string; icon: IconName }[] = SHOP_SECTIONS.map((p) => ({ id: p.id as Tab, label: p.label, icon: ICONS[p.id as Tab] }));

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
const useShopTabs = () => {
  const { totals } = useShop();
  return TABS.map((t) => ({
    id: t.id,
    label: t.label,
    icon: t.icon,
    ...(t.id === 'bag' && totals.count > 0 ? { badge: totals.count, badgeLabel: `${totals.count} ${totals.count === 1 ? 'item' : 'items'}` } : {}),
  }));
};

const Shell = () => {
  const nav = useShopNav();
  const tabs = useShopTabs();
  const flow = isFlow(nav.route);
  // Tabs placed for the platform (a bottom bar on phones, a side menu on a wide web window); checkout takes the whole screen.
  return (
    <AppNav tabs={tabs} current={nav.tab} onPick={(id) => nav.selectTab(id as Tab)} showTabs={!flow}>
      <View key={routeKey(nav.tab, nav.depth, nav.route)} style={{ flex: 1 }}>
        {nav.route ? routeScreen(nav.route) : rootScreen(nav.tab)}
      </View>
    </AppNav>
  );
};

const Branded = () => {
  const { store } = useShop();
  const spec = useMemo(() => storeSpec(store), [store]);
  const { platform } = usePlatformChoice();
  return (
    // Phone-first: on a wide browser window the app sits in a phone-width column, and its sheets open inside it.
    // tuning.json: changes made by eye in dev mode (npm run tune -- serve --app shop=examples/shop/tuning.json).
    <AppgenomeProvider brand={spec} platform={platform} frame="phone" rules={rules} tuning={tuning} tuningKey="shop">
      <Shell />
    </AppgenomeProvider>
  );
};

export const ShopApp = () => (
  <PlatformChoiceProvider>
  <ShopStateProvider>
    <NavProvider>
      <ToastProvider>
        <Branded />
      </ToastProvider>
    </NavProvider>
  </ShopStateProvider>
  </PlatformChoiceProvider>
);
