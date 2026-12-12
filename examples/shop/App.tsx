import { useMemo, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppgenomeProvider, Badge, TabBar, useTheme, type IconName } from '../../src/ui';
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

/**
 * A shop built on appgenome. State and navigation live above the brand, so
 * switching store in Account restyles everything without losing your bag or
 * your place.
 */

/**
 * Widest the app gets on a desktop browser: a large phone's width in points.
 * A device size, not a design value; the library has no layout-width token (see GAPS.md).
 */
const PHONE_COLUMN = 430;

const TABS: readonly { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'bag', label: 'Bag', icon: 'bag' },
  { id: 'account', label: 'Account', icon: 'profile' },
];
const BAG_INDEX = TABS.findIndex((t) => t.id === 'bag');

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

/** The library's TabBar has no badge slot, so the bag count floats over the Bag tab. */
const ShopTabs = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const { totals } = useShop();
  // Tabs share the bar's width equally, so the Bag tab's centre is a fixed share of it: no measuring.
  const bagCentre: `${number}%` = `${((BAG_INDEX + 0.5) / TABS.length) * 100}%`;
  return (
    <View>
      <TabBar
        items={TABS.map((t) => ({
          id: t.id,
          label: t.label,
          icon: t.icon,
          active: nav.tab === t.id,
          onPress: () => nav.selectTab(t.id),
        }))}
      />
      {totals.count > 0 ? (
        <View
          testID="bag-count"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: theme.ui.space.tight, left: bagCentre, marginLeft: theme.ui.space.inline }}
        >
          <Badge value={totals.count} />
        </View>
      ) : null}
    </View>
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

/** Phone-first: on a wide browser window the app sits in a phone-width column. */
const PhoneColumn = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width <= PHONE_COLUMN) return <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>{children}</View>;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: theme.colors.surfaceAlt }}>
      <View
        style={{
          flex: 1,
          width: PHONE_COLUMN,
          overflow: 'hidden',
          backgroundColor: theme.colors.bg,
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          ...theme.lift(2),
        }}
      >
        {children}
      </View>
    </View>
  );
};

const Branded = () => {
  const { store } = useShop();
  const spec = useMemo(() => storeSpec(store), [store]);
  return (
    <AppgenomeProvider brand={spec}>
      <PhoneColumn>
        <Shell />
      </PhoneColumn>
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
