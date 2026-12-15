import { Badge, Checkbox, EmptyState, ListGroup, ListRow, Page, Row, ScreenTitle, StatTile, Txt } from 'appgenome';
import { dayKey, formatDay } from '../data/dates';
import { careEntry, onScheduleCount, todayTasks, type Task, type TaskState } from '../data/schedule';
import { useStore } from '../data/store';
import { amountText } from '../data/units';

const GROUPS: { state: TaskState; title: string }[] = [
  { state: 'overdue', title: 'Overdue' },
  { state: 'due', title: 'Due today' },
  { state: 'done', title: 'Done today' },
];

const TaskRowItem = ({ task, last, onOpen }: { task: Task; last: boolean; onOpen: (id: string) => void }) => {
  const { data, dispatch } = useStore();
  const today = dayKey();
  const { plant, kind, state } = task;
  const verb = kind === 'water' ? 'watered' : 'fed';
  const subtitle = kind === 'water' ? `Water · ${amountText(plant.waterMl, data.settings.unit)}` : `Feed · every ${plant.feedEvery} weeks`;
  const toggle = (checked: boolean) =>
    dispatch(checked ? { type: 'log', entry: careEntry(plant, kind, today) } : { type: 'unlog', plantId: plant.id, kind, date: today });
  return (
    <ListRow
      title={plant.name}
      subtitle={subtitle}
      onPress={() => onOpen(plant.id)}
      last={last}
      done={state === 'done'}
      leadingControl={<Checkbox label={`Mark ${plant.name} ${verb} today`} labelHidden checked={state === 'done'} onChange={toggle} />}
      trailing={
        state === 'overdue' ? (
          <Badge tone="danger" value={`${task.late} ${task.late === 1 ? 'day' : 'days'} late`} />
        ) : state === 'done' ? (
          <Badge tone="success" value="Done" />
        ) : (
          <Txt variant="caption" muted>
            Due today
          </Txt>
        )
      }
    />
  );
};

export const Today = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const { data } = useStore();
  const today = dayKey();
  const tasks = todayTasks(data, today);
  const onSchedule = onScheduleCount(data, today);
  const toDo = tasks.filter((t) => t.state !== 'done').length;
  return (
    <Page>
      <ScreenTitle overline={formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })} title="Today" />
      <Row gap="inline">
        <StatTile label="On schedule" value={onSchedule} unit={`of ${data.plants.length}`} tone={onSchedule === data.plants.length ? 'success' : 'warning'} caption="no care overdue" />
        <StatTile label="To do" value={toDo} caption={toDo === 1 ? 'care task' : 'care tasks'} />
      </Row>
      {tasks.length === 0 ? (
        <EmptyState icon="check" title="Nothing due today" body="Every plant is on schedule. Next care is on the Week tab." />
      ) : (
        GROUPS.map((group) => {
          const rows = tasks.filter((t) => t.state === group.state);
          if (rows.length === 0) return null;
          return (
            <ListGroup key={group.state} title={group.title}>
              {rows.map((task, i) => (
                <TaskRowItem key={`${task.plant.id}-${task.kind}`} task={task} last={i === rows.length - 1} onOpen={onOpen} />
              ))}
            </ListGroup>
          );
        })
      )}
    </Page>
  );
};
