import { useState, type ComponentProps, type ReactNode } from 'react';
import { BackButton, Card, Checkbox, Enter, Exit, haptic, Icon, ListRow, Page, TopBar, useMainAction, useTheme } from '../../src/ui';
import { priorityColor } from './look';
import { dueLabel, isOverdue, type Task } from './model';
import { useFloating, useUi } from './nav';
import { useTodo } from './store';

/** A screen's scrolling body: the library's Page, with the new-task button (where it floats) and the snackbar stacked in its slots. */
export const Screen = (props: Omit<ComponentProps<typeof Page>, 'fab' | 'snackbar'>) => {
  const { snackbar } = useFloating();
  const { floating } = useMainAction();
  return <Page {...props} fab={floating} snackbar={snackbar} />;
};

/** Top bar of a detail screen: a way back, optional actions, and the new-task button where the platform puts it in the bar (iOS). */
export const BackBar = ({ trailing }: { trailing?: ReactNode }) => {
  const ui = useUi();
  const { inBar } = useMainAction();
  return <TopBar leading={<BackButton onPress={ui.back} />} trailing={inBar || trailing ? <>{trailing}{inBar}</> : undefined} />;
};

/** Completes or reopens a task, with Undo in the snackbar. */
export const useToggleTask = () => {
  const { dispatch } = useTodo();
  const ui = useUi();
  return (task: Task) => {
    dispatch({ type: 'toggle', id: task.id });
    const undo = () => dispatch({ type: 'update', id: task.id, patch: { done: task.done, doneOn: task.doneOn } });
    ui.toast(task.done ? 'Back on your list' : 'Nice, that is done', undo);
  };
};

export const TaskRow = ({ task, last, showList = true }: { task: Task; last?: boolean; showList?: boolean }) => {
  const theme = useTheme();
  const { state } = useTodo();
  const ui = useUi();
  const toggle = useToggleTask();
  // The mark fills at once and the row leaves in the brand's exit motion; then the task moves (to Done today, or back).
  const [leaving, setLeaving] = useState(false);
  const shown = leaving ? !task.done : task.done;
  const list = state.lists.find((l) => l.id === task.listId);
  const steps = task.subtasks.length ? `${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length} steps` : null;
  const when = task.done ? 'Done' : task.due ? (isOverdue(task) ? `Late · ${dueLabel(task.due)}` : dueLabel(task.due)) : null;
  const subtitle = [when, showList ? list?.name : null, steps, ...task.tags.map((t) => `#${t}`)].filter(Boolean).join(' · ');
  const complete = () => {
    if (leaving) return;
    if (!task.done) haptic(theme, 'confirm');
    setLeaving(true);
  };
  return (
    <Exit
      show={!leaving}
      onExited={() => {
        setLeaving(false);
        toggle(task);
      }}
    >
      <ListRow
        leadingControl={<Checkbox checked={shown} label={`${shown ? 'Reopen' : 'Complete'} ${task.title}`} onChange={complete} labelHidden />}
        title={task.title}
        subtitle={subtitle || undefined}
        done={shown}
        trailing={task.priority !== 'none' && !shown ? <Icon name="flag" size="sm" color={priorityColor(theme, task.priority)} /> : undefined}
        onPress={() => ui.push({ name: 'task', id: task.id })}
        last={last}
      />
    </Exit>
  );
};

/** Tasks as one grouped card of rows, each arriving in turn. */
export const TaskGroup = ({ tasks, showList }: { tasks: readonly Task[]; showList?: boolean }) => (
  <Card list>
    {tasks.map((t, i) => (
      <Enter key={t.id} index={i}>
        <TaskRow task={t} last={i === tasks.length - 1} showList={showList} />
      </Enter>
    ))}
  </Card>
);
