import { useState } from 'react';
import { View } from 'react-native';
import { Avatar, Badge, Button, Card, Dialog, EmptyState, Field, Icon, IconTile, ListRow, SectionHeader, Txt, useTheme } from '../../../src/ui';
import { STORE_IDS, storeName, storeTagline, type StoreId } from '../brands';
import { productById, type Product } from '../catalog';
import { useShopNav } from '../nav';
import { useShop } from '../store';
import { ProductGrid, Screen } from '../ui';
import { stageLabel } from './Orders';
import { PlatformField } from '../../platform';

const STORE_OPTIONS = STORE_IDS.map((id) => ({ value: id, label: storeName(id) }));

export const AccountScreen = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const shop = useShop();
  const [confirmReset, setConfirmReset] = useState(false);
  const open = shop.orders.filter((o) => o.stage < 4);
  return (
    <Screen storeName={storeName(shop.store)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.stack }}>
        <Avatar name="Alex Rivera" size="lg" />
        <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
          <Txt variant="title">Alex Rivera</Txt>
          <Txt muted>alex@example.com</Txt>
        </View>
      </View>

      <Card list>
        <ListRow
          leading={<IconTile icon="shop" />}
          title="Orders"
          subtitle={open.length > 0 ? `${open.length} on the way · ${stageLabel(open[0]!)}` : `${shop.orders.length} past orders`}
          trailing={open.length > 0 ? <Badge value={open.length} /> : undefined}
          onPress={() => nav.push({ name: 'orders' })}
        />
        <ListRow
          leading={<IconTile icon="heart" />}
          title="Wishlist"
          subtitle={shop.wishlist.length === 1 ? '1 saved item' : `${shop.wishlist.length} saved items`}
          onPress={() => nav.push({ name: 'wishlist' })}
          last
        />
      </Card>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Store style" />
        <Card style={{ gap: theme.ui.space.inline }}>
          <Field ask="pick" label="Shop as" options={STORE_OPTIONS} value={shop.store} onChange={(id: StoreId) => shop.setStore(id)} />
          <Txt variant="caption">{`${storeTagline(shop.store)} The whole app takes its look from the store you pick.`}</Txt>
        </Card>
        <Card>
          <PlatformField />
        </Card>
      </View>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Notifications" />
        <Card>
          <Field ask="toggle" use="setting" label="Order updates" hint="Shipping and delivery news" value={shop.notify.orders} onChange={(orders) => shop.setNotify({ orders })} />
          <Field ask="toggle" use="setting" label="Deals and drops" hint="At most one a week" value={shop.notify.deals} onChange={(deals) => shop.setNotify({ deals })} />
          <Field ask="toggle" use="setting" label="Back in stock" hint="For things on your wishlist" value={shop.notify.restock} onChange={(restock) => shop.setNotify({ restock })} />
        </Card>
      </View>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Addresses" />
        <Card list>
          {shop.addresses.map((a, i) => (
            <ListRow
              key={a.id}
              leading={<Icon name="parcel" color={theme.colors.brandText} />}
              title={a.id === 'home' ? 'Home' : a.id === 'work' ? 'Work' : a.name}
              // A row subtitle is one line: street and city fit; the full address is on the order.
              subtitle={`${a.street}, ${a.city}`}
              // A word, not a count: a trailing value (like a settings row), not a badge (rule badge-count).
              trailing={i === 0 ? <Txt variant="caption" muted>Default</Txt> : undefined}
              last={i === shop.addresses.length - 1}
            />
          ))}
        </Card>
      </View>

      <Button label="Reset demo" kind="ghost" onPress={() => setConfirmReset(true)} />
      <Dialog
        visible={confirmReset}
        title="Start the demo again?"
        body="Your bag, wishlist and new orders go back to how they started."
        confirm="Reset"
        destructive
        onConfirm={() => {
          shop.reset();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </Screen>
  );
};

export const WishlistScreen = () => {
  const nav = useShopNav();
  const { wishlist } = useShop();
  const items = wishlist.map(productById).filter((p): p is Product => !!p);
  return (
    <Screen back title="Wishlist">
      {items.length === 0 ? (
        <EmptyState icon="heart" title="Nothing saved yet" body="Tap the heart on anything you like to keep it here." action="Browse the shop" onAction={() => nav.browse()} />
      ) : (
        <>
          <Txt muted>{items.length === 1 ? '1 saved item' : `${items.length} saved items`}</Txt>
          <ProductGrid products={items} />
        </>
      )}
    </Screen>
  );
};
