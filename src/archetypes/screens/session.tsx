import { useEffect, useState } from 'react';
import { useFitnessApp } from '../../domain/fitness/copy';
import { Pressable, View } from 'react-native';
import { useProfileModel, useSessionModel, useTrainModel } from '../../domain/fitness/models';
import { loadIn } from '../../domain/fitness/insights';
import { Ring } from '../ui/charts';
import { StatTile, haptic } from '../ui/blocks';

import { useNav, useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { useActions } from '../../runtime/app-context';
import { Button, Card, Page, ProgressLine, Row, Tap, Txt } from '../ui/primitives';
import { Badge, Banner, Dialog, TextField } from '../ui/controls';
import { Field } from '../ui/field';

const LB_PER_KG = 2.20462;
import { IconButton } from '../ui/kit';

/** Shown by both session archetypes when nothing is running yet. */
const Chooser = ({ styles }: { styles: string[] }) => {
  const train = useTrainModel();
  const nav = useNav();
  const { copy } = useFitnessApp();
  const list = train.workouts.filter((w) => styles.includes(w.style));
  return (
    <Page>
      {nav.canGoBack ? (
        // A flow has no navigation chrome, so its one way out is a close icon where the bar would be (same control as the menu's close).
        <View style={{ alignSelf: 'flex-start' }}>
          <IconButton icon="close" label="Close" tone="filled" onPress={nav.back} />
        </View>
      ) : null}
      <Txt variant="display">{copy.pickWorkout}</Txt>
      {(list.length ? list : train.workouts).map((w) => (
        <Card key={w.id} onPress={() => train.start(w.id)} accessibilityLabel={`${copy.start}: ${w.title}`}>
          <Txt variant="title">{w.title}</Txt>
          <Txt muted>{w.minutes} min · {w.focus}</Txt>
        </Card>
      ))}
    </Page>
  );
};

const Finish = ({ withNote }: { withNote: boolean }) => {
  const s = useSessionModel();
  const act = useActions('session');
  const units = useProfileModel().settings?.units ?? 'kg';
  const nav = useNavActions();
  const { copy } = useFitnessApp();
  const [note, setNote] = useState('');
  const [effort, setEffort] = useState(EFFORT_DEFAULT);
  return (
    <Page>
      <Txt variant="display">{copy.doneTitle}</Txt>
      <Txt muted>{copy.doneBody}</Txt>
      {/* The summary first (what you did), then the one question (how hard): Strava and Hevy end this way. */}
      <Row gap="inline">
        <StatTile label="Minutes" value={s.minutes} />
        <StatTile label="Sets" value={s.session?.sets.length ?? 0} />
        {s.volume > 0 ? <StatTile label="Volume" value={loadIn(s.volume, units)} /> : null}
      </Row>
      {s.records.length > 0 ? (
        <Banner tone="success" title={s.records.length === 1 ? 'New record' : `${s.records.length} new records`} body={s.records.map((r) => `${r.name} ${loadIn(r.load, units)} ${units}`).join(' · ')} />
      ) : null}
      {/* Session RPE (Foster's 1-10 scale): one tap-free number coaches already use to plan load. */}
      <Card>
        <Field ask="amount" label="How hard was it?" value={effort} min={1} max={10} onChange={setEffort} format={(v) => `${v} · ${EFFORT_WORDS[v] ?? ''}`} />
      </Card>
      {withNote ? <TextField label="Note" value={note} onChangeText={setNote} placeholder="How did it feel?" multiline /> : null}
      <Button label={copy.finish} {...act('finish-workout')} onPress={() => { void s.finish(note, effort); nav.switchTo('home'); }} />
    </Page>
  );
};

const EFFORT_DEFAULT = 6;
const EFFORT_WORDS: Record<number, string> = { 1: 'Very easy', 2: 'Easy', 3: 'Moderate', 4: 'Somewhat hard', 5: 'Hard', 6: 'Hard', 7: 'Very hard', 8: 'Very hard', 9: 'Near max', 10: 'Max' };

/** Ending a workout drops the sets logged so far: confirm, and say so. */
const EndConfirm = ({ visible, onCancel }: { visible: boolean; onCancel: () => void }) => {
  const s = useSessionModel();
  const nav = useNavActions();
  return (
    <Dialog
      visible={visible}
      title="Stop and discard?"
      body={`${s.session?.sets.length ?? 0} logged sets will not be saved.`}
      confirm="Discard"
      cancel="Keep going"
      destructive
      onConfirm={() => { onCancel(); s.abandon(); nav.back(); }}
      onCancel={onCancel}
    />
  );
};

const Stepper = ({ label, value, step, onChange, suffix }: { label: string; value: number; step: number; onChange: (v: number) => void; suffix: string }) => {
  const theme = useTheme();
  const btn = (text: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'Increase' : 'Decrease'} ${label}`}
      onPress={() => onChange(Math.max(0, value + delta))}
      style={{ width: theme.system.size.button, height: theme.system.size.button, borderRadius: theme.shape.button, backgroundColor: theme.colors.surfaceSunken, alignItems: 'center', justifyContent: 'center' }}
    >
      <Txt variant="title">{text}</Txt>
    </Pressable>
  );
  return (
    <Card style={{ flex: 1, alignItems: 'center' }}>
      <Txt variant="label">{label}</Txt>
      <Row gap="inline">
        {btn('−', -step)}
        <Txt variant="title" style={{ minWidth: theme.ui.column.narrow, textAlign: 'center' }}>{value}{suffix}</Txt>
        {btn('+', step)}
      </Row>
    </Card>
  );
};

/* ---------- session.hud: dense strength logging, load + reps steppers ---------- */

export const SessionHud = () => {
  const s = useSessionModel();
  const act = useActions('session');
  const theme = useTheme();
  const { copy } = useFitnessApp();
  const units = useProfileModel().settings?.units ?? 'kg';
  const [load, setLoad] = useState(0);
  const [ending, setEnding] = useState(false);
  const [reps, setReps] = useState(5);
  // Start each set from what the member did last time (Strong, Hevy): no retyping, and a nudge to match it.
  const prevLoad = s.previous?.load ?? null;
  const prevValue = s.previous?.value ?? null;
  useEffect(() => {
    if (!s.exercise) return;
    setReps(prevValue ?? s.exercise.target);
    setLoad(prevLoad !== null ? loadIn(prevLoad, units) : 0);
  }, [s.exercise, s.session?.setIndex, prevLoad, prevValue, units]);
  const toKg = (v: number) => (units === 'lb' ? v / LB_PER_KG : v);
  const isRecord = s.best !== null && toKg(load) > s.best;

  if (!s.active || !s.session) return <Chooser styles={['strength', 'conditioning']} />;
  if (s.session.phase === 'done') return <Finish withNote={false} />;
  const e = s.exercise!;
  return (
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt variant="label">{s.session.workout.title}</Txt>
        <Tap label="End" onPress={() => setEnding(true)} align="flex-end">
          <Txt variant="label" color={theme.colors.danger}>End</Txt>
        </Tap>
      </Row>
      <EndConfirm visible={ending} onCancel={() => setEnding(false)} />
      <ProgressLine value={s.progress} />
      {s.session.phase === 'rest' ? (
        <Card tone="alt" style={{ alignItems: 'center', paddingVertical: theme.ui.space.section }}>
          <Ring value={e.restSeconds > 0 ? s.restLeft / e.restSeconds : 0} size={theme.ui.ring.lg} label={String(s.restLeft)} sub={copy.rest} />
          <Button label={copy.skip} kind="secondary" {...act('skip-rest')} onPress={s.skipRest} />
        </Card>
      ) : (
        <>
          <View>
            <Txt variant="label">Set {s.session.setIndex + 1} of {e.sets}</Txt>
            <Txt variant="display" style={{ fontSize: theme.ui.type.timerSub.size, lineHeight: theme.ui.type.timerSub.lineHeight }}>{e.name}</Txt>
            <Txt muted>Target {e.target}{e.timed ? ' s' : ' reps'} · rest {e.restSeconds}s</Txt>
            {s.previous ? (
              <Row gap="inline" style={{ marginTop: theme.ui.space.tight }}>
                <Txt variant="caption">Last time: {s.previous.load !== null ? `${loadIn(s.previous.load, units)} ${units} × ` : ''}{s.previous.value}</Txt>
                {isRecord ? <Badge value="Record" /> : null}
              </Row>
            ) : null}
          </View>
          <Row gap="inline">
            {e.timed ? null : <Stepper label="Load" value={load} step={units === 'lb' ? 5 : 2.5} onChange={setLoad} suffix={units} />}
            <Stepper label={e.timed ? 'Seconds' : 'Reps'} value={reps} step={1} onChange={setReps} suffix="" />
          </Row>
          <Button label={copy.logSet} {...act('log-set')} onPress={() => { haptic(theme); s.completeSet(reps, e.timed ? null : toKg(load)); }} />
        </>
      )}
      {s.nextExercise ? <Txt muted>Next: {s.nextExercise.name}</Txt> : null}
      <Tap label="Skip exercise" onPress={s.skipExercise} align="flex-start" style={{ alignSelf: 'flex-start' }}>
        <Txt variant="label">Skip exercise</Txt>
      </Tap>
    </Page>
  );
};

/* ---------- session.flow: one pose at a time, guided hold, breathing room ---------- */

export const SessionFlow = () => {
  const s = useSessionModel();
  const act = useActions('session');
  const theme = useTheme();
  const nav = useNavActions();
  const { copy } = useFitnessApp();
  const [held, setHeld] = useState(0);
  const [ending, setEnding] = useState(false);
  const [running, setRunning] = useState(false);
  const e = s.exercise;

  useEffect(() => {
    setHeld(0);
    setRunning(false);
  }, [e?.id, s.session?.setIndex]);

  useEffect(() => {
    if (!running || !e?.timed) return undefined;
    const id = setInterval(() => setHeld((h) => h + 1), 1000);
    return () => clearInterval(id);
  }, [running, e?.timed]);

  useEffect(() => {
    if (running && e?.timed && held >= e.target) {
      setRunning(false);
      s.completeSet(e.target, null);
    }
  }, [held, running, e, s]);

  if (!s.active || !s.session) return <Chooser styles={['flow', 'mobility']} />;
  if (s.session.phase === 'done') return <Finish withNote />;
  const size = theme.ui.ring.xl;
  return (
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt muted>{s.session.workout.title}</Txt>
        <Tap label="Close" onPress={() => (s.session && s.session.sets.length > 0 ? setEnding(true) : (s.abandon(), nav.back()))} align="flex-end">
          <Txt muted>Close</Txt>
        </Tap>
      </Row>
      <EndConfirm visible={ending} onCancel={() => setEnding(false)} />
      <View style={{ alignItems: 'center', gap: theme.ui.space.section, paddingVertical: theme.ui.space.section }}>
        {/* The ring empties as the hold or the rest runs down: the time left at a glance. */}
        <Ring
          size={size}
          value={s.session.phase === 'rest' ? (s.exercise && s.exercise.restSeconds > 0 ? s.restLeft / s.exercise.restSeconds : 0) : e?.timed ? Math.max(0, (e.target - held) / e.target) : 1}
          label={String(s.session.phase === 'rest' ? s.restLeft : e?.timed ? Math.max(0, (e.target ?? 0) - held) : e?.target ?? '')}
          sub={s.session.phase === 'rest' ? copy.rest : e?.timed ? 'seconds' : 'reps'}
        />
        <Txt variant="display" style={{ textAlign: 'center' }}>{s.session.phase === 'rest' ? s.exercise?.name ?? '' : e?.name}</Txt>
        <Txt muted>Round {s.session.setIndex + 1} of {e?.sets}</Txt>
      </View>
      {s.session.phase === 'rest' ? (
        <Button label={copy.skip} kind="secondary" {...act('skip-rest')} onPress={s.skipRest} />
      ) : e?.timed && !running ? (
        <Button label={held > 0 ? 'Resume' : copy.start} {...act('start-hold')} onPress={() => setRunning(true)} />
      ) : e?.timed ? (
        <Button label="Pause" kind="secondary" {...act('pause-hold')} onPress={() => setRunning(false)} />
      ) : (
        <Button label={copy.logSet} {...act('log-set')} onPress={() => e && s.completeSet(e.target, null)} />
      )}
      <ProgressLine value={s.progress} />
    </Page>
  );
};
