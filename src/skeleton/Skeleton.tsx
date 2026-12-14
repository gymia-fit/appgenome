import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { createMemoryBackend } from '../domain/fitness/backend';
import { createFitnessCore } from '../domain/fitness/core';
import {
  CoreContext,
  useBodyModel,
  useClassesModel,
  useCoachModel,
  useCommunityModel,
  useHomeModel,
  useNutritionModel,
  useProfileModel,
  useProgressModel,
  useSessionModel,
  useShopModel,
  useTrainModel,
} from '../domain/fitness/models';

/**
 * The skeleton: every business rule, no design. Black text on white, system
 * font, no theme, no generated layout. Every generated app renders these same
 * model hooks; only the presentation differs. Each screen names the hook it
 * reads so the shared logic is visible.
 */

const MONO = Platform.select({ web: 'ui-monospace, Menlo, Consolas, monospace', default: 'monospace' });
const INK = '#000';
/** Plain, but still readable: 5.7:1 on white (#777 was 4.48, under the 4.5 floor). */
const GREY = '#666';
const LINE = '#ccc';
/** No design, but every control is still big enough for a finger (44 x 44) and no text is under 12 px. */
const HIT = 44;

const Screens = ['home', 'train', 'session', 'progress', 'classes', 'nutrition', 'body', 'coach', 'community', 'shop', 'profile'] as const;
type Screen = (typeof Screens)[number];

const T = ({ children, muted, mono, bold }: { children: ReactNode; muted?: boolean; mono?: boolean; bold?: boolean }) => (
  <Text style={{ color: muted ? GREY : INK, fontFamily: mono ? MONO : undefined, fontWeight: bold ? '700' : '400', fontSize: mono ? 12 : 14, lineHeight: mono ? 16 : 20 }}>{children}</Text>
);

const Btn = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) => (
  <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={{ borderWidth: 1, borderColor: disabled ? LINE : INK, paddingHorizontal: 10, minHeight: HIT, minWidth: HIT, justifyContent: 'center', alignSelf: 'flex-start', opacity: disabled ? 0.5 : 1 }}
  >
    <Text style={{ color: INK, fontSize: 13 }}>{label}</Text>
  </Pressable>
);

const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>{children}</View>;

const Item = ({ children }: { children: ReactNode }) => <View style={{ borderTopWidth: 1, borderColor: LINE, paddingVertical: 8, gap: 4 }}>{children}</View>;

const Head = ({ title, hook }: { title: string; hook: string }) => (
  <View style={{ gap: 2, marginBottom: 6 }}>
    <T bold>{title}</T>
    <T mono muted>{hook}</T>
  </View>
);

const Field = ({ value, onChange, label, numeric }: { value: string; onChange: (v: string) => void; label: string; numeric?: boolean }) => (
  <TextInput
    value={value}
    onChangeText={onChange}
    accessibilityLabel={label}
    placeholder={label}
    placeholderTextColor={GREY}
    keyboardType={numeric ? 'numeric' : 'default'}
    style={{ borderWidth: 1, borderColor: INK, minHeight: HIT, paddingHorizontal: 8, color: INK, minWidth: 70, flexGrow: numeric ? 0 : 1 }}
  />
);

