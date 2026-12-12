import { componentBeauty } from '../engine/anatomy';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { COMPONENTS, componentCode } from '../engine/components';
import { useApp } from '../runtime/app-context';
import { useTheme } from '../runtime/theme';
import { Accordion, Avatar, Badge, Banner, Checkbox, Dialog, EmptyState, RadioGroup, SearchField, Segmented, Sheet, Slider, Snackbar, Spinner, Switch, Tabs, TextField } from './ui/controls';
import { DateTile, IconButton, IconTile, ListRow, PhotoHero, SectionHeader } from './ui/kit';
import { Button, Card, Chip, Divider, Page, ProgressLine, Row, Txt } from './ui/primitives';
import { Shelf, StatTile, StepIndicator, Timeline, WeekStrip } from './ui/blocks';

/**
 * Every component of the app's genome on one page, in this brand. The heading
 * of each shows its code and genes, so a shuffle visibly restyles all of them
 * and the codes show which ones changed (and which parents changed with them).
 */
const Spec = ({ id, children }: { id: string; children: ReactNode }) => {
  const theme = useTheme();
  const def = COMPONENTS.find((c) => c.id === id);
  const beauty = componentBeauty(theme.system)[id];
  const genes = Object.entries(theme.genes[id] ?? {})
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ');
  return (
    <View style={{ gap: theme.ui.space.stack }}>
      <View>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="headline">{def?.label ?? id}</Txt>
          <Txt variant="micro" style={{ fontVariant: ['tabular-nums'] }}>{componentCode(theme.genes, id)}</Txt>
        </Row>
        <Txt variant="caption">
          {genes}
          {def && def.uses.length > 0 ? ` · uses ${def.uses.join(', ')}` : ''}
          {beauty !== undefined ? ` · proportions ${Math.round(beauty * 100)}%` : ''}
        </Txt>
      </View>
      {children}
    </View>
  );
};

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((weekday, i) => ({ key: String(i), weekday, day: String(8 + i), count: [1, 0, 2, 0, 1, 0, 0][i]!, today: i === 3 }));

const Level = ({ title, children }: { title: string; children: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.ui.space.section }}>
      <SectionHeader title={title} />
      {children}
    </View>
  );
};

