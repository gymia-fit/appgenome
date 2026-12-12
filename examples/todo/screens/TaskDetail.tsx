import { useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  Calendar,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  ProgressLine,
  Row,
  SectionHeader,
  TextField,
  Txt,
  useTheme,
} from '../../../src/ui';
import { allTags, dueLabel, isOverdue, newId, PRIORITIES, type Task } from '../model';
import { useUi } from '../nav';
import { BackBar, Screen, useToggleTask } from '../parts';
import { useTodo } from '../store';

export const TaskDetailScreen = ({ id }: { id: string }) => {
  const theme = useTheme();
  const { state, dispatch } = useTodo();
  const ui = useUi();
  const toggle = useToggleTask();
  const [confirm, setConfirm] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newStep, setNewStep] = useState('');
  const task = state.tasks.find((t) => t.id === id);
  if (!task) {
    return (
      <>
        <BackBar />
        <Screen>
          <EmptyState icon="search" title="This task is gone" body="It may have been deleted." action="Go back" onAction={ui.back} />
        </Screen>
      </>
    );
  }
  const set = (patch: Partial<Omit<Task, 'id'>>) => dispatch({ type: 'update', id: task.id, patch });
  const tagOptions = [...new Set([...allTags(state), ...task.tags])].map((t) => ({ value: t, label: `#${t}` }));
  const stepsDone = task.subtasks.filter((s) => s.done).length;
  const addTag = () => {
    const tag = newTag.trim().replace(/^#/, '').toLowerCase();
    if (tag && !task.tags.includes(tag)) set({ tags: [...task.tags, tag] });
    setNewTag('');
  };
  const addStep = () => {
    const title = newStep.trim();
    if (title) set({ subtasks: [...task.subtasks, { id: newId('s'), title, done: false }] });
    setNewStep('');
  };
  const remove = () => {
    const index = state.tasks.findIndex((t) => t.id === task.id);
    setConfirm(false);
    dispatch({ type: 'remove', id: task.id });
    ui.back();
    ui.toast('Task deleted', () => dispatch({ type: 'restore', task, index }));
  };

  return (
    <>
      <BackBar trailing={<IconButton icon="delete" label="Delete task" onPress={() => setConfirm(true)} />} />
      <Screen>
        <TextField label="Task" value={task.title} onChangeText={(title) => set({ title })} />
        <Txt variant="caption" color={isOverdue(task) ? theme.colors.danger : undefined}>
          {task.done ? `Done ${task.doneOn ? dueLabel(task.doneOn).toLowerCase() : ''}`.trim() : task.due ? `Due ${dueLabel(task.due).toLowerCase()}` : 'No date yet'}
        </Txt>
        <Button label={task.done ? 'Mark as not done' : 'Mark as done'} kind={task.done ? 'secondary' : 'primary'} onPress={() => toggle(task)} />

        <TextField label="Notes" value={task.notes} onChangeText={(notes) => set({ notes })} placeholder="Anything worth remembering" multiline />

        <SectionHeader title="Steps" />
        <Card>
          {task.subtasks.length > 0 ? (
            <View style={{ gap: theme.ui.space.tight }}>
              <Txt variant="caption">{`${stepsDone} of ${task.subtasks.length} done`}</Txt>
              <ProgressLine value={stepsDone / task.subtasks.length} />
            </View>
          ) : null}
          {task.subtasks.map((s) => (
            <Row key={s.id}>
              <View style={{ flex: 1 }}>
                <Checkbox checked={s.done} label={s.title} onChange={(done) => set({ subtasks: task.subtasks.map((x) => (x.id === s.id ? { ...x, done } : x)) })} />
              </View>
              <IconButton icon="close" label={`Remove ${s.title}`} onPress={() => set({ subtasks: task.subtasks.filter((x) => x.id !== s.id) })} />
            </Row>
          ))}
          <TextField label="Add a step" value={newStep} onChangeText={setNewStep} placeholder="Then press enter" onSubmit={addStep} />
        </Card>

        <SectionHeader title="When" />
        <Card>
          <Calendar value={task.due} onChange={(due) => set({ due })} marks={state.tasks.filter((t) => !t.done && t.due).map((t) => t.due as string)} />
          {task.due ? <Button label="Clear the date" kind="ghost" onPress={() => set({ due: null })} /> : null}
        </Card>

        <Field ask="pick" label="Priority" options={PRIORITIES} value={task.priority} onChange={(priority) => set({ priority })} />
        <Field ask="pick" label="List" options={state.lists.map((l) => ({ value: l.id, label: l.name }))} value={task.listId} onChange={(listId) => set({ listId })} />

        {tagOptions.length > 0 ? <Field ask="multi" label="Tags" options={tagOptions} value={task.tags} onChange={(tags) => set({ tags })} /> : null}
        <TextField label="New tag" value={newTag} onChangeText={setNewTag} placeholder="errand, team…" onSubmit={addTag} />
      </Screen>
      <Dialog
        visible={confirm}
        title="Delete this task?"
        body={`“${task.title}” and its steps will be removed.`}
        confirm="Delete"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={remove}
      />
    </>
  );
};