const time = (iso: string) => new Date(iso).toLocaleString('en', { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/* ---------------- screens ---------------- */

const Home = ({ go }: { go: (s: Screen) => void }) => {
  const m = useHomeModel();
  if (!m.ready) return <T muted>loading…</T>;
  return (
    <View>
      <Head title="Home" hook="useHomeModel()" />
      <T>Hi {m.member.name}. Streak: {m.streak} days. This week: {m.weekCount}/{m.goalPerWeek}.</T>
      <T muted>Last 7 days: [{m.week.join(', ')}]</T>
      {m.suggested ? (
        <Item>
          <T>Suggested: {m.suggested.title} ({m.suggested.minutes} min)</T>
          <Btn label="Start" onPress={() => { m.start(m.suggested!.id); go('session'); }} />
        </Item>
      ) : null}
      {m.lastSession ? <Item><T muted>Last: {m.lastSession.workoutTitle}, {time(m.lastSession.finishedAt)}</T></Item> : null}
    </View>
  );
};

const Train = ({ go }: { go: (s: Screen) => void }) => {
  const m = useTrainModel();
  return (
    <View>
      <Head title="Train" hook="useTrainModel()" />
      {m.workouts.map((w) => (
        <Item key={w.id}>
          <T>{w.title} · {w.minutes} min · {w.level} · {w.style}</T>
          <T muted>{w.exercises.map((e) => e.name).join(', ')}</T>
          <Btn label="Start" onPress={() => { m.start(w.id); go('session'); }} />
        </Item>
      ))}
    </View>
  );
};

const Session = ({ go }: { go: (s: Screen) => void }) => {
  const m = useSessionModel();
  const [value, setValue] = useState('');
  const [load, setLoad] = useState('');
  if (!m.active || !m.session) return <View><Head title="Session" hook="useSessionModel()" /><T muted>No session. Start one from Home or Train.</T></View>;
  const e = m.exercise;
  return (
    <View style={{ gap: 6 }}>
      <Head title={`Session: ${m.session.workout.title}`} hook="useSessionModel() · sessionReducer" />
      <T muted>phase={m.session.phase} · progress={Math.round(m.progress * 100)}%</T>
      {m.session.phase === 'done' ? (
        <Row>
          <T>All sets done.</T>
          <Btn label="Finish and save" onPress={() => { void m.finish(); go('progress'); }} />
        </Row>
      ) : e ? (
        <>
          <T>{e.name} · set {m.session.setIndex + 1}/{e.sets} · target {e.target}{e.timed ? ' s' : ' reps'}</T>
          {m.session.phase === 'rest' ? (
            <Row><T>Rest {m.restLeft} s</T><Btn label="Skip rest" onPress={m.skipRest} /></Row>
          ) : (
            <Row>
              <Field label={e.timed ? 'seconds' : 'reps'} value={value} onChange={setValue} numeric />
              {!e.timed ? <Field label="kg" value={load} onChange={setLoad} numeric /> : null}
              <Btn
                label="Log set"
                onPress={() => {
                  m.completeSet(Number(value) || e.target, e.timed ? null : Number(load) || null);
                  setValue('');
                }}
              />
              <Btn label="Skip exercise" onPress={m.skipExercise} />
            </Row>
          )}
          {m.nextExercise ? <T muted>Next: {m.nextExercise.name}</T> : null}
        </>
      ) : null}
      <Btn label="Abandon" onPress={() => { m.abandon(); go('home'); }} />
    </View>
  );
};

const Progress = () => {
  const m = useProgressModel();
  return (
    <View>
      <Head title="Progress" hook="useProgressModel()" />
      <T>{m.totalSessions} sessions · {m.totalMinutes} min · streak {m.streak}</T>
      <T muted>Weekly volume: [{m.volume.join(', ')}]</T>
      {m.records.map((r) => <Item key={r.exerciseId}><T>PR {r.name}: {r.load} kg × {r.reps}</T></Item>)}
      {m.history.slice(0, 5).map((h) => <Item key={h.id}><T muted>{time(h.finishedAt)} · {h.workoutTitle} · {h.sets.length} sets</T></Item>)}
    </View>
  );
};

const Classes = () => {
  const m = useClassesModel();
  return (
    <View>
      <Head title="Classes" hook="useClassesModel() · book or waitlist" />
      {m.days.slice(0, 3).flatMap((d) => d.classes).map((c) => (
        <Item key={c.id}>
          <T>{time(c.startsAt)} · {c.title} · {c.coach} · {c.booked}/{c.capacity}</T>
          <Row>
            <T muted>{c.bookedByMe ? 'booked' : c.waitlistedByMe ? 'waitlisted' : c.spotsLeft === 0 ? 'full' : `${c.spotsLeft} left`}</T>
            <Btn label={c.bookedByMe || c.waitlistedByMe ? 'Cancel' : c.spotsLeft === 0 ? 'Join waitlist' : 'Book'} onPress={() => void m.toggleBooking(c.id)} />
          </Row>
        </Item>
      ))}
    </View>
  );
};

const Nutrition = () => {
  const m = useNutritionModel();
  if (!m.day) return <T muted>loading…</T>;
  const t = m.day.targets;
  return (
    <View>
      <Head title="Nutrition" hook="useNutritionModel() · macroTotals()" />
      <T>kcal {m.totals.kcal}/{t.kcal} · P {m.totals.protein}/{t.protein} · C {m.totals.carbs}/{t.carbs} · F {m.totals.fat}/{t.fat}</T>
      <Row><T>Water {m.day.waterMl}/{t.waterMl} ml</T><Btn label="+250 ml" onPress={() => void m.addWater(250)} /><Btn label="−250 ml" onPress={() => void m.addWater(-250)} /></Row>
      <Item><Btn label="Log: protein shake (180 kcal)" onPress={() => void m.logMeal('Protein shake', { kcal: 180, protein: 30, carbs: 8, fat: 3 })} /></Item>
      {m.day.meals.map((meal) => <Item key={meal.id}><T muted>{time(meal.at)} · {meal.name} · {meal.kcal} kcal</T></Item>)}
    </View>
  );
};

const Body = () => {
  const m = useBodyModel();
  const [kg, setKg] = useState('');
  return (
    <View>
      <Head title="Body" hook="useBodyModel() · readinessBand()" />
      <T>Weight {m.latest?.weightKg ?? '–'} kg · change {m.change} kg over {m.body.length} weeks</T>
      <T>Readiness {m.readiness.score} ({m.readiness.band}) · HRV {m.readiness.hrvDelta}% vs baseline</T>
      <Row><Field label="kg" value={kg} onChange={setKg} numeric /><Btn label="Log weight" disabled={!Number(kg)} onPress={() => { void m.logWeight(Number(kg)); setKg(''); }} /></Row>
    </View>
  );
};

const Coach = () => {
  const m = useCoachModel();
  const [text, setText] = useState('');
  return (
    <View>
      <Head title={`Coach ${m.coach?.name ?? ''}`} hook="useCoachModel()" />
      {m.messages.map((msg) => <Item key={msg.id}><T>{msg.from === 'me' ? 'You' : m.coach?.name}: {msg.body}</T></Item>)}
      <Row><Field label="message" value={text} onChange={setText} /><Btn label="Send" disabled={!text.trim()} onPress={() => { void m.send(text); setText(''); }} /></Row>
    </View>
  );
};

const Community = () => {
  const m = useCommunityModel();
  return (
    <View>
      <Head title="Community" hook="useCommunityModel()" />
      <T muted>30-day board: {m.board.map((b, i) => `${i + 1}. ${b.name} ${b.sessions}`).join(' · ')}</T>
      {m.posts.slice(0, 4).map((p) => (
        <Item key={p.id}>
          <T>{p.author}: {p.body}</T>
          <Btn label={`${p.cheeredByMe ? 'Uncheer' : 'Cheer'} (${p.cheers})`} onPress={() => void m.toggleCheer(p.id)} />
        </Item>
      ))}
    </View>
  );
};

const Shop = () => {
  const m = useShopModel();
  return (
    <View>
      <Head title="Shop" hook="useShopModel()" />
      {m.products.map((p) => <Item key={p.id}><Row><T>{p.name} · €{p.price}</T><Btn label="Add" onPress={() => m.add(p.id)} /></Row></Item>)}
      <Item>
        <T>Cart: {m.count} items · €{m.total.toFixed(2)}</T>
        <Btn label="Checkout" disabled={m.count === 0} onPress={() => void m.checkout()} />
        {m.lastOrder ? <T muted>Order {m.lastOrder.orderId} placed (€{m.lastOrder.total.toFixed(2)})</T> : null}
      </Item>
    </View>
  );
};

const Profile = () => {
  const m = useProfileModel();
  const [confirm, setConfirm] = useState(false);
  if (m.accountDeleted) return <T>Account deleted.</T>;
  return (
    <View>
      <Head title="Profile" hook="useProfileModel()" />
      <T>{m.member?.name} · goal {m.member?.goalPerWeek}/week</T>
      {m.settings ? (
        <>
          <Row><T>Reminders: {m.settings.reminders ? 'on' : 'off'}</T><Btn label="Toggle" onPress={() => void m.update({ reminders: !m.settings!.reminders })} /></Row>
          <Row><T>Units: {m.settings.units}</T><Btn label="Switch" onPress={() => void m.update({ units: m.settings!.units === 'kg' ? 'lb' : 'kg' })} /></Row>
        </>
      ) : null}
      <Item>
        {confirm ? <Row><T>Delete for good?</T><Btn label="Yes, delete" onPress={() => void m.deleteAccount()} /><Btn label="No" onPress={() => setConfirm(false)} /></Row> : <Btn label="Delete account" onPress={() => setConfirm(true)} />}
      </Item>
    </View>
  );
};

const RENDER: Record<Screen, (props: { go: (s: Screen) => void }) => ReactNode> = {
  home: (p) => <Home {...p} />,
  train: (p) => <Train {...p} />,
  session: (p) => <Session {...p} />,
  progress: () => <Progress />,
  classes: () => <Classes />,
  nutrition: () => <Nutrition />,
  body: () => <Body />,
  coach: () => <Coach />,
  community: () => <Community />,
  shop: () => <Shop />,
  profile: () => <Profile />,
};

/** Unstyled app over the shared core, with every feature on. */
export const Skeleton = () => {
  const core = useMemo(() => createFitnessCore(createMemoryBackend()), []);
  const [screen, setScreen] = useState<Screen>('home');
  useEffect(() => {
    void core.actions.load();
  }, [core]);
  return (
    <CoreContext.Provider value={core}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={{ borderBottomWidth: 1, borderColor: INK, padding: 10, gap: 6 }}>
          <T bold>Skeleton: business logic only</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 }}>
            {Screens.map((name) => (
              <Pressable key={name} accessibilityRole="link" accessibilityLabel={name} onPress={() => setScreen(name)} style={{ minHeight: HIT, minWidth: HIT, justifyContent: 'center' }}>
                <Text style={{ color: INK, fontSize: 13, textDecorationLine: name === screen ? 'none' : 'underline', fontWeight: name === screen ? '700' : '400' }}>{name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 12, gap: 4 }}>{RENDER[screen]({ go: setScreen })}</ScrollView>
      </View>
    </CoreContext.Provider>
  );
};
