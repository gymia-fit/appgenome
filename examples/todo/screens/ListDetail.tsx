import { useState } from 'react';
import { View } from 'react-native';
import { Button, Dialog, EmptyState, Field, Txt, useTheme } from '../../../src/ui';
import { Illustration } from '../art';
import { ListTile } from '../look';
import { applyFilter, FILTERS, INBOX, sortTasks, SORTS, type Filter, type Sort } from '../model';
import { useUi } from '../nav';
import { BackBar, Screen, TaskGroup } from '../parts';
import { useTodo } from '../store';

export const ListDetailScreen = ({ id }: { id: string }) => {
  const theme = useTheme();
  const { state, dispatch } = useTodo();
  const ui = useUi();
  const [filter, setFilter] = useState<Filter>('active');
  const [sort, setSort] = useState<Sort>('due');
  const [confirm, setConfirm] = useState(false);
  const list = state.lists.find((l) => l.id === id);
  if (!list) {
    return (
      <>
        <BackBar />
        <Screen>
          <EmptyState icon="menu" title="This list is gone" body="It may have been deleted." action="Back to lists" onAction={ui.back} />
        </Screen>
      </>
    );
  }
  const mine = state.tasks.filter((t) => t.listId === id);
  const shown = sortTasks(applyFilter(mine, filter), sort);
  const open = mine.filter((t) => !t.done).length;

  return (
    <>
      <BackBar />
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.stack }}>
          <ListTile icon={list.icon} color={list.color} />
          <View style={{ flex: 1 }}>
            <Txt variant="display" numberOfLines={1}>{list.name}</Txt>
            <Txt variant="caption">{open === 0 ? 'Nothing open' : `${open} open`}</Txt>
          </View>
        </View>
        <Field ask="pick" label="Show" options={FILTERS} value={filter} onChange={setFilter} />
        <Field ask="pick" label="Sort by" options={SORTS} value={sort} onChange={setSort} />
        {shown.length > 0 ? (
          <TaskGroup tasks={shown} showList={false} />
        ) : mine.length === 0 ? (
          <View style={{ alignItems: 'center', gap: theme.ui.space.stack }}>
            <Illustration kind="list" label="An empty list" />
            <Txt variant="title">A fresh list</Txt>
            <Txt muted style={{ textAlign: 'center' }}>Add the first thing with the plus button.</Txt>
          </View>
        ) : (
          <EmptyState
            icon="success"
            title={filter === 'done' ? 'Nothing done yet' : 'All done here'}
            body={filter === 'done' ? 'Finished tasks show up here.' : 'Every task in this list is finished.'}
            action={filter === 'done' ? 'Show what is left' : 'Show done'}
            onAction={() => setFilter(filter === 'done' ? 'active' : 'done')}
          />
        )}
        {list.id === INBOX ? null : <Button label="Delete list" kind="ghost" onPress={() => setConfirm(true)} />}
      </Screen>
      <Dialog
        visible={confirm}
        title={`Delete ${list.name}?`}
        body={mine.length > 0 ? `Its ${mine.length} ${mine.length === 1 ? 'task moves' : 'tasks move'} to the Inbox.` : 'It is empty.'}
        confirm="Delete"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          dispatch({ type: 'removeList', id: list.id });
          ui.back();
          ui.toast(`${list.name} deleted`);
        }}
      />
    </>
  );
};
