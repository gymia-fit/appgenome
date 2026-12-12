import { View } from 'react-native';
import { Bars, Card, ListRow, NumberTicker, ProgressLine, Row, ScreenTitle, SectionHeader, StatTile, Txt, useTheme } from '../../../src/ui';
import { Illustration } from '../art';
import { ListTile } from '../look';
import { dateOf, dayFrom, doneSeries, streak } from '../model';
import { Screen } from '../parts';
import { useTodo } from '../store';

const WEEK = 7;
const FORTNIGHT = 14;

export const StatsScreen = () => {
  const theme = useTheme();
  const { state } = useTodo();
  const days = doneSeries(state, FORTNIGHT);
  const thisWeek = days.slice(-WEEK);
  const lastWeek = days.slice(0, WEEK);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const week = sum(thisWeek);
  const run = streak(state);
  const open = state.tasks.filter((t) => !t.done).length;
  const total = state.tasks.filter((t) => t.done).length;
  const best = Math.max(0, ...days);
  const start = dateOf(dayFrom(1 - FORTNIGHT)).toLocaleDateString('en', { day: 'numeric', month: 'short' });

  if (total === 0) {
    return (
      <Screen>
        <ScreenTitle title="Stats" />
        <View style={{ alignItems: 'center', gap: theme.ui.space.stack }}>
          <Illustration kind="stats" label="Empty charts" />
          <Txt variant="title">Your numbers start here</Txt>
          <Txt muted style={{ textAlign: 'center' }}>Finish a task and this page comes to life.</Txt>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle overline="How it is going" title="Stats" />
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile label="Streak" value={run} unit={run === 1 ? 'day' : 'days'} />
        <StatTile label="This week" value={week} delta={week - sum(lastWeek)} series={thisWeek} />
      </Row>
      <Row style={{ alignItems: 'stretch' }}>
        <StatTile label="Still open" value={open} better="down" />
        <StatTile label="Best day" value={best} />
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="headline">Done per day</Txt>
          <NumberTicker value={sum(days)} variant="title" />
        </Row>
        {/* A count per day is a bar each. The chart draws no name of its own: the wrapper says what it shows. */}
        <View accessible accessibilityRole="image" accessibilityLabel={`Tasks done per day over two weeks: ${days.join(', ')}`}>
          <Bars values={days} size="md" />
        </View>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="micro">{start}</Txt>
          <Txt variant="micro">Today</Txt>
        </Row>
      </Card>

      <SectionHeader title="By list" />
      <Card list>
        {state.lists.map((l, i) => {
          const mine = state.tasks.filter((t) => t.listId === l.id);
          const done = mine.filter((t) => t.done).length;
          return (
            <ListRow
              key={l.id}
              leading={<ListTile icon={l.icon} color={l.color} />}
              title={l.name}
              subtitle={mine.length ? `${done} of ${mine.length} done` : 'Empty'}
              trailing={
                <View style={{ width: theme.ui.column.narrow }}>
                  <ProgressLine value={mine.length ? done / mine.length : 0} />
                </View>
              }
              last={i === state.lists.length - 1}
            />
          );
        })}
      </Card>
    </Screen>
  );
};
