import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useApp } from '../runtime/app-context';
import { Brandmark, TabBar, TopBar } from './nav/shared';
import { SideNav } from './ui/sidenav';
import { Shelf, StatTile, StepIndicator, Timeline, WeekStrip } from './ui/blocks';
import { Accordion, Avatar, Badge, Banner, Checkbox, Dialog, EmptyState, RadioGroup, SearchField, Segmented, Sheet, Slider, Snackbar, Spinner, Switch, Tabs, TextField } from './ui/controls';
import { ActionSheet, AvatarGroup, Calendar, ChipGroup, Fab, Link, NumberStepper, NumberTicker, OtpInput, Rating, Select } from './ui/extended';
import { DateTile, IconButton, IconTile, ListGroup, ListRow, PhotoHero, SectionHeader, Skeleton } from './ui/kit';
import { LineChart, Ring } from './ui/charts';
import { useTheme } from '../runtime/theme';
import { Button, Card, Chip, Divider, ProgressLine, Row, Txt } from './ui/primitives';

/**
 * One live demo per genome component, in whatever theme surrounds it. The
 * in-app gallery and the UI library page both render these, so a component
 * looks the same in both and every demo is interactive (toggles toggle,
 * sheets open), which is what shows its motion.
 */

const noop = () => undefined;
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((weekday, i) => ({ key: String(i), weekday, day: String(8 + i), count: [1, 0, 2, 0, 1, 0, 0][i]!, today: i === 3 }));
const RANGE = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] as const;

const RatingDemo = () => {
  const [v, setV] = useState(4);
  return <Rating label="Rate this class" value={v} onChange={setV} />;
};
const TickerDemo = () => {
  const [total, setTotal] = useState(1240);
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <NumberTicker value={total} format={(v) => `${Math.round(v).toLocaleString('en')} kg`} />
      <Button label="Log a set" kind="secondary" onPress={() => setTotal((t) => t + 400)} />
    </Row>
  );
};
const StepperDemo = () => {
  const [kg, setKg] = useState(60);
  const [reps, setReps] = useState(8);
  return (
    <Row>
      <NumberStepper label="Weight" unit="kg" value={kg} step={2.5} onChange={setKg} />
      <NumberStepper label="Reps" value={reps} min={1} max={30} onChange={setReps} />
    </Row>
  );
};
const OtpDemo = () => {
  const [code, setCode] = useState('482');
  return <OtpInput label="Code from the text message" value={code} onChange={setCode} />;
};
const GOALS = [{ value: 'strength', label: 'Get stronger' }, { value: 'fat', label: 'Lose fat' }, { value: 'move', label: 'Move better' }] as const;
const SelectDemo = () => {
  const [goal, setGoal] = useState<(typeof GOALS)[number]['value'] | null>('strength');
  return <Select label="Main goal" value={goal} options={GOALS} onChange={setGoal} />;
};
const KINDS = [{ value: 'strength', label: 'Strength' }, { value: 'cardio', label: 'Cardio' }, { value: 'yoga', label: 'Yoga' }, { value: 'hiit', label: 'HIIT' }] as const;
const ChipGroupDemo = () => {
  const [on, setOn] = useState<(typeof KINDS)[number]['value'][]>(['strength', 'yoga']);
  return <ChipGroup label="Class types" value={on} options={KINDS} onChange={setOn} />;
};
const CalendarDemo = () => {
  const [day, setDay] = useState<string | null>('2026-12-16');
  return (
    <Card>
      <Calendar value={day} onChange={setDay} marks={['2026-12-14', '2026-12-16', '2026-12-19']} month="2026-12-01" />
    </Card>
  );
};
const ActionSheetDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Workout options" kind="secondary" onPress={() => setOpen(true)} />
      <ActionSheet
        visible={open}
        title="Leg day"
        onClose={() => setOpen(false)}
        actions={[
          { label: 'Edit', icon: 'edit', onPress: noop },
          { label: 'Share', icon: 'share', onPress: noop },
          { label: 'Delete', icon: 'delete', destructive: true, onPress: noop },
        ]}
      />
    </>
  );
};

