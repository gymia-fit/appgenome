import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useBodyModel, useClassesModel, useCoachModel, useNutritionModel } from '../../domain/fitness/models';
import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { useActions } from '../../runtime/app-context';
import { CapacityBar, LineChart, Ring } from '../ui/charts';
import { Bars, Button, Card, Chip, Divider, Page, Row, Tap, Txt, shortDate, timeOf } from '../ui/primitives';
import { Avatar, Badge, EmptyState, Snackbar, Tabs, TextField, useSnackbar } from '../ui/controls';
import { WeekStrip, haptic } from '../ui/blocks';
import { Skeleton, ScreenTitle } from '../ui/kit';

/* ---------- classes.timetable: day strip, capacity, book / waitlist ---------- */

export const ClassesTimetable = () => {
  const m = useClassesModel();
  const act = useActions('classes');
  const theme = useTheme();
  const [day, setDay] = useState<string | null>(null);
  const selected = m.days.find((d) => d.day === day) ?? m.days[0];
  const snack = useSnackbar();
  const nav = useNavActions();
  const [show, setShow] = useState<'all' | 'mine'>('all');
  return (
    <View style={{ flex: 1 }}>
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <ScreenTitle title="Classes" />
        <Row gap="tight">
          <Txt variant="label">Booked</Txt>
          <Badge value={m.mine.filter((c) => c.bookedByMe).length} />
        </Row>
      </Row>
      <WeekStrip
        selected={selected?.day}
        onSelect={setDay}
        days={m.days.map((d) => {
          const date = new Date(`${d.day}T12:00:00Z`);
          return { key: d.day, weekday: date.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }), day: String(date.getUTCDate()), count: d.classes.filter((c) => c.bookedByMe || c.waitlistedByMe).length };
        })}
      />
      <Tabs label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All classes' }, { value: 'mine', label: 'My bookings', count: m.mine.length }]} />
      {show === 'mine' && m.mine.length === 0 ? <EmptyState icon="classes" title="No bookings yet" body="Book a class and it shows up here." action="See all classes" onAction={() => setShow('all')} /> : null}
      {(show === 'mine' ? m.mine : selected?.classes ?? []).map((c) => {
        const full = c.spotsLeft === 0;
        const label = c.bookedByMe ? 'Cancel' : c.waitlistedByMe ? 'Leave waitlist' : full ? 'Join waitlist' : 'Book';
        return (
          <Card key={c.id} style={{ gap: theme.ui.space.inline }}>
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ width: theme.ui.column.wide }}>
                <Txt variant="headline" numberOfLines={1}>{timeOf(c.startsAt)}</Txt>
                <Txt variant="label">{c.durationMin} min</Txt>
              </View>
              <Tap label={`${c.title}, details`} onPress={() => nav.go('class', { id: c.id })} align="flex-start" style={{ flex: 1 }}>
                <View style={{ gap: theme.ui.space.hairline }}>
                  <Txt variant="headline">{c.title}</Txt>
                  <Txt muted>{show === 'mine' ? `${shortDate(c.startsAt)} · ` : ''}{c.coach} · {c.room} · {'●'.repeat(c.intensity)}{'○'.repeat(3 - c.intensity)}</Txt>
                </View>
              </Tap>
              {c.bookedByMe ? <Txt variant="label" color={theme.colors.success}>Booked</Txt> : c.waitlistedByMe ? <Txt variant="label" color={theme.colors.brandText}>Waitlist</Txt> : null}
            </Row>
            <CapacityBar used={c.booked} total={c.capacity} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="label">{full ? 'Full' : `${c.spotsLeft} of ${c.capacity} spots left`}</Txt>
              {/* One primary per screen: a list of classes gets quiet buttons; the snackbar confirms and offers Undo. */}
              <Button
                label={label}
                kind={c.bookedByMe || c.waitlistedByMe ? 'ghost' : 'secondary'}
                {...act(c.bookedByMe || c.waitlistedByMe ? 'cancel-class' : 'book-class')}
                onPress={() => {
                  haptic(theme);
                  void m.toggleBooking(c.id);
                  const verb = c.bookedByMe ? 'Cancelled' : c.waitlistedByMe ? 'Left the waitlist for' : full ? 'On the waitlist for' : 'Booked';
                  snack.show(`${verb} ${c.title}, ${timeOf(c.startsAt)}`, () => void m.toggleBooking(c.id));
                }}
                style={{ paddingVertical: theme.ui.space.inline, minHeight: theme.system.size.touch }}
              />
            </Row>
          </Card>
        );
      })}
    </Page>
    <Snackbar {...snack.props} />
    </View>
  );
};

/* ---------- nutrition.macros: kcal ring, macro bars, water, quick add ---------- */

