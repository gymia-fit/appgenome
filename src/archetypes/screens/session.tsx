import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useSessionModel, useTrainModel } from '../../domain/fitness/models';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Page, ProgressLine, Row, Txt } from '../ui/primitives';

/** Shown by both session archetypes when nothing is running yet. */
const Chooser = ({ styles }: { styles: string[] }) => {
  const train = useTrainModel();
  const nav = useNav();
  const theme = useTheme();
  const { copy } = useApp();
  const list = train.workouts.filter((w) => styles.includes(w.style));
  return (
    <Page>
      {nav.canGoBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={nav.back} style={{ alignSelf: 'flex-start', minHeight: theme.system.size.touch, justifyContent: 'center' }}>
          <Txt color={theme.colors.accent} style={{ fontWeight: theme.ui.weight.bold }}>✕ Close</Txt>
        </Pressable>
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
  const nav = useNav();
  const { copy } = useApp();
  const theme = useTheme();
  const [note, setNote] = useState('');
  return (
    <Page>
      <Txt variant="display">{copy.doneTitle}</Txt>
      <Txt muted>{copy.doneBody}</Txt>
      <Card>
        <Txt variant="label">Sets logged</Txt>
        <Txt variant="number">{s.session?.sets.length ?? 0}</Txt>
      </Card>
      {withNote ? (
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="How did it feel?"
          placeholderTextColor={theme.colors.textMuted}
          multiline
          accessibilityLabel="Session note"
          style={[theme.type.body, { minHeight: theme.ui.chart.sm, padding: theme.ui.space.stack, borderRadius: theme.shape.surface, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 }]}
        />
      ) : null}
      <Button label={copy.finish} onPress={() => { void s.finish(note); nav.switchTo('home'); }} />
    </Page>
  );
};

const Stepper = ({ label, value, step, onChange, suffix }: { label: string; value: number; step: number; onChange: (v: number) => void; suffix: string }) => {
  const theme = useTheme();
  const btn = (text: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'Increase' : 'Decrease'} ${label}`}
      onPress={() => onChange(Math.max(0, value + delta))}
      style={{ width: theme.system.size.button, height: theme.system.size.button, borderRadius: theme.shape.button, backgroundColor: theme.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}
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
  const theme = useTheme();
  const nav = useNav();
  const { copy } = useApp();
  const [load, setLoad] = useState(40);
  const [reps, setReps] = useState(5);
  useEffect(() => {
    if (s.exercise) setReps(s.exercise.target);
  }, [s.exercise]);

  if (!s.active || !s.session) return <Chooser styles={['strength', 'conditioning']} />;
  if (s.session.phase === 'done') return <Finish withNote={false} />;
  const e = s.exercise!;
  return (
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt variant="label">{s.session.workout.title}</Txt>
        <Pressable accessibilityRole="button" onPress={() => { s.abandon(); nav.back(); }}>
          <Txt variant="label" color={theme.colors.danger}>End</Txt>
        </Pressable>
      </Row>
      <ProgressLine value={s.progress} />
      {s.session.phase === 'rest' ? (
        <Card tone="alt" style={{ alignItems: 'center', paddingVertical: theme.ui.space.section }}>
          <Txt variant="label">{copy.rest}</Txt>
          <Txt variant="number" style={{ fontSize: theme.ui.type.timer.size, lineHeight: theme.ui.type.timer.lineHeight }}>{s.restLeft}</Txt>
          <Button label={copy.skip} kind="secondary" onPress={s.skipRest} />
        </Card>
      ) : (
        <>
          <View>
            <Txt variant="label">Set {s.session.setIndex + 1} of {e.sets}</Txt>
            <Txt variant="display" style={{ fontSize: theme.ui.type.timerSub.size, lineHeight: theme.ui.type.timerSub.lineHeight }}>{e.name}</Txt>
            <Txt muted>Target {e.target}{e.timed ? ' s' : ' reps'} · rest {e.restSeconds}s</Txt>
          </View>
          <Row gap="inline">
            {e.timed ? null : <Stepper label="Load" value={load} step={2.5} onChange={setLoad} suffix="kg" />}
            <Stepper label={e.timed ? 'Seconds' : 'Reps'} value={reps} step={1} onChange={setReps} suffix="" />
          </Row>
          <Button label={copy.logSet} onPress={() => s.completeSet(reps, e.timed ? null : load)} />
        </>
      )}
      {s.nextExercise ? <Txt muted>Next: {s.nextExercise.name}</Txt> : null}
      <Pressable accessibilityRole="button" onPress={s.skipExercise}>
        <Txt variant="label">Skip exercise</Txt>
      </Pressable>
    </Page>
  );
};

/* ---------- session.flow: one pose at a time, guided hold, breathing room ---------- */

export const SessionFlow = () => {
  const s = useSessionModel();
  const theme = useTheme();
  const nav = useNav();
  const { copy } = useApp();
  const [held, setHeld] = useState(0);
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
        <Pressable accessibilityRole="button" onPress={() => { s.abandon(); nav.back(); }}>
          <Txt muted>Close</Txt>
        </Pressable>
      </Row>
      <View style={{ alignItems: 'center', gap: theme.ui.space.section, paddingVertical: theme.ui.space.section }}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: theme.ui.ring.stroke,
            borderColor: s.session.phase === 'rest' ? theme.colors.border : theme.colors.accent,
            backgroundColor: theme.colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
            padding: theme.ui.space.inset,
          }}
        >
          {s.session.phase === 'rest' ? (
            <>
              <Txt variant="title">{copy.rest}</Txt>
              <Txt variant="number">{s.restLeft}</Txt>
            </>
          ) : (
            <>
              <Txt variant="number">{e?.timed ? Math.max(0, (e.target ?? 0) - held) : e?.target}</Txt>
              <Txt muted>{e?.timed ? 'seconds' : 'reps'}</Txt>
            </>
          )}
        </View>
        <Txt variant="display" style={{ textAlign: 'center' }}>{s.session.phase === 'rest' ? s.exercise?.name ?? '' : e?.name}</Txt>
        <Txt muted>Round {s.session.setIndex + 1} of {e?.sets}</Txt>
      </View>
      {s.session.phase === 'rest' ? (
        <Button label={copy.skip} kind="secondary" onPress={s.skipRest} />
      ) : e?.timed && !running ? (
        <Button label={held > 0 ? 'Resume' : copy.start} onPress={() => setRunning(true)} />
      ) : e?.timed ? (
        <Button label="Pause" kind="secondary" onPress={() => setRunning(false)} />
      ) : (
        <Button label={copy.logSet} onPress={() => e && s.completeSet(e.target, null)} />
      )}
      <ProgressLine value={s.progress} />
    </Page>
  );
};
