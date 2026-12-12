import { useState } from 'react';
import { Image, Switch, View } from 'react-native';
import { useProfileModel, useShopModel } from '../../domain/fitness/models';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Chip, Divider, Page, Row, Tap, Txt } from '../ui/primitives';
import { Icon, Skeleton, ScreenTitle } from '../ui/kit';

/* ---------- shop.grid ---------- */

export const ShopGrid = () => {
  const m = useShopModel();
  const theme = useTheme();
  return (
    <Page>
      <ScreenTitle title="Shop" />
      {m.lastOrder ? (
        <Card tone="soft">
          <Txt variant="title">Order placed</Txt>
          <Txt muted>{m.lastOrder.orderId} · €{m.lastOrder.total}</Txt>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
        {m.products.map((p) => {
          const qty = m.lines.find((l) => l.productId === p.id)?.qty ?? 0;
          return (
            <Card key={p.id} style={{ width: '48%', flexGrow: 1 }}>
              {/* No product photos in the catalogue: the kind's icon on the brand tint, not a grey box with a word. */}
              <View accessibilityLabel={p.tag} style={{ height: theme.system.size.row2, borderRadius: theme.shape.surface, backgroundColor: theme.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={`product-${p.tag}`} size="xl" color={theme.colors.accentText} />
              </View>
              <Txt numberOfLines={2}>{p.name}</Txt>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt variant="title">€{p.price}</Txt>
                <Row gap="inline">
                  {qty > 0 ? (
                    <Tap label={`Remove ${p.name}`} onPress={() => m.remove(p.id)}>
                      <Txt variant="title">−</Txt>
                    </Tap>
                  ) : null}
                  {qty > 0 ? <Txt>{qty}</Txt> : null}
                  <Tap label={`Add ${p.name}`} onPress={() => m.add(p.id)}>
                    <Txt variant="title" color={theme.colors.accentText}>+</Txt>
                  </Tap>
                </Row>
              </Row>
            </Card>
          );
        })}
      </View>
      {m.count > 0 ? <Button label={`Checkout · ${m.count} items · €${m.total}`} onPress={() => void m.checkout()} /> : null}
    </Page>
  );
};

/* ---------- profile.settings (required: account deletion + legal) ---------- */

export const ProfileSettings = () => {
  const m = useProfileModel();
  const theme = useTheme();
  const nav = useNav();
  const { spec, logo } = useApp();
  const [confirming, setConfirming] = useState(false);
  if (!m.member || !m.settings) return <Skeleton blocks={['card', 'card', 'card']} />;
  if (m.accountDeleted) {
    return (
      <Page>
        <Txt variant="display">Account deleted</Txt>
        <Txt muted>Your data has been removed. You can close the app.</Txt>
      </Page>
    );
  }
  const toggle = (label: string, value: boolean, onChange: (v: boolean) => void) => (
    <Row style={{ justifyContent: 'space-between' }}>
      <Txt>{label}</Txt>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: theme.colors.accent, false: theme.colors.surfaceAlt }}
        thumbColor={theme.colors.surface}
      />
    </Row>
  );
  return (
    <Page>
      <Row>
        <Image source={logo} style={{ width: theme.ui.avatar.md, height: theme.ui.avatar.md, borderRadius: theme.shape.tile }} accessibilityLabel={`${spec.brand.name} logo`} />
        <View style={{ flex: 1 }}>
          <Txt variant="title">{m.member.name}</Txt>
          <Txt muted>Member of {spec.brand.name} since {new Date(m.member.joinedAt).getFullYear()}</Txt>
        </View>
      </Row>
      <Card>
        {toggle('Workout reminders', m.settings.reminders, (v) => void m.update({ reminders: v }))}
        <Divider />
        {toggle('Share activity with members', m.settings.shareActivity, (v) => void m.update({ shareActivity: v }))}
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt>Units</Txt>
          <Row gap="inline">
            <Chip label="kg" active={m.settings.units === 'kg'} onPress={() => void m.update({ units: 'kg' })} />
            <Chip label="lb" active={m.settings.units === 'lb'} onPress={() => void m.update({ units: 'lb' })} />
          </Row>
        </Row>
      </Card>
      <Card onPress={() => nav.go('legal')} accessibilityLabel="Privacy and terms">
        <Txt>Privacy & terms</Txt>
      </Card>
      {confirming ? (
        <Card>
          <Txt>Delete your account and all your data? This cannot be undone.</Txt>
          <Row gap="inline">
            <Button label="Cancel" kind="secondary" onPress={() => setConfirming(false)} style={{ flex: 1 }} />
            <Button label="Delete" onPress={() => void m.deleteAccount()} style={{ flex: 1, backgroundColor: theme.colors.danger }} />
          </Row>
        </Card>
      ) : (
        <Button label="Delete account" kind="ghost" onPress={() => setConfirming(true)} />
      )}
      <Txt variant="label" style={{ textAlign: 'center' }}>Built with appgenome · {spec.fingerprint}</Txt>
    </Page>
  );
};

export const LegalBasic = () => {
  const { spec } = useApp();
  return (
    <Page>
      <ScreenTitle title="Privacy & terms" />
      <Txt>{spec.brand.name} stores your workouts, posts and settings to run the app. You can export or delete them at any time from Profile.</Txt>
      <Txt muted>This is placeholder text for the example app. A real gym publishes its own policy here.</Txt>
    </Page>
  );
};
