import { View } from 'react-native';
import { Banner, Card, ProgressLine, Ring, Row, ScreenTitle, SectionHeader, todayLine, Txt, useTheme } from '../../../src/ui';
import { Illustration } from '../art';
import { dayFrom, doneOn, greeting, overdue, tasksDueToday } from '../model';
import { useUi } from '../nav';
import { Screen, TaskGroup } from '../parts';
import { useTodo } from '../store';

/** The goal text's narrowest, in body-text widths, before it wraps under the ring. */
const GOAL_TEXT_EMS = 9;

export const TodayScreen = () => {
  const theme = useTheme();
  const { state, dispatch, brand } = useTodo();
  const ui = useUi();
  const today = dayFrom(0);
  const due = tasksDueToday(state);
  const late = overdue(state);
  const finished = doneOn(state, today);
  const goal = state.settings.dailyGoal;
  const share = goal > 0 ? finished.length / goal : 0;
  const left = due.length + late.length;

  return (
    <Screen>
      <ScreenTitle overline={todayLine()} title={greeting()} />

      <Card>
        {/* Wraps on a narrow screen: the words drop under the ring instead of squeezing beside it. */}
        <Row gap="inset" style={{ flexWrap: 'wrap' }}>
          <Ring value={Math.min(1, share)} size={theme.ui.ring.md} label={`${finished.length}/${goal}`} sub="done" />
          <View style={{ flex: 1, minWidth: (theme.type.body.fontSize ?? 0) * GOAL_TEXT_EMS, gap: theme.ui.space.tight }}>
            <Txt variant="headline">{share >= 1 ? 'Goal reached' : left === 0 ? 'All clear' : `${left} to go today`}</Txt>
            <Txt variant="caption">
              {share >= 1 ? 'Anything else today is a bonus.' : `Your goal is ${goal} a day. Change it in You.`}
            </Txt>
            <ProgressLine value={Math.min(1, share)} />
          </View>
        </Row>
      </Card>

      {late.length > 0 ? (
        <Banner
          tone="danger"
          title={late.length === 1 ? 'One task slipped' : `${late.length} tasks slipped`}
          body={late.length === 1 ? 'Move it to today, or open it to pick a new day.' : 'Move them to today, or open one to pick a new day.'}
          action={late.length === 1 ? 'Move it to today' : 'Move all to today'}
          onAction={() => {
            late.forEach((t) => dispatch({ type: 'update', id: t.id, patch: { due: today } }));
            ui.toast(late.length === 1 ? 'Moved to today' : `${late.length} moved to today`, () =>
              late.forEach((t) => dispatch({ type: 'update', id: t.id, patch: { due: t.due } })),
            );
          }}
        />
      ) : null}

      {late.length > 0 ? <SectionHeader title="Late" /> : null}
      {late.length > 0 ? <TaskGroup tasks={late} /> : null}

      <SectionHeader title="Today" />
      {due.length > 0 ? (
        <TaskGroup tasks={due} />
      ) : (
        <View style={{ alignItems: 'center', gap: theme.ui.space.stack }}>
          <Illustration kind="clear" label="A clear day" />
          <Txt variant="title">Nothing due today</Txt>
          <Txt muted style={{ textAlign: 'center' }}>{brand?.tagline ?? 'Enjoy it, or add something with the plus button.'}</Txt>
        </View>
      )}

      {state.settings.showDone && finished.length > 0 ? <SectionHeader title="Done today" /> : null}
      {state.settings.showDone && finished.length > 0 ? <TaskGroup tasks={finished} /> : null}
    </Screen>
  );
};
