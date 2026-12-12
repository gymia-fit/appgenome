import { useEffect, useState } from 'react';
import { Button, Field, Sheet, TextField } from '../../../src/ui';
import { dayFrom, dueLabel, makeTask, PRIORITIES, type Priority } from '../model';
import { useTodo } from '../store';

type When = 'today' | 'tomorrow' | 'week' | 'someday' | 'picked';

/** Quick add: a title and, if you like, when and how urgent. Everything else waits for the task's own screen. */
export const QuickAddSheet = ({
  visible,
  preset,
  onClose,
  onAdded,
}: {
  visible: boolean;
  preset: { listId?: string; due?: string | null };
  onClose: () => void;
  onAdded: (listName: string) => void;
}) => {
  const { state, dispatch } = useTodo();
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState<When>('today');
  const [priority, setPriority] = useState<Priority>('none');
  const picked = preset.due && ![dayFrom(0), dayFrom(1), dayFrom(7)].includes(preset.due) ? preset.due : null;

  // Each opening starts from what the screen behind suggests.
  const presetDue = preset.due;
  useEffect(() => {
    if (!visible) return;
    setTitle('');
    setPriority('none');
    const d = presetDue;
    setWhen(d === undefined || d === dayFrom(0) ? 'today' : d === null ? 'someday' : d === dayFrom(1) ? 'tomorrow' : d === dayFrom(7) ? 'week' : 'picked');
  }, [visible, presetDue]);

  const options: { value: When; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: 'tomorrow', label: 'Tomorrow' },
    { value: 'week', label: 'Next week' },
    { value: 'someday', label: 'Someday' },
    ...(picked ? [{ value: 'picked' as const, label: dueLabel(picked) }] : []),
  ];
  const due = { today: dayFrom(0), tomorrow: dayFrom(1), week: dayFrom(7), someday: null, picked }[when];
  const listId = preset.listId ?? state.settings.defaultList;
  const listName = state.lists.find((l) => l.id === listId)?.name ?? 'Inbox';

  const add = () => {
    const clean = title.trim();
    if (!clean) return;
    dispatch({ type: 'add', task: makeTask({ title: clean, due, priority, listId }) });
    onAdded(listName);
  };

  return (
    <Sheet visible={visible} title={`New task in ${listName}`} onClose={onClose}>
      <TextField label="What needs doing?" value={title} onChangeText={setTitle} placeholder="Call the plumber" onSubmit={add} autoFocus returnKeyType="done" autoCapitalize="sentences" maxLength={120} />
      <Field ask="pick" label="When" options={options} value={when} onChange={setWhen} />
      <Field ask="pick" label="Priority" options={PRIORITIES} value={priority} onChange={setPriority} />
      <Button label="Add task" onPress={add} disabled={!title.trim()} />
    </Sheet>
  );
};
