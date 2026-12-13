import { useState } from 'react';
import { View } from 'react-native';
import { Banner, Button, Card, Divider, EmptyState, Field, Icon, IconButton, ProgressLine, Row, SectionHeader, Tap, TextField, Txt, useTheme } from '../../../src/ui';
import { ProductArt } from '../art/ProductArt';
import { storeName } from '../brands';
import { productById } from '../catalog';
import { useShopNav } from '../nav';
import { colourOf, FREE_SHIPPING_FROM, money, moneyExact, PROMO, useShop, type BagLine } from '../store';
import { Screen, SumRow, useToast } from '../ui';

const Line = ({ line, last }: { line: BagLine; last: boolean }) => {
  const theme = useTheme();
  const nav = useShopNav();
  const { setQty, removeLine } = useShop();
  const toast = useToast();
  const product = productById(line.productId);
  if (!product) return null;
  const colour = colourOf(product, line.colourId);
  const thumb = theme.ui.avatar.lg + theme.ui.space.section;
  const remove = () => {
    const undo = removeLine(line.key);
    toast.show(`${product.name} removed`, undo);
  };
  return (
    <View>
      <View style={{ gap: theme.ui.space.stack, paddingVertical: theme.ui.space.stack }}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Tap label={`Open ${product.name}`} onPress={() => nav.push({ name: 'product', id: product.id })}>
            <View style={{ width: thumb }}>
              <ProductArt product={product} colourId={line.colourId} radius={theme.shape.tile} />
            </View>
          </Tap>
          <View style={{ flex: 1, minWidth: 0, gap: theme.ui.space.hairline }}>
            <Txt variant="headline" numberOfLines={2}>{product.name}</Txt>
            <Txt variant="caption">{[colour.name, line.size].filter(Boolean).join(' · ')}</Txt>
          </View>
          <IconButton icon="delete" label={`Remove ${product.name}`} onPress={remove} />
        </Row>
        {/* The stepper needs more room than the column beside the picture: it gets the line's full width, and the price wraps under it when even that is short. */}
        <Row style={{ flexWrap: 'wrap', alignItems: 'center', rowGap: theme.ui.space.tight }}>
          <Field ask="amount" use="count" label={`Quantity of ${product.name}`} labelHidden value={line.qty} min={1} max={10} onChange={(q) => setQty(line.key, q)} />
          <Txt variant="headline" style={{ marginLeft: 'auto', fontVariant: ['tabular-nums'] }}>{money(product.price * line.qty)}</Txt>
        </Row>
      </View>
      {last ? null : <Divider />}
    </View>
  );
};

const PromoBox = () => {
  const theme = useTheme();
  const { promo, applyPromo, clearPromo } = useShop();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  if (promo) {
    return (
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap="inline" style={{ flex: 1 }}>
          <Icon name="tag" size="sm" color={theme.colors.accentText} />
          <Txt variant="headline" color={theme.colors.accentText} style={{ flex: 1 }}>{`${promo}: ${PROMO.label}`}</Txt>
        </Row>
        <Button label="Remove" kind="ghost" onPress={clearPromo} />
      </Row>
    );
  }
  const apply = () => {
    if (!code.trim()) return setError('Type a code first.');
    if (applyPromo(code)) {
      setCode('');
      setError(undefined);
    } else setError(`That code didn’t work. Try ${PROMO.code}.`);
  };
  return (
    <TextField
      label="Promo code"
      value={code}
      placeholder={PROMO.code}
      onChangeText={(t) => {
        setCode(t);
        if (error) setError(undefined);
      }}
      onSubmit={apply}
      error={error}
      trailing={
        <Tap label="Apply promo code" onPress={apply}>
          <Txt variant="headline" color={theme.colors.accentText}>Apply</Txt>
        </Tap>
      }
    />
  );
};

export const BagScreen = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const { bag, totals, store } = useShop();

  if (bag.length === 0) {
    return (
      <Screen storeName={storeName(store)}>
        <EmptyState icon="shop" title="Your bag is empty" body="Anything you add shows up here, ready when you are." action="Start shopping" onAction={() => nav.browse()} />
      </Screen>
    );
  }

  const free = totals.toFree === 0;
  return (
    <Screen
      storeName={storeName(store)}
      footer={
        <>
          <View style={{ flex: 1 }}>
            <Txt variant="caption">Total</Txt>
            <Txt variant="title" style={{ fontVariant: ['tabular-nums'] }}>{moneyExact(totals.total)}</Txt>
          </View>
          <Button label="Checkout" onPress={() => nav.push({ name: 'checkout' })} />
        </>
      }
    >
      <View style={{ gap: theme.ui.space.hairline }}>
        <Txt variant="display">Your bag</Txt>
        <Txt muted>{totals.count === 1 ? '1 item' : `${totals.count} items`}</Txt>
      </View>

      <Card style={{ gap: theme.ui.space.inline }}>
        <Row gap="inline">
          <Icon name="truck" size="md" color={free ? theme.colors.success : theme.colors.accentText} />
          <Txt variant="headline" style={{ flex: 1 }}>
            {free ? 'Free delivery unlocked' : `${money(totals.toFree)} away from free delivery`}
          </Txt>
        </Row>
        <ProgressLine value={Math.min(1, (totals.subtotal - totals.discount) / FREE_SHIPPING_FROM)} color={free ? theme.colors.success : undefined} />
      </Card>

      <Card list>
        {bag.map((l, i) => (
          <Line key={l.key} line={l} last={i === bag.length - 1} />
        ))}
      </Card>

      <Card>
        <PromoBox />
      </Card>

      <View style={{ gap: theme.ui.space.stack }}>
        <SectionHeader title="Summary" />
        <Card>
          <SumRow label="Subtotal" value={moneyExact(totals.subtotal)} />
          {totals.discount > 0 ? <SumRow label="Promo" value={`−${moneyExact(totals.discount)}`} tone="accent" /> : null}
          <SumRow label="Delivery" value={totals.shipping === 0 ? 'Free' : moneyExact(totals.shipping)} />
          <Divider />
          <SumRow label="Total" value={moneyExact(totals.total)} strong />
        </Card>
      </View>

      <Banner title="Free returns for 30 days" body="Send anything back, unworn, for a full refund." />
    </Screen>
  );
};
