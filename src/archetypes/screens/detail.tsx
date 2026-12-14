import { useState } from 'react';
import { useFitnessApp } from '../../domain/fitness/copy';
import { View } from 'react-native';
import { useClassModel, useExerciseModel, useLogModel, useProfileModel, useProgramsModel, useTrainModel, useWorkoutModel } from '../../domain/fitness/models';
import { loadIn } from '../../domain/fitness/insights';

import { useNav, useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { useActions } from '../../runtime/app-context';
import { Button, Card, Page, ProgressLine, Row, Txt, shortDate, timeOf } from '../ui/primitives';
import { Icon, IconTile, ListRow, SectionHeader } from '../ui/kit';
import { Avatar, Badge, Banner, Dialog, EmptyState, Snackbar, useSnackbar } from '../ui/controls';
import { CapacityBar, LineChart } from '../ui/charts';
import { StatTile, Timeline, haptic } from '../ui/blocks';

/**
 * Detail pages. Each reads its id from the route (nav.go('workout', { id })),
 * so the same page serves a deep link, a notification or a tap in a list.
 */

const useId = () => useNav().route.params?.id;
const useUnits = () => useProfileModel().settings?.units ?? 'kg';

const Missing = ({ what }: { what: string }) => {
  const nav = useNavActions();
  return (
    <Page>
      <EmptyState icon="search" title={`${what} not found`} body="It may have been removed by the gym." action="Go back" onAction={nav.back} />
    </Page>
  );
};

/* ---------- workout.page: what's in it, what you did last time, start ---------- */

export const WorkoutPage = () => {
  const m = useWorkoutModel(useId());
  const act = useActions('workout');
  const nav = useNavActions();
  const theme = useTheme();
  const units = useUnits();
  const { copy } = useFitnessApp();
  const w = m.workout;
  if (!w) return <Missing what="Workout" />;
  const sets = w.exercises.reduce((sum, e) => sum + e.sets, 0);
  return (
    <Page>
      <View style={{ gap: theme.ui.space.inline }}>
        <Txt variant="label">{w.style} · {w.level}</Txt>
        <Txt variant="display">{w.title}</Txt>
        <Txt muted>{w.focus}{m.inProgram.length > 0 ? ` · part of ${m.inProgram.join(', ')}` : ''}</Txt>
      </View>
      <Row gap="inline">
        <StatTile label="Minutes" value={w.minutes} />
        <StatTile label="Sets" value={sets} />
        <StatTile label="Done" value={m.timesDone} unit={m.timesDone === 1 ? 'time' : 'times'} />
      </Row>
      <View style={{ gap: theme.ui.space.inline }}>
        <SectionHeader title="Exercises" />
        <Card list>
          {m.exercises.map(({ exercise: e, best, last }, i) => (
            <ListRow
              key={e.id}
              leading={<IconTile icon={e.timed ? 'timer' : 'strength'} />}
              title={e.name}
              subtitle={`${e.sets} × ${e.target}${e.timed ? ' s' : ''}${last ? ` · last ${last.load !== null ? `${loadIn(last.load, units)} ${units} × ` : ''}${last.value}` : ''}`}
              trailing={best !== null ? <Txt variant="caption">{`Best ${loadIn(best, units)}`}</Txt> : undefined}
              onPress={() => nav.go('exercise', { id: e.id })}
              last={i === m.exercises.length - 1}
            />
          ))}
        </Card>
      </View>
      <Button label={copy.start} {...act('start-workout')} onPress={() => { m.start(w.id); nav.go('session'); }} />
    </Page>
  );
};

/* ---------- exercise.page: cues, best, history ---------- */

export const ExercisePage = () => {
  const m = useExerciseModel(useId());
  const theme = useTheme();
  const units = useUnits();
  const e = m.exercise;
  if (!e) return <Missing what="Exercise" />;
  const loads = m.points.map((p) => p.load ?? p.value);
  const first = loads[0];
  const lastPoint = loads[loads.length - 1];
  return (
    <Page>
      <View style={{ gap: theme.ui.space.inline }}>
        <Txt variant="label">{e.muscle}</Txt>
        <Txt variant="display">{e.name}</Txt>
        <Txt muted>{e.sets} sets × {e.target}{e.timed ? ' seconds' : ' reps'} · rest {e.restSeconds} s</Txt>
      </View>
      <Row gap="inline">
        <StatTile label={e.timed ? 'Longest' : 'Best'} value={m.best !== null ? loadIn(m.best, units) : Math.max(0, ...m.points.map((p) => p.value))} unit={m.best !== null ? units : e.timed ? 's' : 'reps'} />
        <StatTile
          label="Change"
          value={first !== undefined && lastPoint !== undefined ? `${lastPoint - first >= 0 ? '+' : ''}${m.best !== null ? loadIn(lastPoint - first, units) : lastPoint - first}` : '–'}
          unit={m.best !== null ? units : undefined}
          series={loads}
        />
      </Row>
      {loads.length > 1 ? (
        <Card>
          <Txt variant="label">Best set per session</Txt>
          <LineChart values={loads} />
        </Card>
      ) : null}
      {e.cues && e.cues.length > 0 ? (
        <View style={{ gap: theme.ui.space.inline }}>
          <SectionHeader title="Form cues" />
          <Card>
            {e.cues.map((c) => (
              <Row key={c} gap="inline" style={{ alignItems: 'flex-start' }}>
                <Icon name="check" size="sm" color={theme.colors.brandText} />
                <Txt style={{ flex: 1 }}>{c}</Txt>
              </Row>
            ))}
          </Card>
        </View>
      ) : null}
      <View style={{ gap: theme.ui.space.inline }}>
        <SectionHeader title="History" />
        {m.recent.length === 0 ? (
          <Card>
            <EmptyState icon="timer" title="Not done yet" body="Your sets show up here after the first session." />
          </Card>
        ) : (
          <Card>
            <Timeline
              items={m.recent.map((p) => ({
                key: p.logId,
                time: shortDate(p.at),
                title: p.load !== null ? `${loadIn(p.load, units)} ${units} × ${p.value}` : `${p.value}${e.timed ? ' s' : ' reps'}`,
                done: true,
              }))}
            />
          </Card>
        )}
      </View>
    </Page>
  );
};

/* ---------- log.page: the session after it's done ---------- */

export const LogPage = () => {
  const m = useLogModel(useId());
  const theme = useTheme();
  const units = useUnits();
  const log = m.log;
  if (!log) return <Missing what="Session" />;
  return (
    <Page>
      <View style={{ gap: theme.ui.space.inline }}>
        <Txt variant="label">{shortDate(log.finishedAt)} · {timeOf(log.finishedAt)}</Txt>
        <Txt variant="display">{log.workoutTitle}</Txt>
        {log.note ? <Txt muted>“{log.note}”</Txt> : null}
      </View>
      <Row gap="inline">
        <StatTile label="Minutes" value={log.minutes} />
        <StatTile label="Volume" value={loadIn(log.volume, units)} />
        <StatTile label="Effort" value={log.effort ?? '–'} unit={log.effort ? '/10' : undefined} />
      </Row>
      {m.records.length > 0 ? (
        <Banner tone="success" title={m.records.length === 1 ? 'New record' : `${m.records.length} new records`} body={m.records.map((r) => `${r.name} ${loadIn(r.load, units)} ${units}`).join(' · ')} />
      ) : null}
      {m.byExercise.map((x) => (
        <View key={x.exerciseId} style={{ gap: theme.ui.space.inline }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="headline">{x.name}</Txt>
            {m.records.some((r) => r.exerciseId === x.exerciseId) ? <Badge value="PR" /> : null}
          </Row>
          <Card>
            {x.sets.map((s, i) => (
              <Row key={i} style={{ justifyContent: 'space-between' }}>
                <Txt muted>Set {i + 1}</Txt>
                <Txt style={{ fontVariant: ['tabular-nums'] }}>{s.load !== null ? `${loadIn(s.load, units)} ${units} × ${s.value}` : `${s.value}`}</Txt>
              </Row>
            ))}
          </Card>
        </View>
      ))}
    </Page>
  );
};

/* ---------- program.page: weeks, sessions, follow ---------- */

export const ProgramPage = () => {
  const id = useId();
  const m = useProgramsModel();
  const train = useTrainModel();
  const act = useActions('program');
  const nav = useNavActions();
  const theme = useTheme();
  // No id: the program the member follows, else the first.
  const p = m.programs.find((x) => x.id === (id ?? m.current?.id)) ?? (id === undefined ? m.programs[0] : undefined);
  if (!p) return <Missing what="Program" />;
  const current = m.current?.id === p.id ? m.current : null;
  return (
    <Page>
      <View style={{ gap: theme.ui.space.inline }}>
        <Txt variant="label">{p.weeks} weeks · {p.workoutIds.length} sessions a week</Txt>
        <Txt variant="display">{p.title}</Txt>
        <Txt muted>{p.blurb}</Txt>
      </View>
      {current ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="headline">Week {current.week} of {current.weeks}</Txt>
            <Txt variant="caption">{current.doneThisWeek}/{current.perWeek} this week</Txt>
          </Row>
          <ProgressLine value={current.progress} />
        </Card>
      ) : null}
      <View style={{ gap: theme.ui.space.inline }}>
        <SectionHeader title="Each week" />
        <Card list>
          {p.workoutIds.map((wid, i) => {
            const w = train.workoutById(wid);
            return w ? (
              <ListRow
                key={wid}
                leading={<IconTile icon={w.style} />}
                title={w.title}
                subtitle={`${w.minutes} min · ${w.focus}`}
                trailing={current && current.nextWorkoutId === wid ? <Badge value="Next" /> : undefined}
                onPress={() => nav.go('workout', { id: wid })}
                last={i === p.workoutIds.length - 1}
              />
            ) : null;
          })}
        </Card>
      </View>
      {current ? (
        <Button label="Leave program" kind="ghost" {...act('leave-program')} onPress={() => void m.enroll(null)} />
      ) : (
        <Button label="Follow this program" {...act('follow-program')} onPress={() => { haptic(theme); void m.enroll(p.id); }} />
      )}
    </Page>
  );
};

/* ---------- class.page: what, who, policy, book ---------- */

export const ClassPage = () => {
  const m = useClassModel(useId());
  const act = useActions('class');
  const theme = useTheme();
  const snack = useSnackbar();
  const [confirm, setConfirm] = useState(false);
  const c = m.gymClass;
  if (!c) return <Missing what="Class" />;
  const mine = c.bookedByMe || c.waitlistedByMe;
  const full = c.spotsLeft === 0;
  const toggle = () => {
    haptic(theme);
    void m.toggleBooking(c.id);
    snack.show(mine ? `Cancelled ${c.title}` : full ? `On the waitlist for ${c.title}` : `Booked ${c.title}, ${timeOf(c.startsAt)}`, () => void m.toggleBooking(c.id));
  };
  return (
    <View style={{ flex: 1 }}>
      <Page>
        <View style={{ gap: theme.ui.space.inline }}>
          <Txt variant="label">{shortDate(c.startsAt)} · {timeOf(c.startsAt)} · {c.durationMin} min</Txt>
          <Txt variant="display">{c.title}</Txt>
          <Row gap="inline">
            <Icon name="place" size="sm" color={theme.colors.onSurfaceMuted} />
            <Txt variant="caption">{c.room}</Txt>
          </Row>
        </View>
        {c.bookedByMe ? <Banner tone="success" title="You're booked" body={`Arrive 10 minutes early. Free cancellation until ${m.cancelHours} h before.`} /> : null}
        {c.waitlistedByMe ? <Banner title={`Waitlist position ${c.waitlistPosition ?? '–'}`} body="We book you automatically if a spot opens, and tell you." /> : null}
        <Txt>{c.description}</Txt>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="label">Spots</Txt>
            <Txt variant="caption">{full ? 'Full' : `${c.spotsLeft} of ${c.capacity} left`}</Txt>
          </Row>
          <CapacityBar used={c.booked} total={c.capacity} />
        </Card>
        {m.trainer ? (
          <View style={{ gap: theme.ui.space.inline }}>
            <SectionHeader title="Your coach" />
            <Card>
              <Row gap="stack">
                <Avatar name={m.trainer.name} />
                <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
                  <Txt variant="headline">{m.trainer.name}</Txt>
                  <Txt variant="caption">{m.trainer.role}</Txt>
                </View>
              </Row>
              <Txt muted>{m.trainer.bio}</Txt>
            </Card>
          </View>
        ) : null}
        <Txt variant="caption">Cancel up to {m.cancelHours} hours before at no cost. Later cancellations count as a visit.</Txt>
        {mine ? (
          <Button label={c.bookedByMe ? 'Cancel booking' : 'Leave waitlist'} kind="ghost" {...act('cancel-class')} onPress={() => (m.lateCancel ? setConfirm(true) : toggle())} />
        ) : (
          <Button label={full ? 'Join waitlist' : 'Book'} {...act('book-class')} onPress={toggle} />
        )}
      </Page>
      <Dialog
        visible={confirm}
        title="Late cancellation"
        body={`It's less than ${m.cancelHours} hours to the class, so this counts as a visit.`}
        confirm="Cancel anyway"
        cancel="Keep my spot"
        destructive
        onConfirm={() => { setConfirm(false); toggle(); }}
        onCancel={() => setConfirm(false)}
      />
      <Snackbar {...snack.props} />
    </View>
  );
};
