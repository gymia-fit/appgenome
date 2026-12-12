import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  ChipGroup,
  EmptyState,
  Icon,
  ListRow,
  ScreenTitle,
  SearchField,
  SectionHeader,
  Sheet,
  Tap,
  TextField,
  Txt,
  useTheme,
} from '../../../src/ui';
import { LIST_GLYPHS, ListTile, listColor } from '../look';
import { allTags, INBOX, LIST_COLORS, LIST_ICONS, newId, search, type ListColor, type ListIcon } from '../model';
import { useUi } from '../nav';
import { Screen, TaskGroup } from '../parts';
import { useTodo } from '../store';

/** Lists, tags and search over everything. */
export const ListsScreen = () => {
  const { state } = useTodo();
  const ui = useUi();
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const results = search(state.tasks, query);
  const tags = allTags(state);
  const openCount = (id: string) => state.tasks.filter((t) => t.listId === id && !t.done).length;

  return (
    <Screen>
      <ScreenTitle title="Lists" />
      <SearchField value={query} onChangeText={setQuery} label="Search tasks" />
      {query.trim() ? (
        results.length > 0 ? (
          <TaskGroup tasks={results} />
        ) : (
          <EmptyState icon="search" title="No matches" body={`Nothing for “${query.trim()}”. Try a shorter word.`} action="Clear search" onAction={() => setQuery('')} />
        )
      ) : null}
      {query.trim() ? null : (
        <Card list>
          {state.lists.map((l, i) => (
            <ListRow
              key={l.id}
              leading={<ListTile icon={l.icon} color={l.color} />}
              title={l.name}
              subtitle={l.id === INBOX ? 'Where new things land' : undefined}
              trailing={<Badge value={openCount(l.id)} tone="neutral" />}
              onPress={() => ui.push({ name: 'list', id: l.id })}
              last={i === state.lists.length - 1}
            />
          ))}
        </Card>
      )}
      {query.trim() ? null : <Button label="New list" kind="secondary" onPress={() => setCreating(true)} />}
      {query.trim() || tags.length === 0 ? null : <SectionHeader title="Tags" />}
      {query.trim() || tags.length === 0 ? null : (
        <ChipGroup label="Tags" labelHidden value={[]} options={tags.map((t) => ({ value: t, label: `#${t}` }))} onChange={(v) => setQuery(`#${v[0] ?? ''}`)} />
      )}
      <NewListSheet visible={creating} onClose={() => setCreating(false)} />
    </Screen>
  );
};

/** A swatch to pick: a list colour or a list glyph, shown as itself. */
const Swatch = ({ label, on, onPress, children }: { label: string; on: boolean; onPress: () => void; children: ReactNode }) => {
  const theme = useTheme();
  return (
    <Tap role="radio" checked={on} label={label} onPress={onPress}>
      <View
        style={{
          width: theme.ui.hit,
          height: theme.ui.hit,
          borderRadius: theme.shape.tile,
          borderWidth: on ? theme.ui.track.line : 0,
          borderColor: theme.colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </Tap>
  );
};

const ICON_NAMES: Record<ListIcon, string> = { inbox: 'Tray', list: 'List', home: 'Home', work: 'Work', cart: 'Shopping', heart: 'Heart', book: 'Book', star: 'Star', plane: 'Travel' };
const COLOR_NAMES: Record<ListColor, string> = { accent: 'Brand', series1: 'Second', series2: 'Third', success: 'Green', danger: 'Red', muted: 'Grey' };

export const NewListSheet = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
  const theme = useTheme();
  const { dispatch } = useTodo();
  const ui = useUi();
  const [name, setName] = useState('');
  const [color, setColor] = useState<ListColor>('accent');
  const [icon, setIcon] = useState<ListIcon>('list');
  const create = () => {
    const clean = name.trim();
    if (!clean) return;
    const id = newId('l');
    dispatch({ type: 'addList', list: { id, name: clean, color, icon } });
    setName('');
    onClose();
    ui.toast(`${clean} is ready`);
    ui.push({ name: 'list', id });
  };
  const dot = theme.ui.icon.md;
  return (
    <Sheet visible={visible} title="New list" onClose={onClose}>
      <TextField label="Name" value={name} onChangeText={setName} placeholder="Garden, Side project…" onSubmit={create} />
      <View style={{ gap: theme.ui.space.tight }} accessibilityRole="radiogroup" accessibilityLabel="Colour">
        <Txt variant="label">Colour</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {LIST_COLORS.map((c) => (
            <Swatch key={c} label={COLOR_NAMES[c]} on={c === color} onPress={() => setColor(c)}>
              <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: listColor(theme, c) }} />
            </Swatch>
          ))}
        </View>
      </View>
      <View style={{ gap: theme.ui.space.tight }} accessibilityRole="radiogroup" accessibilityLabel="Icon">
        <Txt variant="label">Icon</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {LIST_ICONS.map((g) => (
            <Swatch key={g} label={ICON_NAMES[g]} on={g === icon} onPress={() => setIcon(g)}>
              <Icon name={LIST_GLYPHS[g]} size="md" color={listColor(theme, color)} />
            </Swatch>
          ))}
        </View>
      </View>
      <Button label="Create list" onPress={create} disabled={!name.trim()} />
    </Sheet>
  );
};