export const ComponentGallery = () => {
  const theme = useTheme();
  const { spec, photo } = useApp();
  const [on, setOn] = useState(true);
  const [box, setBox] = useState(true);
  const [radio, setRadio] = useState<'a' | 'b'>('a');
  const [seg, setSeg] = useState<'day' | 'week' | 'month'>('week');
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const [effort, setEffort] = useState(6);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);
  return (
    <View style={{ flex: 1 }}>
      <Page>
        <View>
          <Txt variant="label">{spec.brand.name}</Txt>
          <Txt variant="display">Components</Txt>
          <Txt muted>{COMPONENTS.length} components, each drawn from this app's genome. Shuffle to see every one change within the rules.</Txt>
        </View>

        <Level title="Atoms">
          <Spec id="button">
            <Button label="Primary action" onPress={() => undefined} />
            <Row gap="inline">
              <Button label="Secondary" kind="secondary" onPress={() => undefined} style={{ flex: 1 }} />
              <Button label="Ghost" kind="ghost" onPress={() => undefined} style={{ flex: 1 }} />
            </Row>
          </Spec>
          <Spec id="chip">
            <Row gap="inline" style={{ flexWrap: 'wrap' }}>
              <Chip label="Selected" active onPress={() => undefined} />
              <Chip label="Strength" onPress={() => undefined} />
              <Chip label="Mobility" onPress={() => undefined} />
            </Row>
          </Spec>
          <Spec id="icon-tile">
            <Row gap="inline">
              <IconTile icon="train" />
              <IconTile icon="classes" />
              <IconTile icon="nutrition" />
              <IconButton icon="menu" label="Menu" tone="filled" onPress={() => undefined} />
            </Row>
          </Spec>
          <Spec id="switch">
            <Card>
              <Switch label="Workout reminders" hint="On the days you usually train" value={on} onChange={setOn} />
            </Card>
          </Spec>
          <Spec id="checkbox">
            <Card>
              <Checkbox label="Class changes" checked={box} onChange={setBox} />
              <Checkbox label="New challenges" checked={!box} onChange={(v) => setBox(!v)} />
            </Card>
          </Spec>
          <Spec id="radio">
            <Card>
              <RadioGroup label="Reminder time" value={radio} onChange={setRadio} options={[{ value: 'a', label: 'Morning' }, { value: 'b', label: 'Evening' }]} />
            </Card>
          </Spec>
          <Spec id="slider">
            <Slider label="Effort" value={effort} min={1} max={10} onChange={setEffort} format={(v) => `${v}/10`} />
          </Spec>
          <Spec id="progress">
            <ProgressLine value={effort / 10} />
          </Spec>
          <Spec id="spinner">
            <Row gap="inline">
              <Spinner />
              <Txt muted>Saving…</Txt>
            </Row>
          </Spec>
          <Spec id="text-field">
            <TextField label="Your name" value={text} onChangeText={setText} placeholder="Alex" />
            <TextField label="Email" value="alex@" onChangeText={() => undefined} error="Add the part after @" />
          </Spec>
          <Spec id="badge">
            <Row gap="inline">
              <Badge value={3} />
              <Badge value="New" />
              <Badge value={12} tone="neutral" />
              <Badge />
            </Row>
          </Spec>
          <Spec id="avatar">
            <Row gap="inline">
              <Avatar name="Alex Rivera" size="lg" />
              <Avatar name="Marta" />
              <Avatar name="Dario Conti" size="sm" />
            </Row>
          </Spec>
          <Spec id="divider">
            <Card>
              <Txt>Above</Txt>
              <Divider />
              <Txt>Below</Txt>
            </Card>
          </Spec>
          <Spec id="step-indicator">
            <StepIndicator step={1} count={4} />
          </Spec>
          <Spec id="text">
            <SectionHeader title="Section label" />
          </Spec>
          <Spec id="surface">
            <Card>
              <Txt>A card on the page</Txt>
            </Card>
          </Spec>
        </Level>

        <Level title="Molecules">
          <Spec id="card">
            <Card>
              <Txt variant="label">This week</Txt>
              <Txt variant="number">4</Txt>
              <Txt muted>sessions, 2 to go</Txt>
            </Card>
          </Spec>
          <Spec id="list-row">
            <Card style={{ padding: 0, gap: 0 }}>
              <ListRow leading={<IconTile icon="classes" />} title="Classes" subtitle="3 this week" onPress={() => undefined} />
              <ListRow leading={<IconTile icon="coach" />} title="Coach" subtitle="1 new message" trailing={<Badge value={1} />} onPress={() => undefined} last />
            </Card>
          </Spec>
          <Spec id="date-tile">
            <Row gap="inline">
              <DateTile iso={new Date().toISOString()} />
              <Txt>Vinyasa 60 · 18:30</Txt>
            </Row>
          </Spec>
          <Spec id="section-header">
            <SectionHeader title="Upcoming" action="See all" onAction={() => undefined} />
          </Spec>
          <Spec id="segmented">
            <Segmented label="Range" value={seg} onChange={setSeg} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
          </Spec>
          <Spec id="search">
            <SearchField label="Search workouts" value={query} onChangeText={setQuery} />
          </Spec>
          <Spec id="tabs">
            <Tabs label="Posts" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All', count: 24 }, { value: 'mine', label: 'Mine', count: 3 }]} />
          </Spec>
          <Spec id="banner">
            <Banner title="Check-ins move to Fridays" body="Body check-ins now run Friday mornings." action="Got it" onAction={() => undefined} />
            <Banner tone="success" title="Order placed" body="Pick it up at the front desk." />
          </Spec>
          <Spec id="snackbar">
            <Button label="Show snackbar" kind="secondary" onPress={() => setSnack('Booked Vinyasa 60, 18:30')} />
          </Spec>
          <Spec id="accordion">
            <Accordion items={[{ title: 'What we store', body: 'Workouts, posts and settings, only to run the app.' }, { title: 'Who can see it', body: 'Your coach, and members if you share.' }]} />
          </Spec>
          <Spec id="stat-tile">
            <Row gap="inline">
              <StatTile label="Sessions" value={42} delta={3} series={[2, 3, 2, 4, 3, 5]} />
              <StatTile label="Weight" value={81.4} unit="kg" delta={-0.6} better="down" series={[83, 82.6, 82.1, 81.4]} />
            </Row>
          </Spec>
          <Spec id="week-strip">
            <WeekStrip days={WEEK} />
          </Spec>
          <Spec id="timeline">
            <Timeline items={[{ key: 'a', time: '07:00', title: 'Mobility', detail: '20 min', done: true }, { key: 'b', time: '12:30', title: 'Lunch', detail: '55 g protein', done: true }, { key: 'c', time: '18:00', title: 'Heavy Pull', detail: '50 min' }]} />
          </Spec>
          <Spec id="empty-state">
            <Card>
              <EmptyState icon="search" title="No workouts match" body="Try another word or filter." action="Show all" onAction={() => undefined} />
            </Card>
          </Spec>
        </Level>

        <Level title="Organisms">
          <Spec id="photo-hero">
            <PhotoHero photo={photo} eyebrow="Today" title="Upper body" meta="45 min" cta="Start" onPress={() => undefined} />
          </Spec>
          <Spec id="shelf">
            <Shelf items={['Iron Cycle', 'Soft Strength', 'Engine Builder']} keyOf={(x) => x} render={(x, size) => (
              <Card tone="alt" style={{ minHeight: size.height, justifyContent: 'space-between' }}>
                <IconTile icon="program" />
                <Txt variant="headline">{x}</Txt>
              </Card>
            )} />
          </Spec>
          <Spec id="sheet">
            <Button label="Open sheet" kind="secondary" onPress={() => setSheet(true)} />
          </Spec>
          <Spec id="dialog">
            <Button label="Open dialog" kind="secondary" onPress={() => setDialog(true)} />
          </Spec>
          <Spec id="tab-bar">
            <Txt muted>Switch back to the app view to see this app's navigation built from it.</Txt>
          </Spec>
          <Spec id="top-bar">
            <Txt muted>The bar at the top of every screen in the app view.</Txt>
          </Spec>
        </Level>
        <View style={{ height: theme.ui.space.section }} />
      </Page>
      <Snackbar message={snack} action="Undo" onAction={() => undefined} onDismiss={() => setSnack(null)} />
      <Sheet visible={sheet} title="Filter" onClose={() => setSheet(false)}>
        <Segmented label="Range" value={seg} onChange={setSeg} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
        <Button label="Apply" onPress={() => setSheet(false)} />
      </Sheet>
      <Dialog
        visible={dialog}
        title="End this workout?"
        body="3 logged sets will not be saved."
        confirm="End workout"
        cancel="Keep going"
        destructive
        onConfirm={() => setDialog(false)}
        onCancel={() => setDialog(false)}
      />
    </View>
  );
};
