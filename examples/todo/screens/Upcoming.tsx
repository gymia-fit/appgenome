import { useState } from 'react';
import { EmptyState, ScreenTitle, SectionHeader, WeekStrip } from '../../../src/ui';
import { dateOf, dayFrom, dueLabel, sortTasks } from '../model';
import { useUi } from '../nav';
import { Screen, TaskGroup } from '../parts';
import { useTodo } from '../store';

const WEEK = 7;

export const UpcomingScreen = () => {
  const { state } = useTodo();
  const ui = useUi();
  const [picked, setPicked] = useState<string | null>(null);
  const today = dayFrom(0);
  const open = state.tasks.filter((t) => !t.done);
  const days = Array.from({ length: WEEK }, (_, i) => dayFrom(i));
  const onDay = (d: string) => sortTasks(open.filter((t) => t.due === d), 'priority');
  const strip = days.map((d) => {
    const date = dateOf(d);
    return {
      key: d,
      weekday: date.toLocaleDateString('en', { weekday: 'short' }),
      day: String(date.getDate()),
      count: onDay(d).length,
      today: d === today,
    };
  });
  const last = days[days.length - 1] ?? today;
  const later = sortTasks(open.filter((t) => t.due !== null && t.due > last), 'due');
  const someday = open.filter((t) => t.due === null);

  const groups = picked
    ? [{ key: picked, title: dueLabel(picked), tasks: onDay(picked) }]
    : [
        ...days.map((d) => ({ key: d, title: dueLabel(d), tasks: onDay(d) })),
        { key: 'later', title: 'Later', tasks: later },
        { key: 'someday', title: 'Someday', tasks: someday },
      ].filter((g) => g.tasks.length > 0);

  return (
    <Screen>
      <ScreenTitle overline="Next seven days" title="Upcoming" />
      <WeekStrip days={strip} selected={picked ?? undefined} onSelect={(k) => setPicked((p) => (p === k ? null : k))} />
      {picked && groups[0]?.tasks.length === 0 ? (
        <EmptyState
          icon="classes"
          title={`${dueLabel(picked)} is free`}
          body="Nothing planned yet."
          action="Plan something"
          onAction={() => ui.quickAdd({ due: picked })}
        />
      ) : null}
      {groups
        .filter((g) => g.tasks.length > 0)
        .flatMap((g) => [
          <SectionHeader key={`${g.key}-h`} title={g.title} action={picked ? 'Show all' : undefined} onAction={picked ? () => setPicked(null) : undefined} />,
          <TaskGroup key={`${g.key}-t`} tasks={g.tasks} />,
        ])}
    </Screen>
  );
};
