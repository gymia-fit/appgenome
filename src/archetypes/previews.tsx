import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useApp } from '../runtime/app-context';
import { Brandmark, TabBar, TopBar } from './nav/shared';
import { SideNav } from './ui/sidenav';
import { PageIndex } from './ui/page-index';
import { ScrollArea } from './ui/scrollbar';
import { Breadcrumb, ButtonGroup, Carousel, ChatThread, Combobox, CommandPalette, DataTable, FabMenu, IconToggle, Menu, NavRail, Pagination, RefreshScroll, SwipeRow, TimePicker, Tooltip } from './ui/extras';
import { Shelf, StatTile, StepIndicator, Timeline, WeekStrip } from './ui/blocks';
import { Breakdown, FilterBar, Meter } from './ui/data';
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
    <Row wrap style={{ justifyContent: 'space-between' }}>
      <NumberTicker value={total} format={(v) => `${Math.round(v).toLocaleString('en')} kg`} />
      <Button label="Log a set" kind="secondary" onPress={() => setTotal((t) => t + 400)} />
    </Row>
  );
};
const StepperDemo = () => {
  const [kg, setKg] = useState(60);
  const [reps, setReps] = useState(8);
  return (
    <Row wrap>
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
const FilterBarDemo = () => {
  const [v, setV] = useState('all');
  const options = ['All', 'Strength', 'Cardio', 'Yoga', 'Mobility', 'HIIT', 'Pilates', 'Boxing', 'Swim'].map((l) => ({ value: l.toLowerCase(), label: l }));
  return <FilterBar label="Class type" options={options} value={v} onChange={setV} />;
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
const TimePickerDemo = () => {
  const [time, setTime] = useState<string | null>('18:30');
  return <TimePicker label="Class time" value={time} onChange={setTime} slots={['07:00', '12:15', '18:30', '20:00']} />;
};
const RefreshDemo = () => {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  return (
    <View style={{ height: theme.ui.chart.md }}>
      <RefreshScroll refreshing={busy} onRefresh={() => setBusy(false)}>
        <Txt>Pull down to refresh today’s classes.</Txt>
      </RefreshScroll>
    </View>
  );
};
const CommandDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Open command palette" kind="secondary" onPress={() => setOpen(true)} />
      <CommandPalette
        visible={open}
        onClose={() => setOpen(false)}
        label="Go to"
        commands={[
          { id: 'members', label: 'Members', group: 'Pages', onRun: noop },
          { id: 'classes', label: 'Classes', group: 'Pages', onRun: noop },
          { id: 'new-class', label: 'New class', group: 'Actions', icon: 'plus', onRun: noop },
        ]}
      />
    </>
  );
};
const NavRailDemo = () => {
  const [tab, setTab] = useState('home');
  return (
    <NavRail
      label="Main"
      value={tab}
      onChange={setTab}
      action={<Fab icon="plus" label="New" onPress={noop} />}
      items={[
        { id: 'home', label: 'Home', icon: 'home' },
        { id: 'classes', label: 'Classes', icon: 'classes' },
        { id: 'progress', label: 'Progress', icon: 'progress' },
      ]}
    />
  );
};
const ToggleDemo = () => {
  const [on, setOn] = useState(true);
  return <IconToggle icon="heart" label="Save class" value={on} onChange={setOn} />;
};
const PaginationDemo = () => {
  const [page, setPage] = useState(4);
  return <Pagination label="Members pages" page={page} count={12} onChange={setPage} />;
};
const ComboboxDemo = () => {
  const [picked, setPicked] = useState<string[]>(['deadlift']);
  return (
    <Combobox
      label="Exercises"
      multiple
      value={picked}
      onChange={setPicked}
      options={[
        { value: 'squat', label: 'Back squat' },
        { value: 'deadlift', label: 'Deadlift' },
        { value: 'row', label: 'Barbell row' },
        { value: 'press', label: 'Overhead press' },
      ]}
    />
  );
};
type DemoMember = { id: string; name: string; visits: number };
const MEMBERS: DemoMember[] = [
  { id: '1', name: 'Alex Moreno', visits: 12 },
  { id: '2', name: 'Sam Lee', visits: 7 },
  { id: '3', name: 'Priya Nair', visits: 21 },
];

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

const PageIndexDemo = () => {
  const [page, setPage] = useState('install');
  const groups = [
    { title: 'Start here', items: [{ id: 'intro', label: 'Introduction' }, { id: 'install', label: 'Installation' }] },
    { title: 'Components', items: [{ id: 'button', label: 'Button' }, { id: 'tabs', label: 'Tabs' }] },
  ];
  const order = groups.flatMap((g) => g.items);
  const i = order.findIndex((it) => it.id === page);
  return (
    <PageIndex
      label="Docs"
      value={page}
      onChange={setPage}
      groups={groups}
      sections={[{ id: 'steps', label: 'Steps' }, { id: 'packages', label: 'Packages it uses' }]}
      onSection={noop}
      {...(order[i - 1] ? { prev: order[i - 1] } : {})}
      {...(order[i + 1] ? { next: order[i + 1] } : {})}
    >
      <Txt variant="title">{order[i]?.label}</Txt>
      <Txt muted>Copy the code into your project and wrap the app in the provider.</Txt>
    </PageIndex>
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
  scrollbar: () => {
    const theme = useTheme();
    return (
      <ScrollArea style={{ maxHeight: theme.ui.avatar.lg * PREVIEW_ROWS }}>
        {['Inbox', 'Today', 'Upcoming', 'Someday', 'Work', 'Home', 'Shopping', 'Reading', 'Travel', 'Ideas'].map((x) => (
          <Txt key={x}>{x}</Txt>
        ))}
      </ScrollArea>
    );
  },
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
  // One banner at a time (rule stacked-banners): a second one waits until the first is dismissed.
  banner: () => <Banner title="Check-ins move to Fridays" body="Body check-ins now run Friday mornings." action="Got it" onAction={noop} />,
  snackbar: () => <SnackbarDemo />,
  accordion: () => <Accordion items={[{ title: 'What we store', body: 'Workouts, posts and settings, only to run the app.' }, { title: 'Who can see it', body: 'Your coach, and members if you share.' }]} />,
  'stat-tile': () => (
    <Row gap="inline" wrap>
      <StatTile label="Sessions" value={42} delta={3} series={[2, 3, 2, 4, 3, 5]} />
      <StatTile label="Weight" value={81.4} unit="kg" delta={-0.6} better="down" series={[83, 82.6, 82.1, 81.4]} />
    </Row>
  ),
  meter: () => (
    <Card>
      <Meter label="Classes this month" value={9} max={12} more="better" />
      <Meter label="Guest passes" value={5} max={4} caption="Resets on the 1st" />
    </Card>
  ),
  breakdown: () => (
    <Breakdown label="Time by class type" format={(n) => `${n} h`} items={[{ label: 'Strength', value: 12 }, { label: 'Yoga', value: 6 }, { label: 'Cardio', value: 4 }, { label: 'Mobility', value: 2 }]} />
  ),
  'filter-bar': () => <FilterBarDemo />,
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
  'page-index': () => <PageIndexDemo />,
  menu: () => (
    <Row style={{ justifyContent: 'flex-end' }}>
      <Menu
        label="Class options"
        items={[
          { label: 'Share', icon: 'share', onPress: noop },
          { label: 'Add to calendar', icon: 'calendar', onPress: noop },
          { label: 'Cancel booking', icon: 'delete', destructive: true, onPress: noop },
        ]}
      />
    </Row>
  ),
  'fab-menu': () => (
    <FabMenu
      icon="plus"
      label="Log"
      actions={[
        { label: 'Workout', icon: 'train', onPress: noop },
        { label: 'Meal', icon: 'nutrition', onPress: noop },
      ]}
    />
  ),
  'time-picker': () => <TimePickerDemo />,
  refresh: () => <RefreshDemo />,
  'swipe-row': () => (
    <SwipeRow actions={[{ label: 'Move', icon: 'calendar', onPress: noop }, { label: 'Cancel', icon: 'delete', destructive: true, onPress: noop }]}>
      <ListRow title="Vinyasa 60" subtitle="Today, 18:30 · swipe left" />
    </SwipeRow>
  ),
  chat: () => (
    <ChatThread
      label="Coach Sam"
      messages={[
        { id: '1', from: 'them', name: 'Sam', text: 'How did the deadlifts feel?' },
        { id: '2', from: 'them', name: 'Sam', text: 'Same weight next week?' },
        { id: '3', from: 'me', text: 'Heavy, but clean. Add 2.5 kg.' },
      ]}
    />
  ),
  carousel: () => (
    <Carousel
      label="Coaches"
      items={['Sam', 'Priya', 'Jo']}
      keyOf={(n) => n}
      renderItem={(n) => (
        <Card>
          <Txt variant="headline">{n}</Txt>
          <Txt muted>Strength and mobility</Txt>
        </Card>
      )}
    />
  ),
  table: () => (
    <DataTable<DemoMember>
      label="Members"
      keyOf={(m) => m.id}
      rows={MEMBERS}
      columns={[
        { key: 'name', label: 'Name', value: (m) => m.name },
        { key: 'visits', label: 'Visits', numeric: true, value: (m) => String(m.visits) },
      ]}
    />
  ),
  command: () => <CommandDemo />,
  'nav-rail': () => <NavRailDemo />,
  tooltip: () => (
    <Tooltip label="Export as CSV">
      <IconButton icon="share" label="Export" onPress={noop} />
    </Tooltip>
  ),
  toggle: () => <ToggleDemo />,
  breadcrumb: () => <Breadcrumb label="You are here" items={[{ label: 'Docs', onPress: noop }, { label: 'Components', onPress: noop }, { label: 'Menu' }]} />,
  pagination: () => <PaginationDemo />,
  'button-group': () => <ButtonGroup label="Timer" buttons={[{ label: 'Pause', onPress: noop }, { label: 'Skip', onPress: noop }]} />,
  combobox: () => <ComboboxDemo />,

  'top-bar': () => <TopBar leading={<Brandmark />} trailing={<IconButton icon="profile" label="Profile" tone="filled" onPress={noop} />} />,
};

/** The scrollbar preview's height, in large-avatar heights: short enough to scroll. */
const PREVIEW_ROWS = 2;

export const hasPreview = (id: string): boolean => id in PREVIEWS;

export const ComponentPreview = ({ id }: { id: string }) => {
  const render = PREVIEWS[id];
  return render ? <>{render()}</> : null;
};
