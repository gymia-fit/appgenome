import { useState } from 'react';
import { View } from 'react-native';
import { Banner, Button, Card, Divider, Field, Icon, ListRow, Row, SectionHeader, StepIndicator, TextField, Txt, useTheme } from '../../../src/ui';
import { ProductArt } from '../art/ProductArt';
import { productById } from '../catalog';
import { useShopNav } from '../nav';
import { colourOf, DELIVERY, moneyExact, PAYMENT, totalsOf, useShop, type Address, type DeliveryId, type PaymentId } from '../store';
import { Screen, SumRow } from '../ui';

const STEPS = ['Address', 'Delivery', 'Payment', 'Review'] as const;

type AddressForm = Omit<Address, 'id'>;
const ADDRESS_FIELDS: readonly { key: keyof AddressForm; label: string }[] = [
  { key: 'name', label: 'Full name' },
  { key: 'street', label: 'Street and number' },
  { key: 'city', label: 'Town or city' },
  { key: 'postcode', label: 'Postcode' },
  { key: 'country', label: 'Country' },
];

const DELIVERY_OPTIONS = (Object.keys(DELIVERY) as DeliveryId[]).map((id) => ({ value: id, label: `${DELIVERY[id].label} · ${DELIVERY[id].eta}` }));
const PAYMENT_OPTIONS = (Object.keys(PAYMENT) as PaymentId[]).map((id) => ({ value: id, label: PAYMENT[id] }));

const oneLine = (a: AddressForm) => `${a.street}, ${a.city} ${a.postcode}`;

export const CheckoutScreen = () => {
  const theme = useTheme();
  const nav = useShopNav();
  const { bag, promo, addresses, placeOrder } = useShop();
  const [step, setStep] = useState(0);
  const saved = addresses[0];
  const [address, setAddress] = useState<AddressForm>(saved ? { name: saved.name, street: saved.street, city: saved.city, postcode: saved.postcode, country: saved.country } : { name: '', street: '', city: '', postcode: '', country: '' });
  const [tried, setTried] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryId>('standard');
  const [payment, setPayment] = useState<PaymentId>('demo-card');
  const totals = totalsOf(bag, promo, delivery);

  const missing = ADDRESS_FIELDS.filter((f) => address[f.key].trim() === '');
  const next = () => {
    if (step === 0 && missing.length > 0) {
      setTried(true);
      return;
    }
    if (step < STEPS.length - 1) return setStep(step + 1);
    const order = placeOrder({ address: { id: 'checkout', ...address }, delivery, payment });
    nav.replace({ name: 'confirmation', orderId: order.id });
  };

  const back = () => (step === 0 ? nav.back() : setStep(step - 1));
  const last = step === STEPS.length - 1;

  return (
    <Screen
      back
      title="Checkout"
      footer={
        <>
          <Button label={step === 0 ? 'Back to bag' : 'Back'} kind="ghost" onPress={back} />
          <View style={{ flex: 1 }} />
          <Button label={last ? `Place order · ${moneyExact(totals.total)}` : 'Continue'} onPress={next} />
        </>
      }
    >
      <View style={{ gap: theme.ui.space.inline }}>
        <StepIndicator step={step} count={STEPS.length} />
        <Txt variant="display">{STEPS[step]}</Txt>
      </View>

      {step === 0 ? (
        <Card style={{ gap: theme.ui.space.inset }}>
          {ADDRESS_FIELDS.map((f) => (
            <TextField
              key={f.key}
              label={f.label}
              value={address[f.key]}
              onChangeText={(v) => setAddress((a) => ({ ...a, [f.key]: v }))}
              error={tried && address[f.key].trim() === '' ? `Add your ${f.label.toLowerCase()}.` : undefined}
            />
          ))}
        </Card>
      ) : null}

      {step === 1 ? (
        <Card style={{ gap: theme.ui.space.inset }}>
          <Field ask="pick" label="Delivery speed" options={DELIVERY_OPTIONS} value={delivery} onChange={setDelivery} />
          <Row gap="inline">
            <Icon name="truck" size="sm" color={theme.colors.onSurfaceMuted} />
            <Txt variant="caption" style={{ flex: 1 }}>
              {totals.shipping === 0 ? 'Standard delivery is free on this order.' : `Delivery costs ${moneyExact(totals.shipping)}.`}
            </Txt>
          </Row>
        </Card>
      ) : null}

      {step === 2 ? (
        <View style={{ gap: theme.ui.space.stack }}>
          <Card style={{ gap: theme.ui.space.inset }}>
            <Field ask="pick" label="Pay with" options={PAYMENT_OPTIONS} value={payment} onChange={setPayment} />
          </Card>
          <Banner title="This is a demo shop" body="No card is charged and nothing is shipped." />
        </View>
      ) : null}

      {last ? (
        <View style={{ gap: theme.ui.space.section }}>
          <View style={{ gap: theme.ui.space.stack }}>
            <SectionHeader title="Items" />
            <Card list>
              {bag.map((l, i) => {
                const p = productById(l.productId);
                if (!p) return null;
                return (
                  <ListRow
                    key={l.key}
                    leading={
                      <View style={{ width: theme.ui.leading }}>
                        <ProductArt product={p} colourId={l.colourId} radius={theme.shape.tile} />
                      </View>
                    }
                    title={`${l.qty} × ${p.name}`}
                    subtitle={[colourOf(p, l.colourId).name, l.size].filter(Boolean).join(' · ')}
                    trailing={<Txt style={{ fontVariant: ['tabular-nums'] }}>{moneyExact(p.price * l.qty)}</Txt>}
                    last={i === bag.length - 1}
                  />
                );
              })}
            </Card>
          </View>
          <View style={{ gap: theme.ui.space.stack }}>
            <SectionHeader title="Delivery and payment" />
            <Card list>
              <ListRow leading={<Icon name="parcel" color={theme.colors.brandText} />} title={address.name} subtitle={oneLine(address)} onPress={() => setStep(0)} />
              <ListRow leading={<Icon name="truck" color={theme.colors.brandText} />} title={DELIVERY[delivery].label} subtitle={DELIVERY[delivery].eta} onPress={() => setStep(1)} />
              <ListRow leading={<Icon name="card" color={theme.colors.brandText} />} title={PAYMENT[payment]} onPress={() => setStep(2)} last />
            </Card>
          </View>
          <Card>
            <SumRow label="Subtotal" value={moneyExact(totals.subtotal)} />
            {totals.discount > 0 ? <SumRow label="Promo" value={`−${moneyExact(totals.discount)}`} tone="accent" /> : null}
            <SumRow label="Delivery" value={totals.shipping === 0 ? 'Free' : moneyExact(totals.shipping)} />
            <Divider />
            <SumRow label="Total" value={moneyExact(totals.total)} strong />
          </Card>
        </View>
      ) : null}
    </Screen>
  );
};
