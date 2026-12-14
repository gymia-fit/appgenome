import { useState } from 'react';
import { Image, View } from 'react-native';
import { useProfileModel, useShopModel } from '../../domain/fitness/models';
import type { NotifyTopic } from '../../domain/fitness/types';
import { useApp, useActions } from '../../runtime/app-context';
import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Divider, Page, Row, Tap, Txt } from '../ui/primitives';
import { Icon, IconTile, ListRow, namedIcon, SectionHeader, Skeleton, ScreenTitle } from '../ui/kit';
import { Accordion, Avatar, Badge, Banner, Dialog, Spinner } from '../ui/controls';
import { Field } from '../ui/field';

/* ---------- shop.grid ---------- */

export const ShopGrid = () => {
  const m = useShopModel();
  const act = useActions('shop');
  const theme = useTheme();
  const [paying, setPaying] = useState(false);
  return (
    <Page>
      <ScreenTitle title="Shop" right={m.count > 0 ? <Badge value={m.count} /> : undefined} />
      {m.lastOrder ? (
        <Banner tone="success" title="Order placed" body={`${m.lastOrder.orderId} · €${m.lastOrder.total}. Pick it up at the front desk.`} />
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
        {m.products.map((p) => {
          const qty = m.lines.find((l) => l.productId === p.id)?.qty ?? 0;
          return (
            <Card key={p.id} style={{ width: '48%', flexGrow: 1 }}>
              {/* No product photos in the catalogue: the kind's icon on the brand tint, not a grey box with a word. */}
              <View accessibilityLabel={p.tag} style={{ height: theme.system.size.row2, borderRadius: theme.shape.surface, backgroundColor: theme.colors.brandContainer, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={namedIcon(`product-${p.tag}`)} size="xl" color={theme.colors.brandText} />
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
                    <Txt variant="title" color={theme.colors.brandText}>+</Txt>
                  </Tap>
                </Row>
              </Row>
            </Card>
          );
        })}
      </View>
      {paying ? (
        <Row gap="inline" style={{ justifyContent: 'center', minHeight: theme.system.size.button }}>
          <Spinner label="Placing order" />
          <Txt muted>Placing your order…</Txt>
        </Row>
      ) : m.count > 0 ? (
        <Button
          label={`Checkout · ${m.count} items · €${m.total}`}
          {...act('checkout')}
          onPress={() => {
            setPaying(true);
            void m.checkout().finally(() => setPaying(false));
          }}
        />
      ) : null}
    </Page>
  );
};

/* ---------- profile.settings (required: account deletion + legal) ---------- */

/** Notification topics: any of several, asked as one question. */
const NOTIFY: readonly { value: NotifyTopic; label: string }[] = [
  { value: 'classes', label: 'Class changes and waitlist spots' },
  { value: 'coach', label: 'Messages from my coach' },
  { value: 'challenges', label: 'New challenges' },
];

export const ProfileSettings = () => {
  const m = useProfileModel();
  const act = useActions('profile');
  const theme = useTheme();
  const nav = useNavActions();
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
  const st = m.settings;
  return (
    <Page>
      <Row>
        <Avatar name={m.member.name} size="lg" />
        <View style={{ flex: 1 }}>
          <Txt variant="title">{m.member.name}</Txt>
          <Row gap="tight">
            {logo ? <Image source={logo} style={{ width: theme.ui.icon.md, height: theme.ui.icon.md, borderRadius: theme.ui.space.tight }} accessibilityLabel={`${spec.brand.name} logo`} /> : null}
            <Txt muted>Member since {new Date(m.member.joinedAt).getFullYear()}</Txt>
          </Row>
        </View>
      </Row>
      <SectionHeader title="Reminders" />
      <Card>
        <Field ask="toggle" applies="now" label="Workout reminders" hint="A nudge on the days you usually train" value={st.reminders} onChange={(v) => void m.update({ reminders: v })} />
        {/* Progressive disclosure: the time only matters while reminders are on. */}
        {st.reminders ? (
          <>
            <Divider />
            <Field
              ask="pick"
              label="Reminder time"
              value={st.reminderTime}
              onChange={(v) => void m.update({ reminderTime: v })}
              options={[
                { value: 'morning', label: 'Morning, 7:00' },
                { value: 'midday', label: 'Midday, 12:00' },
                { value: 'evening', label: 'Evening, 18:00' },
              ]}
            />
          </>
        ) : null}
      </Card>
      <SectionHeader title="Notify me about" />
      <Card>
        <Field
          ask="multi"
          label="Notify me about"
          labelHidden
          options={NOTIFY}
          value={NOTIFY.filter((o) => st.notify[o.value]).map((o) => o.value)}
          onChange={(on) => void m.update({ notify: { classes: on.includes('classes'), coach: on.includes('coach'), challenges: on.includes('challenges') } })}
        />
      </Card>
      <SectionHeader title="Privacy and units" />
      <Card>
        <Field ask="toggle" applies="now" label="Share activity with members" value={st.shareActivity} onChange={(v) => void m.update({ shareActivity: v })} />
        <Divider />
        <Field
          ask="pick"
          label="Units"
          value={st.units}
          onChange={(v) => void m.update({ units: v })}
          options={[
            { value: 'kg', label: 'Kilograms' },
            { value: 'lb', label: 'Pounds' },
          ]}
        />
      </Card>
      <SectionHeader title="Display" />
      <Card>
        <Field
          ask="pick"
          label="Appearance"
          value={st.appearance}
          onChange={(v) => void m.update({ appearance: v })}
          options={[
            { value: 'brand', label: 'Default' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Card>
      <Card list>
        <ListRow leading={<IconTile icon="program" />} title="Goal and preferences" subtitle="Weekly goal, styles, reminders" onPress={() => nav.go('welcome')} />
        <ListRow leading={<IconTile icon="info" />} title="Privacy & terms" onPress={() => nav.go('legal')} last />
      </Card>
      <Button label="Delete account" kind="ghost" {...act('delete-account')} onPress={() => setConfirming(true)} />
      {/* Irreversible: a dialog names the consequence, Cancel is the quiet default, the confirm says the verb. */}
      <Dialog
        visible={confirming}
        title="Delete your account?"
        body="Your workouts, posts and settings are removed for good. This cannot be undone."
        confirm="Delete account"
        destructive
        onConfirm={() => { setConfirming(false); void m.deleteAccount(); }}
        onCancel={() => setConfirming(false)}
      />
      <Txt variant="label" style={{ textAlign: 'center' }}>Built with appgenome · {spec.fingerprint}</Txt>
    </Page>
  );
};

export const LegalBasic = () => {
  const { spec } = useApp();
  const name = spec.brand.name;
  return (
    <Page>
      <ScreenTitle title="Privacy & terms" />
      <Accordion
        items={[
          { title: 'What we store', body: `${name} stores your workouts, posts, body measurements and settings, only to run the app for you.` },
          { title: 'Who can see it', body: 'Your coach sees your workouts. Other members see your posts, and your activity only if you share it in Profile.' },
          { title: 'Export your data', body: 'Ask the front desk or write to the gym for a copy of everything we hold about you.' },
          { title: 'Delete your account', body: 'Profile, Delete account removes your data for good. It cannot be undone.' },
        ]}
      />
      <Txt muted>This example app has no policy of its own. A real gym publishes its policy here.</Txt>
    </Page>
  );
};
