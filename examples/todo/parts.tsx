import { useState, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';
import { BackButton, Card, Enter, haptic, Icon, ListRow, Page, Selectable, Tap, TopBar, useTheme } from '../../src/ui';
import { priorityColor } from './look';
import { dueLabel, isOverdue, type Task } from './model';
import { useFloating, useUi } from './nav';
import { useTodo } from './store';

/** A screen's scrolling body: the library's Page, with the new-task button and the snackbar stacked in its slots. */
export const Screen = (props: Omit<ComponentProps<typeof Page>, 'fab' | 'snackbar'>) => {
  const { fab, snackbar } = useFloating();
  return <Page {...props} fab={fab} snackbar={snackbar} />;
};

/** Top bar of a detail screen: a way back, and optional actions. */
export const BackBar = ({ trailing }: { trailing?: ReactNode }) => {
  const ui = useUi();
  return <TopBar leading={<BackButton onPress={ui.back} />} trailing={trailing} />;
};

/**
 * The round (or square, by gene) mark that completes a task. The library's
 * Checkbox always draws its label next to the box, so a row's own mark is drawn
 * here from the same tokens and moves with the brand's select motion.
 */
export const CheckMark = ({ done, label, onPress }: { done: boolean; label: string; onPress: () => void }) => {
  const theme = useTheme();
  const box = theme.ui.icon.lg;
  const round = theme.genes.checkbox?.shape !== 'square';
  return (
    <Tap role="checkbox" checked={done} label={label} onPress={onPress}>
      <Selectable on={done}>
        <View
          style={{
            width: box,
            height: box,
            borderRadius: round ? box / 2 : theme.shape.checkbox,
            borderWidth: done ? 0 : theme.ui.track.line,
            borderColor: theme.system.border.strong,
            backgroundColor: done ? theme.colors.accent : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {done ? <Icon name="check" size="sm" color={theme.colors.onAccent} /> : null}
        </View>
      </Selectable>
    </Tap>
  );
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
  // The mark fills at once; the task leaves the list after the brand's select motion has played.
  const [pending, setPending] = useState(false);
  const shown = pending ? !task.done : task.done;
  const list = state.lists.find((l) => l.id === task.listId);
  const steps = task.subtasks.length ? `${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length} steps` : null;
  const when = task.done ? 'Done' : task.due ? (isOverdue(task) ? `Late · ${dueLabel(task.due)}` : dueLabel(task.due)) : null;
  const subtitle = [when, showList ? list?.name : null, steps, ...task.tags.map((t) => `#${t}`)].filter(Boolean).join(' · ');
  const complete = () => {
    if (pending) return;
    if (!task.done) haptic(theme, 'confirm');
    const wait = theme.ui.motion.roles.select.duration;
    if (wait === 0) return toggle(task);
    setPending(true);
    setTimeout(() => {
      setPending(false);
      toggle(task);
    }, wait);
  };
  return (
    <ListRow
      leading={<CheckMark done={shown} label={`${shown ? 'Reopen' : 'Complete'} ${task.title}`} onPress={complete} />}
      title={task.title}
      subtitle={subtitle || undefined}
      trailing={task.priority !== 'none' && !task.done ? <Icon name="flag" size="sm" color={priorityColor(theme, task.priority)} /> : undefined}
      onPress={() => ui.push({ name: 'task', id: task.id })}
      last={last}
    />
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
