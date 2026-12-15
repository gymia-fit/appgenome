/**
 * Screen recipes: the skeleton of the screens most apps are made of, built only
 * from the library. An agent copies the closest one and fills in its data
 * instead of reading every component's reference. Each one compiles against the
 * public API (tests/docs.test.ts) and is written into the skill as
 * reference/recipes.md (npm run skill).
 */
export type Recipe = { id: string; title: string; when: string; code: string };

export const RECIPES: readonly Recipe[] = [
  {
    id: 'summary',
    title: 'Summary (a home or overview tab)',
    when: 'The numbers that matter now, what they are made of, and the latest items.',
    code: `import { Breakdown, Card, ListGroup, ListRow, Page, Row, ScreenTitle, SectionHeader, StatTile } from 'appgenome';

export const Overview = () => (
  <Page>
    <ScreenTitle overline="December" title="Overview" />
    <Row gap="inline">
      <StatTile label="Spent" value="1,240" unit="EUR" caption="of 1,600 planned" />
      <StatTile label="Saved" value="360" unit="EUR" tone="success" delta={40} />
    </Row>
    <Card>
      <SectionHeader title="Where it went" />
      <Breakdown label="Spending by category" items={[{ label: 'Rent', value: 800 }, { label: 'Food', value: 260 }, { label: 'Travel', value: 180 }]} />
    </Card>
    <ListGroup title="Latest">
      <ListRow title="Market Hall" subtitle="Food · Joint account" />
      <ListRow title="Salary" subtitle="Income · Main account" last />
    </ListGroup>
  </Page>
);`,
  },
  {
    id: 'filtered-list',
    title: 'Filtered list (activity, catalogue, inbox)',
    when: 'Many items of one kind and one way to narrow them. Long lists use List (virtualised).',
    code: `import { useState } from 'react';
import { FilterBar, List, ListRow, Page, ScreenTitle } from 'appgenome';

type Item = { id: string; title: string; detail: string; kind: string };
const ITEMS: Item[] = [{ id: '1', title: 'Market Hall', detail: 'Food · Joint account', kind: 'food' }];
const KINDS = [{ value: 'all', label: 'All' }, { value: 'food', label: 'Food' }, { value: 'travel', label: 'Travel' }, { value: 'rent', label: 'Rent' }, { value: 'fun', label: 'Fun' }, { value: 'health', label: 'Health' }];

export const Activity = () => {
  const [kind, setKind] = useState('all');
  const shown = ITEMS.filter((i) => kind === 'all' || i.kind === kind);
  return (
    <Page padded={false}>
      <List
        data={shown}
        keyOf={(i) => i.id}
        header={<><ScreenTitle title="Activity" /><FilterBar label="Category" options={KINDS} value={kind} onChange={setKind} /></>}
        renderItem={(i) => <ListRow title={i.title} subtitle={i.detail} />}
      />
    </Page>
  );
};`,
  },
  {
    id: 'meters',
    title: 'Things against a limit (budgets, quotas, goals)',
    when: 'Each item has an amount and a limit; the state (left, nearly, over, met) is the point of the screen.',
    code: `import { Card, IconTile, Meter, Page, ScreenTitle } from 'appgenome';

const BUDGETS = [{ id: 'food', label: 'Food', spent: 309.5, limit: 300 }, { id: 'fun', label: 'Fun', spent: 48.99, limit: 50 }];
const eur = (n: number) => \`€\${n.toFixed(2)}\`;

export const Budgets = () => (
  <Page>
    <ScreenTitle title="Budgets" />
    {BUDGETS.map((b) => (
      <Card key={b.id} status={b.spent > b.limit ? 'danger' : undefined}>
        <Meter label={b.label} value={b.spent} max={b.limit} format={eur} leading={<IconTile icon="bag" />} />
      </Card>
    ))}
  </Page>
);`,
  },
  {
    id: 'entities',
    title: 'Entities with a figure each (accounts, members, devices)',
    when: 'A short list of named things, each with its own number; the total on top.',
    code: `import { IconTile, ListGroup, ListRow, Page, Price, ScreenTitle, StatTile } from 'appgenome';

const ACCOUNTS = [{ id: 'main', name: 'Main account', kind: 'Current', balance: 2140.5 }, { id: 'save', name: 'Rainy day', kind: 'Savings', balance: 5200 }];

export const Accounts = () => (
  <Page>
    <ScreenTitle title="Accounts" />
    <StatTile label="Total" value="7,340.50" unit="EUR" caption={\`\${ACCOUNTS.length} accounts\`} flex={false} />
    <ListGroup>
      {ACCOUNTS.map((a, i) => (
        <ListRow key={a.id} leading={<IconTile icon="card" />} title={a.name} subtitle={a.kind} trailing={<Price amount={a.balance} currency="EUR" exact />} last={i === ACCOUNTS.length - 1} />
      ))}
    </ListGroup>
  </Page>
);`,
  },
  {
    id: 'settings',
    title: 'Settings',
    when: 'Choices the person makes once. Ask with Field; the brand picks the control.',
    code: `import { useState } from 'react';
import { Card, Field, Page, ScreenTitle } from 'appgenome';

export const Settings = () => {
  const [alerts, setAlerts] = useState(true);
  const [currency, setCurrency] = useState('EUR');
  return (
    <Page>
      <ScreenTitle title="Settings" />
      <Card>
        <Field ask="toggle" label="Budget alerts" hint="When a budget is nearly spent" value={alerts} onChange={setAlerts} />
        <Field ask="pick" label="Currency" options={[{ value: 'EUR', label: 'Euro' }, { value: 'USD', label: 'Dollar' }]} value={currency} onChange={setCurrency} />
      </Card>
    </Page>
  );
};`,
  },
  {
    id: 'form-sheet',
    title: 'Add or edit in a sheet',
    when: 'Creating or changing one item without leaving the screen. One primary button.',
    code: `import { useState } from 'react';
import { Button, Sheet, TextField } from 'appgenome';

export const AddItem = ({ visible, onClose, onSave }: { visible: boolean; onClose: () => void; onSave: (name: string, amount: number) => void }) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  return (
    <Sheet visible={visible} title="New item" onClose={onClose}>
      <TextField label="Name" value={name} onChangeText={setName} />
      <TextField label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" unit="EUR" />
      <Button label="Save" disabled={!name || !amount} onPress={() => onSave(name, Number(amount))} />
    </Sheet>
  );
};`,
  },
  {
    id: 'empty',
    title: 'Nothing yet',
    when: 'A list with no items: say what goes here and offer the one action that adds the first.',
    code: `import { EmptyState, Page } from 'appgenome';

export const NoBudgets = ({ onAdd }: { onAdd: () => void }) => (
  <Page>
    <EmptyState icon="flag" title="No budgets yet" body="Set a monthly limit for a category to see how much is left." action="Add a budget" onAction={onAdd} />
  </Page>
);`,
  },
  {
    id: 'app',
    title: 'The app shell',
    when: 'Tabs and at most one main action; AppNav makes it a tab bar, an M3 bar or a side menu by platform.',
    code: `import { useState } from 'react';
import { AppgenomeProvider, AppNav, createBrand, Txt } from 'appgenome';

const brand = createBrand({ name: 'Penny', primary: '#0f8b8d' });
const TABS = [{ id: 'home', label: 'Home', icon: 'home' }, { id: 'activity', label: 'Activity', icon: 'list' }] as const;

export default function App() {
  const [tab, setTab] = useState<string | null>('home');
  return (
    <AppgenomeProvider brand={brand}>
      <AppNav tabs={TABS} current={tab} onPick={setTab}>
        <Txt>{tab}</Txt>
      </AppNav>
    </AppgenomeProvider>
  );
}`,
  },
  {
    id: 'promo',
    title: 'Store screenshots and social posts',
    when: 'Promo images in the brand: PromoFrame has the platform\'s exact size and safe zone, PromoTitle one short line, PromoDevice a real screen in a phone. Export with scripts/export-promo.ts.',
    code: `import { AppgenomeProvider, createBrand, Page, PromoDevice, PromoFrame, PromoTitle, Txt, type PromoFormat } from 'appgenome';

const brand = createBrand({ name: 'Fern', primary: '#2f6f4f' });
// Stands in for your app's real screen.
const HomeScreen = () => <Page><Txt variant="title">Today</Txt></Page>;

// One route (?promo) draws every image; the exporter saves each frame.
const SHOTS: { format: PromoFormat; platform: 'ios' | 'android' }[] = [
  { format: 'app-store', platform: 'ios' },
  { format: 'play-store', platform: 'android' },
  { format: 'tiktok', platform: 'ios' },
];

export const Promo = () => (
  <>
    {SHOTS.map(({ format, platform }) => (
      <AppgenomeProvider key={format} brand={brand} platform={platform}>
        <PromoFrame format={format} label="Your plants, watered on time">
          <PromoTitle title="Never miss a watering" sub="Reminders for every plant" />
          <PromoDevice><HomeScreen /></PromoDevice>
        </PromoFrame>
      </AppgenomeProvider>
    ))}
  </>
);`,
  },
];
