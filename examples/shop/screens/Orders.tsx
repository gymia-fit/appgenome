import { View } from 'react-native';
import { Badge, Button, Card, Divider, EmptyState, IconTile, ListRow, SectionHeader, Timeline, Txt, useTheme } from '../../../src/ui';
import { ProductArt } from '../art/ProductArt';
import { storeName } from '../brands';
import { productById } from '../catalog';
import { useShopNav } from '../nav';
import { colourOf, DELIVERY, moneyExact, PAYMENT, useShop, type Order } from '../store';
import { Screen, SumRow } from '../ui';

const STAGES = ['Order placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'] as const;
const DAY = 86_400_000;

const shortDay = (t: number) => new Date(t).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

export const stageLabel = (o: Order) => STAGES[Math.min(o.stage, STAGES.length - 1)]!;
const itemCount = (o: Order) => o.lines.reduce((n, l) => n + l.qty, 0);

/** When each stage happened, or is expected: placed day, then a day per step at this delivery speed. */
const stageTimes = (o: Order) => {
  const step = o.delivery === 'standard' ? 1 : 0.5;
  return STAGES.map((_, i) => o.placedAt + Math.round(i * step * DAY));
};

export const OrdersScreen = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const { orders } = useShop();
  return (
    <Screen back title="Orders">
      {orders.length === 0 ? (
        <EmptyState icon="shop" title="No orders yet" body="When you place an order you can follow it here." action="Start shopping" onAction={() => nav.browse()} />
      ) : (
        <Card list>
          {orders.map((o, i) => {
            const first = productById(o.lines[0]?.productId ?? '');
            return (
              <ListRow
                key={o.id}
                leading={
                  first ? (
                    <View style={{ width: theme.ui.leading }}>
                      <ProductArt product={first} colourId={o.lines[0]?.colourId} radius={theme.shape.tile} />
                    </View>
                  ) : (
                    <IconTile icon="shop" />
                  )
                }
                title={`Order ${o.id}`}
                subtitle={`${shortDay(o.placedAt)} · ${itemCount(o)} ${itemCount(o) === 1 ? 'item' : 'items'} · ${moneyExact(o.total)}`}
                trailing={<Badge value={stageLabel(o)} tone={o.stage >= 4 ? 'neutral' : 'accent'} />}
                onPress={() => nav.push({ name: 'order', id: o.id })}
                last={i === orders.length - 1}
              />
            );
          })}
        </Card>
      )}
    </Screen>
  );
};

export const OrderScreen = ({ id }: { id: string }) => {
  const theme = useTheme();
  const nav = useShopNav();
  const { orders, store } = useShop();
  const order = orders.find((o) => o.id === id);
  if (!order) {
    return (
      <Screen back title="Order">
        <EmptyState icon="shop" title="We can’t find that order" action="All orders" onAction={() => nav.goTo('account', [{ name: 'orders' }])} />
      </Screen>
    );
  }
  const times = stageTimes(order);
  return (
    <Screen back title={`Order ${order.id}`} storeName={storeName(store)}>
      <View style={{ gap: theme.ui.space.hairline }}>
        <Txt variant="display">{stageLabel(order)}</Txt>
        <Txt muted>{order.stage >= 4 ? `Delivered ${shortDay(times[4]!)}` : `Arriving by ${shortDay(times[4]!)}`}</Txt>
      </View>

      <Card>
        <Timeline
          items={STAGES.map((s, i) => ({
            key: s,
            time: shortDay(times[i]!),
            title: s,
            detail: i === 0 ? `${DELIVERY[order.delivery].label} delivery` : i === 3 && order.stage >= 3 ? 'With your local courier' : undefined,
            done: i <= order.stage,
          }))}
        />
      </Card>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Items" />
        <Card list>
          {order.lines.map((l, i) => {
            const p = productById(l.productId);
            if (!p) return null;
            return (
              <ListRow
                key={`${l.productId}-${l.colourId}-${l.size ?? ''}`}
                leading={
                  <View style={{ width: theme.ui.leading }}>
                    <ProductArt product={p} colourId={l.colourId} radius={theme.shape.tile} />
                  </View>
                }
                title={`${l.qty} × ${p.name}`}
                subtitle={[colourOf(p, l.colourId).name, l.size].filter(Boolean).join(' · ')}
                trailing={<Txt style={{ fontVariant: ['tabular-nums'] }}>{moneyExact(l.price * l.qty)}</Txt>}
                onPress={() => nav.push({ name: 'product', id: p.id })}
                last={i === order.lines.length - 1}
              />
            );
          })}
        </Card>
      </View>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Details" />
        <Card>
          <View style={{ gap: theme.ui.space.hairline }}>
            <Txt variant="caption">Delivering to</Txt>
            <Txt>{order.address.name}</Txt>
            <Txt muted>{`${order.address.street}, ${order.address.city} ${order.address.postcode}`}</Txt>
          </View>
          <View style={{ gap: theme.ui.space.hairline }}>
            <Txt variant="caption">Paid with</Txt>
            <Txt>{PAYMENT[order.payment]}</Txt>
          </View>
          <Divider />
          <SumRow label="Subtotal" value={moneyExact(order.subtotal)} />
          {order.discount > 0 ? <SumRow label="Promo" value={`−${moneyExact(order.discount)}`} tone="accent" /> : null}
          <SumRow label="Delivery" value={order.shipping === 0 ? 'Free' : moneyExact(order.shipping)} />
          <SumRow label="Total" value={moneyExact(order.total)} strong />
        </Card>
      </View>
    </Screen>
  );
};

/** After "Place order": a full-screen thank you, then on to the order or back to the shop. */
export const ConfirmationScreen = ({ orderId }: { orderId: string }) => {
  const theme = useTheme();
  const nav = useShopNav();
  const { orders, store } = useShop();
  const order = orders.find((o) => o.id === orderId);
  return (
    <Screen
      storeName={storeName(store)}
      footer={
        <>
          <Button label="View order" kind="secondary" onPress={() => nav.goTo('account', [{ name: 'orders' }, { name: 'order', id: orderId }])} style={{ flex: 1 }} />
          <Button label="Keep shopping" onPress={() => nav.goTo('home', [])} style={{ flex: 1 }} />
        </>
      }
    >
      <View style={{ alignItems: 'center', gap: theme.ui.space.stack, paddingTop: theme.ui.space.section }}>
        <IconTile icon="success" large />
        <Txt variant="display" style={{ textAlign: 'center' }}>Thank you!</Txt>
        <Txt muted style={{ textAlign: 'center' }}>
          {order ? `Order ${order.id} is in. We’ll let you know when it ships.` : 'Your order is in.'}
        </Txt>
      </View>
      {order ? (
        <Card>
          <SumRow label="Order" value={order.id} />
          <SumRow label="Items" value={String(itemCount(order))} />
          <SumRow label="Arriving" value={DELIVERY[order.delivery].eta} />
          <Divider />
          <SumRow label="Total" value={moneyExact(order.total)} strong />
        </Card>
      ) : null}
    </Screen>
  );
};
