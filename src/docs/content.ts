/**
 * Hand-written part of the docs: what each component is for, how to use it,
 * and its accessibility. Props tables are NOT here: they are generated from
 * the TypeScript types into api.json. Every `usage` is a complete module that
 * a test compiles against the real API, so examples cannot drift.
 */

export type ComponentDoc = {
  /** Exports documented on this page (props tables, in this order). */
  exports: readonly string[];
  summary: string;
  usage: string;
  a11y: string;
};

export const COMPONENT_DOCS: Readonly<Record<string, ComponentDoc>> = {
  zoom: {
    exports: ['ZoomView'],
    summary: 'A drawing larger than the screen (a graph, a map, a plan) shown whole and zoomed the way phones do it: fitted to the width at first, pinch or double-tap to zoom, one finger pans once zoomed. Never put such a drawing in a sideways scroller.',
    usage: `import { Card, Txt, ZoomView } from 'appgenome';

export const Example = () => (
  <ZoomView width={900} height={400} label="the floor plan">
    <Card>
      <Txt>Studio A</Txt>
    </Card>
  </ZoomView>
);`,
    a11y: 'Zoom in, zoom out and show-all buttons do with one pointer what a pinch does (WCAG 2.5.1); each is labelled with what it zooms.',
  },
  surface: {
    exports: ['Card'],
    summary: 'The base every grouped block sits on. Whether it is outlined, tonal, raised or flat, and its corner, come from the brand.',
    usage: `import { Card, Txt } from 'appgenome';

export const Example = () => (
  <Card>
    <Txt>A card on the page</Txt>
  </Card>
);`,
    a11y: 'A plain container: not announced. Give it onPress and an accessibilityLabel to make the whole card one button.',
  },
  button: {
    exports: ['Button'],
    summary: 'One primary action per screen; secondary and ghost for the rest; danger for destructive confirms. Shape, icon and press depth come from the brand.',
    usage: `import { Button, Row } from 'appgenome';

export const Example = () => (
  <>
    <Button label="Start workout" onPress={() => undefined} />
    <Row gap="inline">
      <Button label="Schedule" kind="secondary" onPress={() => undefined} style={{ flex: 1 }} />
      <Button label="Skip" kind="ghost" onPress={() => undefined} style={{ flex: 1 }} />
    </Row>
  </>
);`,
    a11y: 'Role button, label from `label`, disabled state announced. Height never drops below the 44/48 pt touch target.',
  },
  'icon-tile': {
    exports: ['IconTile', 'IconButton', 'Icon'],
    summary: 'An icon on a tinted tile (lists, shortcuts), an icon-only button, or a bare icon. Icon names are the Lucide names used across the library.',
    usage: `import { IconButton, IconTile, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <IconTile icon="train" />
    <IconTile icon="classes" large />
    <IconButton icon="menu" label="Menu" tone="filled" onPress={() => undefined} />
  </Row>
);`,
    a11y: 'IconTile is decorative. IconButton requires `label`, read as its name; its hit area is at least 44 pt even when the icon is smaller.',
  },
  chip: {
    exports: ['Chip'],
    summary: 'Filters and quick choices. The active chip settles with the brand’s select motion.',
    usage: `import { useState } from 'react';
import { Chip, Row } from 'appgenome';

export const Example = () => {
  const [on, setOn] = useState('Strength');
  return (
    <Row gap="inline">
      {['Strength', 'Mobility', 'Cardio'].map((x) => (
        <Chip key={x} label={x} active={on === x} onPress={() => setOn(x)} />
      ))}
    </Row>
  );
};`,
    a11y: 'Role button with a selected state.',
  },
  text: {
    exports: ['Txt'],
    summary: 'All text. Pick a role (display, title, headline, body, label, caption, number…); size, weight, face and line height come from the brand’s type scale and respect the system text size.',
    usage: `import { Txt } from 'appgenome';

export const Example = () => (
  <>
    <Txt variant="display">Upper body</Txt>
    <Txt>Body text reads at the size members chose.</Txt>
    <Txt variant="caption" muted>45 min · 6 moves</Txt>
  </>
);`,
    a11y: 'Scales with Dynamic Type / font scale, capped per role so headlines do not overflow.',
  },
  switch: {
    exports: ['Switch'],
    summary: 'An on/off setting with its label (and optional hint) in one row.',
    usage: `import { useState } from 'react';
import { Card, Switch } from 'appgenome';

export const Example = () => {
  const [on, setOn] = useState(true);
  return (
    <Card>
      <Switch label="Workout reminders" hint="On the days you usually train" value={on} onChange={setOn} />
    </Card>
  );
};`,
    a11y: 'Role switch with checked state; the whole row is the target.',
  },
  checkbox: {
    exports: ['Checkbox'],
    summary: 'Independent yes/no choices in a list.',
    usage: `import { useState } from 'react';
import { Card, Checkbox } from 'appgenome';

export const Example = () => {
  const [on, setOn] = useState(true);
  return (
    <Card>
      <Checkbox label="Class changes" checked={on} onChange={setOn} />
    </Card>
  );
};`,
    a11y: 'Role checkbox with checked state; the label is part of the target.',
  },
  radio: {
    exports: ['RadioGroup'],
    summary: 'One choice out of a few, all visible.',
    usage: `import { useState } from 'react';
import { RadioGroup } from 'appgenome';

export const Example = () => {
  const [time, setTime] = useState<'am' | 'pm'>('am');
  return (
    <RadioGroup
      label="Reminder time"
      value={time}
      onChange={setTime}
      options={[{ value: 'am', label: 'Morning' }, { value: 'pm', label: 'Evening' }]}
    />
  );
};`,
    a11y: 'Radio group with a name from `label`; each option has role radio and checked state.',
  },
  slider: {
    exports: ['Slider'],
    summary: 'A value on a range, with its current value shown. Stepper buttons keep it usable without dragging.',
    usage: `import { useState } from 'react';
import { Slider } from 'appgenome';

export const Example = () => {
  const [effort, setEffort] = useState(6);
  return <Slider label="Effort" value={effort} min={1} max={10} onChange={setEffort} format={(v) => \`\${v}/10\`} />;
};`,
    a11y: 'Adjustable role with value text from `format`; increment/decrement actions for screen readers.',
  },
  progress: {
    exports: ['ProgressLine'],
    summary: 'Progress toward a goal. The fill animates with the brand’s fill motion.',
    usage: `import { ProgressLine } from 'appgenome';

export const Example = () => <ProgressLine value={0.6} />;`,
    a11y: 'Progress bar role with the value as a percentage.',
  },
  spinner: {
    exports: ['Spinner'],
    summary: 'Waiting on something short. For whole screens use Skeleton instead.',
    usage: `import { Spinner } from 'appgenome';

export const Example = () => <Spinner label="Saving" />;`,
    a11y: 'Announced with `label` (default “Loading”).',
  },
  'text-field': {
    exports: ['TextField'],
    summary: 'Text input with a visible label, placeholder and an error under the field.',
    usage: `import { useState } from 'react';
import { TextField } from 'appgenome';

export const Example = () => {
  const [email, setEmail] = useState('');
  return <TextField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" error={email && !email.includes('@') ? 'Add the part with @' : undefined} />;
};`,
    a11y: 'Labelled by `label`; the error is announced and kept next to the field.',
  },
  badge: {
    exports: ['Badge'],
    summary: 'A count or short status. With no value it is a dot.',
    usage: `import { Badge, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <Badge value={3} />
    <Badge value="New" />
    <Badge />
  </Row>
);`,
    a11y: 'Read as its value; a dot is decorative, so say what it means in the row it sits on.',
  },
  avatar: {
    exports: ['Avatar'],
    summary: 'A person, as initials on a tint. Three sizes.',
    usage: `import { Avatar, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <Avatar name="Alex Rivera" size="lg" />
    <Avatar name="Marta" />
  </Row>
);`,
    a11y: 'Labelled with the full name.',
  },
  divider: {
    exports: ['Divider'],
    summary: 'A hairline between groups. Whether lists use dividers or spacing is a brand gene.',
    usage: `import { Card, Divider, Txt } from 'appgenome';

export const Example = () => (
  <Card>
    <Txt>Above</Txt>
    <Divider />
    <Txt>Below</Txt>
  </Card>
);`,
    a11y: 'Decorative; hidden from screen readers.',
  },
  scrollbar: {
    exports: ['ScrollArea'],
    summary: 'The scrollbar on the web, in the brand: thin or regular, a muted or accent thumb, a clear or tinted track, round or square ends. AppgenomeProvider styles every scrollbar of its screen; ScrollArea gives one area its brand inside a page in another. iOS and Android draw their own.',
    usage: `import { ScrollArea, Txt } from 'appgenome';

export const Example = () => (
  <ScrollArea style={{ maxHeight: 160 }}>
    {['Inbox', 'Today', 'Upcoming', 'Someday', 'Work', 'Home', 'Shopping', 'Reading'].map((x) => (
      <Txt key={x}>{x}</Txt>
    ))}
  </ScrollArea>
);`,
    a11y: 'A normal scroll view: keyboard, wheel and screen readers scroll it as usual. The thumb keeps contrast with its track.',
  },
  'step-indicator': {
    exports: ['StepIndicator'],
    summary: 'Where you are in a short flow (onboarding, checkout).',
    usage: `import { StepIndicator } from 'appgenome';

export const Example = () => <StepIndicator step={1} count={4} />;`,
    a11y: 'Announced as “Step 2 of 4”.',
  },
  card: {
    exports: ['Card'],
    summary: 'A tappable or static group with a tone (surface, alt, soft, accent). Cards enter with the brand’s stagger.',
    usage: `import { Card, Txt } from 'appgenome';

export const Example = () => (
  <Card onPress={() => undefined} accessibilityLabel="This week, 4 sessions">
    <Txt variant="label">This week</Txt>
    <Txt variant="number">4</Txt>
    <Txt muted>sessions, 2 to go</Txt>
  </Card>
);`,
    a11y: 'With onPress the card is one button; give it an accessibilityLabel that reads the content.',
  },
  'list-row': {
    exports: ['ListRow', 'ListGroup'],
    summary: 'A row with leading visual, title, subtitle and trailing element. Height follows the brand density. ListGroup holds rows edge to edge or as an inset card, as the brand’s group gene says.',
    usage: `import { Badge, IconTile, ListGroup, ListRow } from 'appgenome';

export const Example = () => (
  <ListGroup title="This week">
    <ListRow leading={<IconTile icon="classes" />} title="Classes" subtitle="3 this week" onPress={() => undefined} />
    <ListRow leading={<IconTile icon="coach" />} title="Coach" subtitle="1 new message" trailing={<Badge value={1} />} onPress={() => undefined} last />
  </ListGroup>
);`,
    a11y: 'Role button when pressable; title and subtitle read together. A titled ListGroup is a list named by its title.',
  },
  'date-tile': {
    exports: ['DateTile'],
    summary: 'A date as a compact tile for schedules.',
    usage: `import { DateTile, Row, Txt } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <DateTile iso="2027-01-05T18:30:00Z" />
    <Txt>Vinyasa 60 · 18:30</Txt>
  </Row>
);`,
    a11y: 'Read as the full date.',
  },
  'section-header': {
    exports: ['SectionHeader'],
    summary: 'Names a section, with an optional “See all”.',
    usage: `import { SectionHeader } from 'appgenome';

export const Example = () => <SectionHeader title="Upcoming" action="See all" onAction={() => undefined} />;`,
    a11y: 'Header role; the action is a separate button.',
  },
  segmented: {
    exports: ['Segmented'],
    summary: 'Switches a view between two to four modes.',
    usage: `import { useState } from 'react';
import { Segmented } from 'appgenome';

export const Example = () => {
  const [range, setRange] = useState<'week' | 'month'>('week');
  return <Segmented label="Range" value={range} onChange={setRange} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />;
};`,
    a11y: 'Tab list named by `label`; each segment has selected state.',
  },
  search: {
    exports: ['SearchField'],
    summary: 'Search input with icon and clear.',
    usage: `import { useState } from 'react';
import { SearchField } from 'appgenome';

export const Example = () => {
  const [q, setQ] = useState('');
  return <SearchField label="Search workouts" value={q} onChangeText={setQ} />;
};`,
    a11y: 'Search role, labelled by `label`.',
  },
  tabs: {
    exports: ['Tabs'],
    summary: 'In-page tabs with optional counts; the indicator slides with the brand’s select motion.',
    usage: `import { useState } from 'react';
import { Tabs } from 'appgenome';

export const Example = () => {
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  return <Tabs label="Posts" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All', count: 24 }, { value: 'mine', label: 'Mine', count: 3 }]} />;
};`,
    a11y: 'Tab list with selected state; counts are read with the label.',
  },
  banner: {
    exports: ['Banner'],
    summary: 'A message that stays on the page until handled: info, success or danger.',
    usage: `import { Banner } from 'appgenome';

export const Example = () => (
  <Banner title="Check-ins move to Fridays" body="Body check-ins now run Friday mornings." action="Got it" onAction={() => undefined} />
);`,
    a11y: 'Danger banners are announced as alerts.',
  },
  snackbar: {
    exports: ['Snackbar', 'useSnackbar'],
    summary: 'Short feedback after an action (a snackbar or toast), with an optional undo. The brand places it at the bottom, the top or a corner, shows a status glyph or not, and replaces or queues a second message.',
    usage: `import { Button, Snackbar, useSnackbar } from 'appgenome';

export const Example = () => {
  const snack = useSnackbar();
  return (
    <>
      <Button label="Book class" onPress={() => snack.show('Booked Vinyasa 60, 18:30', () => undefined, 'success')} />
      <Snackbar {...snack.props} />
    </>
  );
};`,
    a11y: 'Announced politely when it appears; a danger message is announced at once. With a screen reader on it stays three times longer.',
  },
  skeleton: {
    exports: ['Skeleton'],
    summary: 'Placeholders shaped like the page while it loads. They pulse or hold still, and their bars end like the brand’s progress bars.',
    usage: `import { Skeleton } from 'appgenome';

export const Example = () => <Skeleton blocks={['row', 'row', 'card']} />;`,
    a11y: 'One busy progress indicator named "Loading"; the blocks themselves are not read.',
  },
  chart: {
    exports: ['LineChart', 'Sparkline', 'Ring'],
    summary: 'Small charts drawn from tokens. The brand picks a smooth or straight line, an area or none, guide lines or none, and which points get a dot; rings cap like progress bars.',
    usage: `import { LineChart, Ring, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <Ring value={0.7} label="70%" />
    <LineChart values={[3, 4, 3, 5, 6, 5, 7]} accessibilityLabel="Sessions per week, up from 3 to 7" />
  </Row>
);`,
    a11y: 'With an accessibilityLabel a chart is one image that says what it shows; without one it is decoration.',
  },
  accordion: {
    exports: ['Accordion'],
    summary: 'Questions and details that open in place.',
    usage: `import { Accordion } from 'appgenome';

export const Example = () => (
  <Accordion items={[{ title: 'What we store', body: 'Workouts and settings, only to run the app.' }, { title: 'Who can see it', body: 'Your coach, and members if you share.' }]} />
);`,
    a11y: 'Each header is a button with expanded state.',
  },
  'stat-tile': {
    exports: ['StatTile'],
    summary: 'A number with its label, change and optional trend line. Drops to a smaller role rather than truncate.',
    usage: `import { Row, StatTile } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <StatTile label="Sessions" value={42} delta={3} series={[2, 3, 2, 4, 3, 5]} />
    <StatTile label="Weight" value={81.4} unit="kg" delta={-0.6} better="down" />
  </Row>
);`,
    a11y: 'Read as one sentence: label, value, unit and change.',
  },
  meter: {
    exports: ['Meter'],
    summary: 'A quantity against a limit: the amount, a bar, what is left or how far over, and the share. A budget or a quota warns when nearly full and turns danger past it; a goal turns success when met.',
    usage: `import { Meter } from 'appgenome';

export const Example = () => <Meter label="Guest passes" value={5} max={4} caption="Resets on the 1st" />;`,
    a11y: 'Read as one sentence: label, amount of the limit, what is left or over, and the share.',
  },
  breakdown: {
    exports: ['Breakdown', 'seriesColors'],
    summary: 'A whole split into parts: one bar of the shares and a legend with each part’s colour, amount and share. The colours come from the brand, so no colour is typed per category.',
    usage: `import { Breakdown } from 'appgenome';

export const Example = () => (
  <Breakdown label="Time by class type" format={(n) => \`\${n} h\`} items={[{ label: 'Strength', value: 12 }, { label: 'Yoga', value: 6 }]} />
);`,
    a11y: 'The bar is hidden from screen readers; each legend row is read as label, amount and share.',
  },
  'filter-bar': {
    exports: ['FilterBar'],
    summary: 'Filter chips that stay on one line: the first few, the chosen one always among them, and a More chip that opens the rest in a sheet.',
    usage: `import { useState } from 'react';
import { FilterBar } from 'appgenome';

const options = ['All', 'Strength', 'Cardio', 'Yoga', 'Mobility', 'HIIT'].map((l) => ({ value: l, label: l }));

export const Example = () => {
  const [v, setV] = useState('All');
  return <FilterBar label="Class type" options={options} value={v} onChange={setV} />;
};`,
    a11y: 'Each chip is a button with its selected state; the sheet is a radio group named after the filter.',
  },
  'week-strip': {
    exports: ['WeekStrip'],
    summary: 'Seven days with activity dots; tap a day to select it.',
    usage: `import { WeekStrip } from 'appgenome';

const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((weekday, i) => ({ key: String(i), weekday, day: String(8 + i), count: i % 2, today: i === 3 }));

export const Example = () => <WeekStrip days={days} />;`,
    a11y: 'Each day reads its date and how many sessions it has.',
  },
  timeline: {
    exports: ['Timeline'],
    summary: 'A day’s plan in time order; done items are marked.',
    usage: `import { Timeline } from 'appgenome';

export const Example = () => (
  <Timeline
    items={[
      { key: 'a', time: '07:00', title: 'Mobility', detail: '20 min', done: true },
      { key: 'b', time: '18:00', title: 'Heavy pull', detail: '50 min' },
    ]}
  />
);`,
    a11y: 'Each item reads time, title, detail and whether it is done.',
  },
  'empty-state': {
    exports: ['EmptyState'],
    summary: 'What to do when there is nothing to show yet.',
    usage: `import { Card, EmptyState } from 'appgenome';

export const Example = () => (
  <Card>
    <EmptyState icon="search" title="No workouts match" body="Try another word or filter." action="Show all" onAction={() => undefined} />
  </Card>
);`,
    a11y: 'Title is a header; the action is a button.',
  },
  'photo-hero': {
    exports: ['PhotoHero'],
    summary: 'A photo with title and one call to action; the scrim keeps text readable on any photo.',
    usage: `import { PhotoHero } from 'appgenome';

export const Example = ({ photo }: { photo: number }) => (
  <PhotoHero photo={photo} eyebrow="Today" title="Upper body" meta="45 min" cta="Start" onPress={() => undefined} />
);`,
    a11y: 'The photo is decorative; the whole hero is one button named by its text.',
  },
  shelf: {
    exports: ['Shelf'],
    summary: 'A horizontal row of cards, sized from the brand.',
    usage: `import { Card, Shelf, Txt } from 'appgenome';

export const Example = () => (
  <Shelf
    title="Programs"
    items={['Iron Cycle', 'Soft Strength', 'Engine Builder']}
    keyOf={(x) => x}
    render={(x, size) => (
      <Card tone="alt" style={{ minHeight: size.height }}>
        <Txt variant="headline">{x}</Txt>
      </Card>
    )}
  />
);`,
    a11y: 'Scrolls horizontally; each card keeps its own label.',
  },
  sheet: {
    exports: ['Sheet'],
    summary: 'A bottom sheet for filters and short tasks.',
    usage: `import { useState } from 'react';
import { Button, Sheet, Txt } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Filter" kind="secondary" onPress={() => setOpen(true)} />
      <Sheet visible={open} title="Filter" onClose={() => setOpen(false)}>
        <Txt>Your filters here</Txt>
        <Button label="Apply" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
};`,
    a11y: 'Modal: focus moves into it, the scrim and back gesture close it.',
  },
  dialog: {
    exports: ['Dialog'],
    summary: 'Confirms a decision. Use destructive for actions that lose data; the confirm button names the action.',
    usage: `import { useState } from 'react';
import { Button, Dialog } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="End workout" kind="secondary" onPress={() => setOpen(true)} />
      <Dialog visible={open} title="End this workout?" body="3 logged sets will not be saved." confirm="End workout" destructive onConfirm={() => setOpen(false)} onCancel={() => setOpen(false)} />
    </>
  );
};`,
    a11y: 'Alert dialog; cancel is always present and reachable.',
  },
  fab: {
    exports: ['Fab', 'AppNav'],
    summary: "The screen's one primary action, floating above the content. Icon only, or extended with its label.",
    usage: `import { Fab } from 'appgenome';

export const Example = () => <Fab icon="plus" label="Log a workout" onPress={() => undefined} />;`,
    a11y: 'Button named by its label even when only the icon shows; at least the minimum touch size.',
  },
  link: {
    exports: ['Link'],
    summary: 'An inline text link in the accent text colour. Underlined always, or only while pressed.',
    usage: `import { Link } from 'appgenome';

export const Example = () => <Link onPress={() => undefined}>See the class rules</Link>;`,
    a11y: 'Role link; the touch area meets the minimum height even though the text is smaller.',
  },
  rating: {
    exports: ['Rating'],
    summary: 'One to five stars or hearts. Pass onChange to make it a control; leave it out to show a score.',
    usage: `import { useState } from 'react';
import { Rating } from 'appgenome';

export const Example = () => {
  const [stars, setStars] = useState(4);
  return <Rating label="Rate this class" value={stars} onChange={setStars} />;
};`,
    a11y: 'One adjustable control: screen readers swipe up and down to change it and hear "4 of 5".',
  },
  'number-ticker': {
    exports: ['NumberTicker'],
    summary: 'A number that changes in front of the user. Counts to the new value or cross-fades; still brands just show it.',
    usage: `import { useState } from 'react';
import { Button, NumberTicker } from 'appgenome';

export const Example = () => {
  const [total, setTotal] = useState(1240);
  return (
    <>
      <NumberTicker value={total} format={(v) => \`\${Math.round(v).toLocaleString('en')} kg\`} />
      <Button label="Log a set" kind="secondary" onPress={() => setTotal((t) => t + 400)} />
    </>
  );
};`,
    a11y: 'Announced once with the final value, not every frame of the count.',
  },
  'number-stepper': {
    exports: ['NumberStepper'],
    summary: 'A count changed one step at a time: reps, weight, guests. Minus and plus disable at the limits.',
    usage: `import { useState } from 'react';
import { NumberStepper } from 'appgenome';

export const Example = () => {
  const [kg, setKg] = useState(60);
  return <NumberStepper label="Weight" unit="kg" value={kg} step={2.5} min={0} onChange={setKg} />;
};`,
    a11y: 'Adjustable control with increment and decrement actions; each button names what it changes.',
  },
  'otp-input': {
    exports: ['OtpInput'],
    summary: 'A one-time code in separate cells, typed into one hidden field so paste and SMS autofill work.',
    usage: `import { useState } from 'react';
import { OtpInput } from 'appgenome';

export const Example = () => {
  const [code, setCode] = useState('');
  return <OtpInput label="Code from the text message" value={code} onChange={setCode} />;
};`,
    a11y: 'One text field with the one-time-code content type, so iOS and Android offer the code from the message.',
  },
  select: {
    exports: ['Select'],
    summary: 'Pick one of several options. The list opens in a bottom sheet; the trigger is a field or a chip.',
    usage: `import { useState } from 'react';
import { Select } from 'appgenome';

const GOALS = [
  { value: 'strength', label: 'Get stronger' },
  { value: 'fat', label: 'Lose fat' },
  { value: 'move', label: 'Move better' },
] as const;

export const Example = () => {
  const [goal, setGoal] = useState<(typeof GOALS)[number]['value'] | null>(null);
  return <Select label="Main goal" value={goal} options={GOALS} onChange={setGoal} />;
};`,
    a11y: 'The trigger reads its label and current value; options are a radio group in the sheet.',
  },
  'chip-group': {
    exports: ['ChipGroup'],
    summary: 'Several filters on at once. Wraps or scrolls sideways; selected chips fill with the tint or gain a check.',
    usage: `import { useState } from 'react';
import { ChipGroup } from 'appgenome';

const KINDS = [
  { value: 'strength', label: 'Strength' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'hiit', label: 'HIIT' },
] as const;

export const Example = () => {
  const [on, setOn] = useState<(typeof KINDS)[number]['value'][]>(['strength']);
  return <ChipGroup label="Class types" value={on} options={KINDS} onChange={setOn} />;
};`,
    a11y: 'Each chip is a checkbox with its checked state.',
  },
  'avatar-group': {
    exports: ['AvatarGroup'],
    summary: 'Who is in: a class, a squad. Overlapping or spaced, with a count for the rest.',
    usage: `import { AvatarGroup } from 'appgenome';

export const Example = () => <AvatarGroup names={['Alex Moreno', 'Sam Lee', 'Priya Nair', 'Jo Kim', 'Dan Ruiz', 'Mia Chen']} />;`,
    a11y: 'Read as one element: the number of people and their names.',
  },
  calendar: {
    exports: ['Calendar'],
    summary: 'A month to pick a day from. Today in the accent, the chosen day filled or ringed, dots under busy days.',
    usage: `import { useState } from 'react';
import { Calendar } from 'appgenome';

export const Example = () => {
  const [day, setDay] = useState<string | null>(null);
  return <Calendar value={day} onChange={setDay} marks={['2026-12-14', '2026-12-16']} month="2026-12-01" />;
};`,
    a11y: 'Each day is a button with its full date as the name and its selected state; month arrows are named.',
  },
  'action-sheet': {
    exports: ['ActionSheet'],
    summary: 'What you can do with one thing, from the bottom of the screen. Rows or a grid of tiles; destructive actions in red.',
    usage: `import { useState } from 'react';
import { ActionSheet, Button } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Workout options" kind="secondary" onPress={() => setOpen(true)} />
      <ActionSheet
        visible={open}
        title="Leg day"
        onClose={() => setOpen(false)}
        actions={[
          { label: 'Edit', icon: 'edit', onPress: () => undefined },
          { label: 'Share', icon: 'share', onPress: () => undefined },
          { label: 'Delete', icon: 'delete', destructive: true, onPress: () => undefined },
        ]}
      />
    </>
  );
};`,
    a11y: 'Modal sheet; Cancel is always there and tapping outside closes it.',
  },
  'side-nav': {
    exports: ['SideNav', 'AppNav'],
    summary: 'A side menu of grouped links (docs, dashboards). How the current page stands out, the group titles and the edge line come from the brand.',
    usage: `import { useState } from 'react';
import { SideNav } from 'appgenome';

export const Example = () => {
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
};`,
    a11y: 'A navigation landmark named by `label`; each entry is a link and the current one is announced as selected. Every entry is a full touch target.',
  },
  'page-index': {
    exports: ['PageIndex'],
    summary: 'Docs, handbooks and settings areas: the pages down the side, "On this page" beside or above the page, and a pager. On a phone the index moves into a sheet behind a menu button, a row of chips, or after the page, as the brand decides.',
    usage: `import { useState } from 'react';
import { PageIndex, Txt } from 'appgenome';

export const Example = () => {
  const [page, setPage] = useState('install');
  return (
    <PageIndex
      label="Docs"
      value={page}
      onChange={setPage}
      groups={[
        { title: 'Start here', items: [{ id: 'intro', label: 'Introduction' }, { id: 'install', label: 'Installation' }] },
        { title: 'Components', items: [{ id: 'button', label: 'Button' }] },
      ]}
      sections={[{ id: 'steps', label: 'Steps' }, { id: 'packages', label: 'Packages' }]}
      onSection={(id) => undefined /* scroll to the section with this id */}
      prev={{ id: 'intro', label: 'Introduction' }}
      next={{ id: 'button', label: 'Button' }}
    >
      <Txt variant="title">Installation</Txt>
    </PageIndex>
  );
};`,
    a11y: 'The index is a navigation landmark named by `label`; on a phone the menu button says what it opens and the sheet has a title. "On this page" folds as an expandable control. Pager links say which way they go ("Next: Button").',
  },
  'menu': {
    exports: ['Menu'],
    summary: 'What you can do with one thing, behind a "…" button: a popover under it or a bottom sheet, icons before or after the labels, and destructive items set apart.',
    usage: `import { Menu } from 'appgenome';

export const Example = () => (
  <Menu
    label="Class options"
    items={[
      { label: 'Share', icon: 'share', onPress: () => undefined },
      { label: 'Add to calendar', icon: 'calendar', onPress: () => undefined },
      { label: 'Cancel booking', icon: 'delete', destructive: true, onPress: () => undefined },
    ]}
  />
);`,
    a11y: 'The trigger is a button named by `label`; the items form a menu and each is a button.',
  },
  'fab-menu': {
    exports: ['FabMenu'],
    summary: 'One floating button that opens a few related actions above it (log a workout, a meal, a check-in). Actions as labelled pills or small icons with labels beside them.',
    usage: `import { FabMenu } from 'appgenome';

export const Example = () => (
  <FabMenu
    icon="plus"
    label="Log"
    actions={[
      { label: 'Workout', icon: 'train', onPress: () => undefined },
      { label: 'Meal', icon: 'nutrition', onPress: () => undefined },
    ]}
  />
);`,
    a11y: 'The main button changes its name to Close while open; every action is a button with its label.',
  },
  'time-picker': {
    exports: ['TimePicker'],
    summary: 'Asks for a time: spinning wheels, a typed field, or chips of the times on offer; in the page or in a sheet.',
    usage: `import { useState } from 'react';
import { TimePicker } from 'appgenome';

export const Example = () => {
  const [time, setTime] = useState<string | null>('18:30');
  return <TimePicker label="Class time" value={time} onChange={setTime} slots={['07:00', '12:15', '18:30', '20:00']} />;
};`,
    a11y: 'Wheels are adjustable controls: swipe up or down with a screen reader to change the hour or minute.',
  },
  'refresh': {
    exports: ['RefreshScroll'],
    summary: 'A scroll view that refreshes when pulled down, with the brand’s tint on the spinner.',
    usage: `import { useState } from 'react';
import { RefreshScroll, Txt } from 'appgenome';

export const Example = () => {
  const [busy, setBusy] = useState(false);
  return (
    <RefreshScroll refreshing={busy} onRefresh={() => setBusy(false)}>
      <Txt>Today’s classes</Txt>
    </RefreshScroll>
  );
};`,
    a11y: 'Pulling is a gesture only: also offer a way to reload that is a button.',
  },
  'swipe-row': {
    exports: ['SwipeRow'],
    summary: 'A row with actions behind it, revealed by swiping left: glyph and word, glyph or word, in full colour or tinted.',
    usage: `import { ListRow, SwipeRow } from 'appgenome';

export const Example = () => (
  <SwipeRow actions={[{ label: 'Cancel', icon: 'delete', destructive: true, onPress: () => undefined }]}>
    <ListRow title="Vinyasa 60" subtitle="Today, 18:30" />
  </SwipeRow>
);`,
    a11y: 'The actions are also the row’s accessibility actions, so screen reader users reach them without swiping.',
  },
  'chat': {
    exports: ['ChatThread'],
    summary: 'A conversation with a coach or the gym’s assistant. Bubble shape, how your own messages are filled, whether replies sit in bubbles, and how the speaker is shown come from the brand.',
    usage: `import { ChatThread } from 'appgenome';

export const Example = () => (
  <ChatThread
    label="Coach Sam"
    messages={[
      { id: '1', from: 'them', name: 'Sam', text: 'How did the deadlifts feel?' },
      { id: '2', from: 'me', text: 'Heavy, but clean.' },
    ]}
  />
);`,
    a11y: 'A log region named by `label`; each message is read with its sender.',
  },
  'carousel': {
    exports: ['Carousel'],
    summary: 'Pages that snap one at a time: part of the next one showing, or one full page with a pager under it.',
    usage: `import { Card, Carousel, Txt } from 'appgenome';

export const Example = () => (
  <Carousel
    label="Coaches"
    items={['Sam', 'Priya', 'Jo']}
    keyOf={(n) => n}
    renderItem={(n) => (
      <Card>
        <Txt variant="headline">{n}</Txt>
      </Card>
    )}
  />
);`,
    a11y: 'A region named by `label`; the pager says which step of how many is showing.',
  },
  'table': {
    exports: ['DataTable'],
    summary: 'A table for the dashboard: rows divided by lines, stripes or space, a header that stays on screen, numbers lined up at the end.',
    usage: `import { DataTable } from 'appgenome';

type Member = { id: string; name: string; visits: number };

export const Example = () => (
  <DataTable<Member>
    label="Members"
    keyOf={(m) => m.id}
    rows={[{ id: '1', name: 'Alex Moreno', visits: 12 }, { id: '2', name: 'Sam Lee', visits: 7 }]}
    columns={[
      { key: 'name', label: 'Name', value: (m) => m.name },
      { key: 'visits', label: 'Visits', numeric: true, value: (m) => String(m.visits) },
    ]}
  />
);`,
    a11y: 'Table, row, column header and cell roles, so screen readers announce the column with each value.',
  },
  'command': {
    exports: ['CommandPalette'],
    summary: 'Find any page or action by typing (⌘K on the web): near the top of the window or in its middle, results grouped under titles like the side menu’s.',
    usage: `import { useState } from 'react';
import { Button, CommandPalette } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Search" kind="secondary" onPress={() => setOpen(true)} />
      <CommandPalette
        visible={open}
        onClose={() => setOpen(false)}
        label="Go to"
        commands={[
          { id: 'members', label: 'Members', group: 'Pages', onRun: () => undefined },
          { id: 'new-class', label: 'New class', group: 'Actions', icon: 'plus', onRun: () => undefined },
        ]}
      />
    </>
  );
};`,
    a11y: 'A modal dialog with a search field; Enter runs the first match and Escape closes it.',
  },
  'nav-rail': {
    exports: ['NavRail'],
    summary: 'The tab bar on its side, for tablets and narrow windows: labels like the tab bar’s and an optional floating action at the top.',
    usage: `import { useState } from 'react';
import { NavRail } from 'appgenome';

export const Example = () => {
  const [tab, setTab] = useState('home');
  return (
    <NavRail
      label="Main"
      value={tab}
      onChange={setTab}
      items={[
        { id: 'home', label: 'Home', icon: 'home' },
        { id: 'classes', label: 'Classes', icon: 'classes' },
      ]}
    />
  );
};`,
    a11y: 'A navigation landmark; each entry is a tab and the current one is announced as selected.',
  },
  'tooltip': {
    exports: ['Tooltip'],
    summary: 'A short hint on hover or keyboard focus, or on a long press on touch screens. Its tone follows the brand’s floating messages.',
    usage: `import { IconButton, Tooltip } from 'appgenome';

export const Example = () => (
  <Tooltip label="Export as CSV">
    <IconButton icon="share" label="Export" onPress={() => undefined} />
  </Tooltip>
);`,
    a11y: 'The hint is also the accessibility hint; never put information only in a tooltip.',
  },
  'toggle': {
    exports: ['IconToggle'],
    summary: 'An on/off icon button (save, follow, mute): tinted or accent-filled when on.',
    usage: `import { useState } from 'react';
import { IconToggle } from 'appgenome';

export const Example = () => {
  const [saved, setSaved] = useState(false);
  return <IconToggle icon="heart" label="Save class" value={saved} onChange={setSaved} />;
};`,
    a11y: 'A toggle button: read as pressed or not pressed.',
  },
  'breadcrumb': {
    exports: ['Breadcrumb'],
    summary: 'Where a page sits in the docs or dashboard, separated by chevrons, slashes or dots.',
    usage: `import { Breadcrumb } from 'appgenome';

export const Example = () => <Breadcrumb label="You are here" items={[{ label: 'Docs', onPress: () => undefined }, { label: 'Components', onPress: () => undefined }, { label: 'Menu' }]} />;`,
    a11y: 'A navigation landmark; the current page is marked aria-current.',
  },
  'pagination': {
    exports: ['Pagination'],
    summary: 'Pages of a long list: numbers marked like the tabs, or "Page 2 of 9" with previous and next.',
    usage: `import { useState } from 'react';
import { Pagination } from 'appgenome';

export const Example = () => {
  const [page, setPage] = useState(4);
  return <Pagination label="Members pages" page={page} count={12} onChange={setPage} />;
};`,
    a11y: 'Each number is read as "Page n of m"; the current one is selected.',
  },
  'button-group': {
    exports: ['ButtonGroup'],
    summary: 'Buttons that belong together, spaced apart or connected in one outline.',
    usage: `import { ButtonGroup } from 'appgenome';

export const Example = () => (
  <ButtonGroup label="Timer" buttons={[{ label: 'Pause', onPress: () => undefined }, { label: 'Skip', onPress: () => undefined }]} />
);`,
    a11y: 'A group named by `label`; each part is a button.',
  },
  'combobox': {
    exports: ['Combobox'],
    summary: 'Pick one or several from a long list by typing: matches under the field or in a sheet, picks as chips or a count.',
    usage: `import { useState } from 'react';
import { Combobox } from 'appgenome';

export const Example = () => {
  const [picked, setPicked] = useState<string[]>([]);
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
      ]}
    />
  );
};`,
    a11y: 'Matches are radios (one) or checkboxes (several) in a list named by the label.',
  },
  'tab-bar': {
    exports: ['TabBar', 'AppNav', 'useMainAction'],
    summary: 'Bottom navigation. Indicator, labels and an optional centre action come from the brand. AppNav places the tabs and the one main action for the platform: a tab bar with the action in the top bar on iOS, the M3 navigation bar with a floating action on Android, a side menu with the action on top on a wide web window.',
    usage: `import { useState } from 'react';
import { TabBar, type IconName } from 'appgenome';

export const Example = () => {
  const [tab, setTab] = useState('home');
  const items = (['home', 'train', 'progress', 'profile'] as const satisfies readonly IconName[]).map((id) => ({ id, label: id[0]!.toUpperCase() + id.slice(1), icon: id, active: tab === id, onPress: () => setTab(id) }));
  return <TabBar items={items} />;
};`,
    a11y: 'Tab list; the active tab is selected; labels stay readable even when the brand hides them visually.',
  },
  'top-bar': {
    exports: ['TopBar', 'Brandmark'],
    summary: 'The bar at the top of a screen: brandmark or title, and trailing actions.',
    usage: `import { Brandmark, IconButton, TopBar } from 'appgenome';

export const Example = () => (
  <TopBar leading={<Brandmark />} trailing={<IconButton icon="profile" label="Profile" onPress={() => undefined} />} />
);`,
    a11y: 'Brandmark reads the app name; trailing actions need labels.',
  },
};