const PRESETS = [
  { name: 'Protein shake', kcal: 180, protein: 30, carbs: 8, fat: 3 },
  { name: 'Salmon & potatoes', kcal: 640, protein: 42, carbs: 58, fat: 24 },
  { name: 'Greek yogurt bowl', kcal: 310, protein: 24, carbs: 34, fat: 8 },
];

export const NutritionMacros = () => {
  const m = useNutritionModel();
  const act = useActions('nutrition');
  const theme = useTheme();
  if (!m.day) return <Skeleton blocks={['card', 'card', 'card']} />;
  const t = m.day.targets;
  const glasses = Math.round(t.waterMl / 250);
  const filled = Math.floor(m.day.waterMl / 250);
  return (
    <Page>
      <ScreenTitle title="Nutrition" />
      <Card>
        <Row gap="inset">
          <Ring value={m.totals.kcal / t.kcal} size={theme.ui.ring.md} stroke={theme.ui.ring.stroke} label={String(t.kcal - m.totals.kcal)} sub="kcal left" />
          <View style={{ flex: 1, gap: theme.ui.space.stack }}>
            {(['protein', 'carbs', 'fat'] as const).map((k, i) => (
              <View key={k} style={{ gap: theme.ui.space.tight }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt variant="label">{k}</Txt>
                  {/* A figure with a unit is data, not a caps label: units keep their case and never wrap away. */}
                  <Txt variant="caption" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>{m.totals[k]}/{t[k]} g</Txt>
                </Row>
                <View style={{ height: theme.ui.track.thick, borderRadius: theme.ui.track.thick / 2, backgroundColor: theme.colors.surfaceSunken, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.min(100, Math.round((m.totals[k] / t[k]) * 100))}%`, height: theme.ui.track.thick, backgroundColor: theme.series[i] }} />
                </View>
              </View>
            ))}
          </View>
        </Row>
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="label">Water</Txt>
          <Txt variant="label">{(m.day.waterMl / 1000).toFixed(2)} / {(t.waterMl / 1000).toFixed(1)} L</Txt>
        </Row>
        {/* Glasses show the day; two real buttons change it (12 tiny squares are hard to hit). */}
        <Row gap="tight">
          {Array.from({ length: glasses }, (_, i) => (
            <View
              key={i}
              // The day is one row: glasses share the width instead of wrapping a stray pair.
              style={{ flex: 1, maxWidth: theme.ui.icon.lg, height: theme.ui.icon.xl, borderRadius: theme.system.radius.sm, borderWidth: theme.ui.track.line, borderColor: theme.series[1], backgroundColor: i < filled ? theme.series[1] : 'transparent' }}
            />
          ))}
        </Row>
        <Row style={{ justifyContent: 'flex-end' }}>
          {filled > 0 ? <Button label="−" kind="ghost" {...act('remove-water')} onPress={() => void m.addWater(-250)} /> : null}
          <Button label="+ 250 ml" kind="secondary" {...act('add-water')} onPress={() => void m.addWater(250)} />
        </Row>
      </Card>
      {/* Heading and chips are one group (proximity): chips already carry their touch padding. */}
      <View>
        <Txt variant="label">Quick add</Txt>
        <Row gap="inline" style={{ flexWrap: 'wrap' }}>
          {PRESETS.map((p) => (
            <Chip key={p.name} label={`+ ${p.name}`} onPress={() => void m.logMeal(p.name, p)} />
          ))}
        </Row>
      </View>
      <Card style={{ padding: 0, gap: 0 }}>
        {m.day.meals.map((meal, i) => (
          <View key={meal.id}>
            {i > 0 ? <Divider /> : null}
            <Row style={{ padding: theme.ui.space.inset }}>
              <Txt variant="label" numberOfLines={1} style={{ width: theme.ui.column.narrow }}>{timeOf(meal.at)}</Txt>
              <View style={{ flex: 1 }}>
                <Txt>{meal.name}</Txt>
                <Txt variant="caption">P {meal.protein} · C {meal.carbs} · F {meal.fat}</Txt>
              </View>
              <Txt variant="headline">{meal.kcal}</Txt>
            </Row>
          </View>
        ))}
      </Card>
    </Page>
  );
};

/* ---------- body.metrics: trends, recovery, quick weigh-in ---------- */

const METRICS = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'bodyFatPct', label: 'Body fat', unit: '%' },
  { key: 'waistCm', label: 'Waist', unit: 'cm' },
] as const;

export const BodyMetrics = () => {
  const m = useBodyModel();
  const act = useActions('body');
  const theme = useTheme();
  const [metric, setMetric] = useState<(typeof METRICS)[number]['key']>('weightKg');
  const [weight, setWeight] = useState<number | null>(null);
  useEffect(() => {
    if (weight === null && m.latest) setWeight(m.latest.weightKg);
  }, [m.latest, weight]);
  const def = METRICS.find((x) => x.key === metric)!;
  const series = m.body.map((b) => b[metric]);
  const first = series[0] ?? 0;
  const last = series[series.length - 1] ?? 0;
  return (
    <Page>
      <ScreenTitle title="Body" />
      <Tabs label="Body metric" value={metric} onChange={setMetric} options={METRICS.map((x) => ({ value: x.key, label: x.label }))} />
      <Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View>
            <Txt variant="label">{def.label} · 12 weeks</Txt>
            <Txt variant="number">{last}<Txt muted> {def.unit}</Txt></Txt>
          </View>
          <Txt variant="title" color={last <= first ? theme.colors.success : theme.colors.danger}>{last - first > 0 ? '+' : ''}{(last - first).toFixed(1)} {def.unit}</Txt>
        </Row>
        <LineChart values={series} height={theme.ui.chart.md} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="label">{m.body[0] ? shortDate(m.body[0].date) : ''}</Txt>
          <Txt variant="label">today</Txt>
        </Row>
      </Card>
      <Card>
        <Txt variant="label">Recovery · readiness 14 days</Txt>
        <LineChart values={m.recovery.map((r) => r.readiness)} height={theme.ui.chart.sm} />
        <Divider />
        <Txt variant="label">Sleep (h)</Txt>
        <Bars values={m.recovery.map((r) => r.sleepHours)} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt muted>Avg HRV {Math.round(m.recovery.reduce((s, r) => s + r.hrv, 0) / Math.max(1, m.recovery.length))} ms</Txt>
          <Txt muted>Avg sleep {(m.recovery.reduce((s, r) => s + r.sleepHours, 0) / Math.max(1, m.recovery.length)).toFixed(1)} h</Txt>
        </Row>
      </Card>
      {weight !== null ? (
        <Card>
          <Txt variant="label">Weigh in</Txt>
          <Row style={{ justifyContent: 'space-between' }}>
            <Button label="−" kind="secondary" {...act('adjust-weight')} onPress={() => setWeight(Math.round((weight - 0.1) * 10) / 10)} />
            <Txt variant="number">{weight.toFixed(1)}</Txt>
            <Button label="+" kind="secondary" {...act('adjust-weight')} onPress={() => setWeight(Math.round((weight + 0.1) * 10) / 10)} />
          </Row>
          <Button label="Save weight" {...act('save-weight')} onPress={() => void m.logWeight(weight)} />
        </Card>
      ) : null}
    </Page>
  );
};

/* ---------- coach.inbox: thread with quick replies ---------- */

const QUICK = ['Session done ✅', 'Feeling sore', 'Can we move Thursday?'];

export const CoachInbox = () => {
  const m = useCoachModel();
  const act = useActions('coach');
  const theme = useTheme();
  const [text, setText] = useState('');
  const send = (body: string) => {
    void m.send(body);
    setText('');
  };
  return (
    <Page>
      <Row>
        <Avatar name={m.coach?.name ?? 'Coach'} />
        <View>
          <Txt variant="title">{m.coach?.name}</Txt>
          <Txt muted>{m.coach?.role} · replies within a day</Txt>
        </View>
      </Row>
      {m.messages.map((msg) => {
        const mine = msg.from === 'me';
        return (
          <View key={msg.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', gap: theme.ui.space.hairline }}>
            <View style={{ backgroundColor: mine ? theme.colors.brand : theme.colors.surface, borderRadius: theme.shape.surface, borderWidth: mine ? 0 : theme.borderWidth, borderColor: theme.colors.outline, paddingVertical: theme.ui.space.stack, paddingHorizontal: theme.ui.space.inset }}>
              <Txt color={mine ? theme.colors.onBrand : undefined}>{msg.body}</Txt>
            </View>
            <Txt variant="label" style={{ alignSelf: mine ? 'flex-end' : 'flex-start', fontSize: theme.type.micro.fontSize, lineHeight: theme.type.micro.lineHeight }}>{shortDate(msg.at)} {timeOf(msg.at)}</Txt>
          </View>
        );
      })}
      <Row gap="inline" style={{ flexWrap: 'wrap' }}>
        {QUICK.map((q) => <Chip key={q} label={q} onPress={() => send(q)} />)}
      </Row>
      <Row gap="inline" style={{ alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <TextField label="Message your coach" value={text} onChangeText={setText} onSubmit={() => text.trim() && send(text)} placeholder="Ask about your plan…" />
        </View>
        <Button label="Send" {...act('send-message')} disabled={!text.trim()} onPress={() => send(text)} />
      </Row>
    </Page>
  );
};