const SwitchDemo = () => {
  const [on, setOn] = useState(true);
  return (
    <Card>
      <Switch label="Workout reminders" hint="On the days you usually train" value={on} onChange={setOn} />
    </Card>
  );
};
const CheckboxDemo = () => {
  const [box, setBox] = useState(true);
  return (
    <Card>
      <Checkbox label="Class changes" checked={box} onChange={setBox} />
      <Checkbox label="New challenges" checked={!box} onChange={(v) => setBox(!v)} />
    </Card>
  );
};
const RadioDemo = () => {
  const [v, setV] = useState<'a' | 'b'>('a');
  return (
    <Card>
      <RadioGroup label="Reminder time" value={v} onChange={setV} options={[{ value: 'a', label: 'Morning' }, { value: 'b', label: 'Evening' }]} />
    </Card>
  );
};
const SliderDemo = ({ withBar }: { withBar?: boolean }) => {
  const [effort, setEffort] = useState(6);
  return (
    <View>
      <Slider label="Effort" value={effort} min={1} max={10} onChange={setEffort} format={(v) => `${v}/10`} />
      {withBar ? <ProgressLine value={effort / 10} /> : null}
    </View>
  );
};
const TextFieldDemo = () => {
  const [text, setText] = useState('');
  return (
    <>
      <TextField label="Your name" value={text} onChangeText={setText} placeholder="Alex" />
      <TextField label="Email" value="alex@" onChangeText={noop} error="Add the part after @" />
    </>
  );
};
const SegmentedDemo = () => {
  const [seg, setSeg] = useState<'day' | 'week' | 'month'>('week');
  return <Segmented label="Range" value={seg} onChange={setSeg} options={RANGE} />;
};
const SearchDemo = () => {
  const [q, setQ] = useState('');
  return <SearchField label="Search workouts" value={q} onChangeText={setQ} />;
};
const TabsDemo = () => {
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  return <Tabs label="Posts" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All', count: 24 }, { value: 'mine', label: 'Mine', count: 3 }]} />;
};
const SnackbarDemo = () => {
  const [snack, setSnack] = useState<string | null>(null);
  return (
    <View>
      <Button label="Show snackbar" kind="secondary" onPress={() => setSnack('Booked Vinyasa 60, 18:30')} />
      <Snackbar message={snack} action="Undo" onAction={noop} onDismiss={() => setSnack(null)} tone="success" />
    </View>
  );
};
const SkeletonDemo = () => {
  const theme = useTheme();
  return (
    <View style={{ height: theme.ui.layout.phone / 2 }}>
      <Skeleton blocks={['row', 'card']} />
    </View>
  );
};
const SheetDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Open sheet" kind="secondary" onPress={() => setOpen(true)} />
      <Sheet visible={open} title="Filter" onClose={() => setOpen(false)}>
        <SegmentedDemo />
        <Button label="Apply" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
};
const DialogDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Open dialog" kind="secondary" onPress={() => setOpen(true)} />
      <Dialog
        visible={open}
        title="End this workout?"
        body="3 logged sets will not be saved."
        confirm="End workout"
        cancel="Keep going"
        destructive
        onConfirm={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      />
    </>
  );
};
const SideNavDemo = () => {
  const [page, setPage] = useState('install');
  return (
    <SideNav
      label="Docs"
      value={page}
      onChange={setPage}
      groups={[
        { title: 'Start here', items: [{ id: 'intro', label: 'Introduction' }, { id: 'install', label: 'Installation' }] },
        { title: 'Components', items: [{ id: 'button', label: 'Button' }, { id: 'tabs', label: 'Tabs' }] },
      ]}
    />
  );
};