/** Packages whose version Expo chooses for the app's SDK. */
const EXPO_MANAGED = (name: string) => name.startsWith('expo-') || name === 'react-native-svg';

/** The getting-started snippets, compiled by the same test. */
export const SETUP = {
  install: (deps: Record<string, string>) =>
    [
      '# 1. Copy the library into your project (no npm package yet)',
      'npx degit gymia-fit/appgenome/src src/appgenome',
      '# 2. Drop the website and demo apps that come with it',
      'npx rimraf src/appgenome/site src/appgenome/skeleton',
      '# 3. Install what it uses (Expo picks its own packages for your SDK; the rest at tested versions)',
      `npx expo install ${Object.entries(deps).map(([name, version]) => (EXPO_MANAGED(name) ? name : `${name}@${version}`)).join(' ')}`,
    ].join('\n'),
  tsconfig: `{
  "compilerOptions": {
    "paths": { "appgenome": ["./src/appgenome/ui.ts"] }
  }
}`,
  provider: `import { AppgenomeProvider, Button, Page, Txt, createBrand } from 'appgenome';

// Same options, same design, every time.
const brand = createBrand({ name: 'Corner Gym', primary: '#e4572e' });

export default function App() {
  return (
    <AppgenomeProvider brand={brand}>
      <Page>
        <Txt variant="display">Welcome back</Txt>
        <Button label="Start workout" onPress={() => undefined} />
      </Page>
    </AppgenomeProvider>
  );
}`,
  theming: `import { AppgenomeProvider, createBrand, useTheme, Txt } from 'appgenome';

// Measured style (0..1) from your logo and photo, plus any overrides.
const brand = createBrand({
  name: 'Bloom Studio',
  primary: '#7c3aed',
  vector: { calm: 0.9, energy: 0.2, premium: 0.7 },
  shape: 'round',
  motion: 'gentle',
});

const Accent = () => {
  const theme = useTheme(); // every token: colors, type, space, radius, motion…
  return <Txt color={theme.colors.brandText}>Tokens are yours to read</Txt>;
};

export const App = () => (
  <AppgenomeProvider brand={brand}>
    <Accent />
  </AppgenomeProvider>
);`,
  pin: `import { AppgenomeProvider, Button, Page, StepIndicator, createBrand } from 'appgenome';

// Let the engine choose everything, but pin the parts you have decided.
// Component id, then part, then option (each component page lists them).
const brand = createBrand({
  name: 'North Gym',
  primary: '#2f6fdb',
  components: {
    'step-indicator': { style: 'dots', marker: 'sub' },
    glyph: { chat: 'pair' },
  },
});

export default function App() {
  return (
    <AppgenomeProvider brand={brand}>
      <Page>
        <StepIndicator step={0} count={3} />
        <Button label="Next" onPress={() => undefined} />
      </Page>
    </AppgenomeProvider>
  );
}`,
  fromJson: `import { AppgenomeProvider, Button, Page, Txt, designFromJson, DesignBrandSchema } from 'appgenome';
import brandJson from './brand.json'; // what the AI model wrote

// Throws with a clear message if the JSON breaks the schema.
const brand = designFromJson(DesignBrandSchema.parse(brandJson));

export default function App() {
  return (
    // Leave out brand={...} to see the grey skeleton instead.
    <AppgenomeProvider brand={brand}>
      <Page>
        <Txt variant="display">Welcome back</Txt>
        <Button label="Get started" onPress={() => undefined} />
      </Page>
    </AppgenomeProvider>
  );
}`,
  /** Node script, run outside the app (needs @anthropic-ai/sdk). Not compiled by the docs test. */
  aiScript: `// npm install @anthropic-ai/sdk   then: npx tsx brand.ts logo.png
// Sign in once with \`ant auth login\` (or set ANTHROPIC_API_KEY).
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync, writeFileSync } from 'node:fs';
import { DESIGN_BRAND_PROMPT, parseDesignBrandJson } from './src/appgenome/ui';

const [logo] = process.argv.slice(2);
const image = (file: string) => ({
  type: 'image' as const,
  source: { type: 'base64' as const, media_type: 'image/png' as const, data: readFileSync(file).toString('base64') },
});

const client = new Anthropic();
const response = await client.beta.messages.create({
  model: 'claude-opus-5-5',
  max_tokens: 16000,
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default', // another model answers if this one declines
  messages: [{ role: 'user', content: [image(logo!), { type: 'text', text: DESIGN_BRAND_PROMPT }] }],
});
if (response.stop_reason === 'refusal') throw new Error('The model declined. Try other images.');

const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
const parsed = parseDesignBrandJson(text);
if (!parsed.ok) throw new Error(parsed.errors.join('\n'));
writeFileSync('brand.json', JSON.stringify(parsed.brand, null, 2) + '\n');
console.log('wrote brand.json');`,
};