const TabBarDemo = () => {
  const [active, setActive] = useState('home');
  const items = (
    [
      { id: 'home', label: 'Home' },
      { id: 'train', label: 'Train' },
      { id: 'progress', label: 'Progress' },
      { id: 'profile', label: 'Profile' },
    ] as const
  ).map((x) => ({ ...x, icon: x.id, active: active === x.id, onPress: () => setActive(x.id) }));
  return <TabBar items={items} />;
};
const HeroDemo = () => {
  const { photo } = useApp();
  return <PhotoHero photo={photo} eyebrow="Today" title="Upper body" meta="45 min" cta="Start" onPress={noop} />;
};

const ChipDemo = () => {
  const [on, setOn] = useState('Selected');
  return (
    <Row gap="inline" style={{ flexWrap: 'wrap' }}>
      {['Selected', 'Strength', 'Mobility'].map((x) => (
        <Chip key={x} label={x} active={on === x} onPress={() => setOn(x)} />
      ))}
    </Row>
  );
};

const PREVIEWS: Readonly<Record<string, () => ReactNode>> = {
  button: () => (
    <>
      <Button label="Primary action" onPress={noop} />
      <Row gap="inline">
        <Button label="Secondary" kind="secondary" onPress={noop} style={{ flex: 1 }} />
        <Button label="Ghost" kind="ghost" onPress={noop} style={{ flex: 1 }} />
      </Row>
    </>
  ),
  chip: () => <ChipDemo />,
  'icon-tile': () => (
    <Row gap="inline">
      <IconTile icon="train" />
      <IconTile icon="classes" />
      <IconTile icon="nutrition" />
      <IconButton icon="menu" label="Menu" tone="filled" onPress={noop} />
    </Row>
  ),
  switch: () => <SwitchDemo />,
  checkbox: () => <CheckboxDemo />,
  radio: () => <RadioDemo />,
  slider: () => <SliderDemo />,
  progress: () => <SliderDemo withBar />,
  spinner: () => (
    <Row gap="inline">
      <Spinner />
      <Txt muted>Saving…</Txt>
    </Row>
  ),
  'text-field': () => <TextFieldDemo />,
  badge: () => (
    <Row gap="inline">
      <Badge value={3} />
      <Badge value="New" />
      <Badge value={12} tone="neutral" />
      <Badge />
    </Row>
  ),
  avatar: () => (
    <Row gap="inline">
      <Avatar name="Alex Rivera" size="lg" />
      <Avatar name="Marta" />
      <Avatar name="Dario Conti" size="sm" />
    </Row>
  ),
  divider: () => (
    <Card>
      <Txt>Above</Txt>
      <Divider />
      <Txt>Below</Txt>
    </Card>
  ),
  'step-indicator': () => <StepIndicator step={1} count={4} />,
  text: () => (
    <View>
      <SectionHeader title="Section label" />
      <Txt variant="display">Display</Txt>
      <Txt variant="title">Title</Txt>
      <Txt>Body text reads at the size members chose.</Txt>
      <Txt variant="caption">Caption</Txt>
    </View>
  ),
  surface: () => (
    <Card>
      <Txt>A card on the page</Txt>
    </Card>
  ),
  card: () => (
    <Card onPress={noop} accessibilityLabel="This week">
      <Txt variant="label">This week</Txt>
      <Txt variant="number">4</Txt>
      <Txt muted>sessions, 2 to go</Txt>
    </Card>
  ),
  'list-row': () => (
    <ListGroup title="This week">
      <ListRow leading={<IconTile icon="classes" />} title="Classes" subtitle="3 this week" onPress={noop} />
      <ListRow leading={<IconTile icon="coach" />} title="Coach" subtitle="1 new message" trailing={<Badge value={1} />} onPress={noop} last />
    </ListGroup>
  ),
  skeleton: () => <SkeletonDemo />,
  chart: () => (
    <Row gap="inline">
      <Ring value={0.7} label="70%" />
      <View style={{ flex: 1 }}>
        <LineChart values={[3, 4, 3, 5, 6, 5, 7]} accessibilityLabel="Sessions per week, up from 3 to 7" />
      </View>
    </Row>
  ),
  'date-tile': () => (
    <Row gap="inline">
      <DateTile iso={new Date().toISOString()} />
      <Txt>Vinyasa 60 · 18:30</Txt>
    </Row>
  ),
  'section-header': () => <SectionHeader title="Upcoming" action="See all" onAction={noop} />,
  segmented: () => <SegmentedDemo />,
  search: () => <SearchDemo />,
  tabs: () => <TabsDemo />,
  banner: () => (
    <>
      <Banner title="Check-ins move to Fridays" body="Body check-ins now run Friday mornings." action="Got it" onAction={noop} />
      <Banner tone="success" title="Order placed" body="Pick it up at the front desk." />
    </>
  ),
  snackbar: () => <SnackbarDemo />,
  accordion: () => <Accordion items={[{ title: 'What we store', body: 'Workouts, posts and settings, only to run the app.' }, { title: 'Who can see it', body: 'Your coach, and members if you share.' }]} />,
  'stat-tile': () => (
    <Row gap="inline">
      <StatTile label="Sessions" value={42} delta={3} series={[2, 3, 2, 4, 3, 5]} />
      <StatTile label="Weight" value={81.4} unit="kg" delta={-0.6} better="down" series={[83, 82.6, 82.1, 81.4]} />
    </Row>
  ),
  'week-strip': () => <WeekStrip days={WEEK} />,
  timeline: () => (
    <Timeline
      items={[
        { key: 'a', time: '07:00', title: 'Mobility', detail: '20 min', done: true },
        { key: 'b', time: '12:30', title: 'Lunch', detail: '55 g protein', done: true },
        { key: 'c', time: '18:00', title: 'Heavy Pull', detail: '50 min' },
      ]}
    />
  ),
  'empty-state': () => (
    <Card>
      <EmptyState icon="search" title="No workouts match" body="Try another word or filter." action="Show all" onAction={noop} />
    </Card>
  ),
  'photo-hero': () => <HeroDemo />,
  shelf: () => (
    <Shelf
      items={['Iron Cycle', 'Soft Strength', 'Engine Builder']}
      keyOf={(x) => x}
      render={(x, size) => (
        <Card tone="alt" style={{ minHeight: size.height, justifyContent: 'space-between' }}>
          <IconTile icon="program" />
          <Txt variant="headline">{x}</Txt>
        </Card>
      )}
    />
  ),
  fab: () => <Fab icon="plus" label="Log a workout" onPress={noop} />,
  link: () => <Link onPress={noop}>See the class rules</Link>,
  rating: () => <RatingDemo />,
  'number-ticker': () => <TickerDemo />,
  'number-stepper': () => <StepperDemo />,
  'otp-input': () => <OtpDemo />,
  select: () => <SelectDemo />,
  'chip-group': () => <ChipGroupDemo />,
  'avatar-group': () => <AvatarGroup names={['Alex Moreno', 'Sam Lee', 'Priya Nair', 'Jo Kim', 'Dan Ruiz', 'Mia Chen']} />,
  calendar: () => <CalendarDemo />,
  'action-sheet': () => <ActionSheetDemo />,
  sheet: () => <SheetDemo />,
  dialog: () => <DialogDemo />,
  'tab-bar': () => <TabBarDemo />,
  'side-nav': () => <SideNavDemo />,
  'top-bar': () => <TopBar leading={<Brandmark />} trailing={<IconButton icon="profile" label="Profile" tone="filled" onPress={noop} />} />,
};

export const hasPreview = (id: string): boolean => id in PREVIEWS;

export const ComponentPreview = ({ id }: { id: string }) => {
  const render = PREVIEWS[id];
  return render ? <>{render()}</> : null;
};
