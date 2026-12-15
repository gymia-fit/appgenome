import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type ViewStyle } from 'react-native';
import { daysBetween } from '../data/dates';
import { LIGHT_SHORT, plural } from '../data/format';
import { nextDue, roomsOf } from '../data/schedule';
import { useStore } from '../data/store';
import type { Plant, State } from '../data/types';
import { useEnv } from '../platform/variant';
import { useNav } from '../shell/nav';
import { Screen, useContentWidth } from '../shell/Screen';
import { colors, fonts, typeScale } from '../theme/theme';
import { Chip, focusRing, IconButton, interaction } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Badge, Group, ListItem, PlantAvatar } from '../ui/list';
import { T } from '../ui/T';

const ALL = '__all__';

export function waterStatus(plant: Plant, state: State): { text: string; late: boolean } {
  const diff = daysBetween(state.today, nextDue(plant, 'water', state.events));
  if (diff < 0) return { text: `Water ${-diff}d late`, late: true };
  if (diff === 0) return { text: 'Water today', late: false };
  if (diff === 1) return { text: 'Water tomorrow', late: false };
  return { text: `Water in ${diff} days`, late: false };
}

export function PlantsScreen() {
  const { state } = useStore();
  const nav = useNav();
  const { variant } = useEnv();
  const contentWidth = useContentWidth();
  const [query, setQuery] = useState('');
  const [room, setRoom] = useState<string>(ALL);

  const rooms = useMemo(() => roomsOf(state.plants), [state.plants]);
  const q = query.trim().toLowerCase();
  const visible = state.plants
    .filter((p) => room === ALL || p.room === room)
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.species.toLowerCase().includes(q) || p.room.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));

  const groups = (room === ALL ? rooms : [room])
    .map((r) => ({ room: r, plants: visible.filter((p) => p.room === r) }))
    .filter((g) => g.plants.length > 0);

  const add = () => nav.open({ kind: 'plantForm' });
  const open = (p: Plant) => nav.push({ name: 'plant', plantId: p.id });

  const filters = (
    <View style={{ gap: variant === 'web' ? 12 : 4, marginBottom: variant === 'web' ? 24 : 8 }}>
      <SearchField value={query} onChange={setQuery} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole={variant === 'web' ? 'radiogroup' : undefined}
        accessibilityLabel="Filter by room"
        contentContainerStyle={{ gap: 8, paddingHorizontal: variant === 'web' ? 0 : 16 }}
      >
        <Chip label="All rooms" selected={room === ALL} onPress={() => setRoom(ALL)} count={state.plants.length} />
        {rooms.map((r) => (
          <Chip key={r} label={r} selected={room === r} onPress={() => setRoom(r)} count={state.plants.filter((p) => p.room === r).length} />
        ))}
      </ScrollView>
    </View>
  );

  const columns = variant === 'web' ? (contentWidth >= 900 ? 3 : contentWidth >= 560 ? 2 : 1) : 1;

  return (
    <Screen
      title="Plants"
      subtitle={variant === 'web' ? `${plural(state.plants.length, 'plant', 'plants')} in ${rooms.length} rooms` : undefined}
      actions={variant === 'ios' ? [{ icon: 'plus', label: 'Add plant', onPress: add }] : undefined}
      fab={variant !== 'ios' ? { label: 'Add plant', icon: 'plus', onPress: add } : undefined}
      header={filters}
    >
      {groups.length === 0 && (
        <View style={{ alignItems: 'center', padding: 32, gap: 6 }} accessibilityLiveRegion="polite">
          <Icon name="search" size={32} color={colors.onSurfaceMuted} />
          <T type="headline" center>
            No plants found
          </T>
          <T type="subhead" muted center>
            {q ? `Nothing matches “${query.trim()}”.` : 'Add a plant to get started.'}
          </T>
        </View>
      )}
      {columns > 1
        ? groups.map((g) => (
            <View key={g.room} style={{ marginBottom: 32 }}>
              <T type="title2" accessibilityRole="header" style={{ marginBottom: 12 }}>
                {`${g.room}`}
                <T type="body" muted>{`  ${g.plants.length}`}</T>
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
                {g.plants.map((p) => (
                  <PlantCard key={p.id} plant={p} width={(contentWidth - 16 * (columns - 1)) / columns} onPress={() => open(p)} />
                ))}
              </View>
            </View>
          ))
        : groups.map((g) => (
            <Group key={g.room} title={g.room} separatorInset={68}>
              {g.plants.map((p) => {
                const status = waterStatus(p, state);
                return (
                  <ListItem
                    key={p.id}
                    title={p.name}
                    subtitle={p.species}
                    leading={<PlantAvatar name={p.name} />}
                    value={status.late ? undefined : status.text.replace('Water ', '')}
                    meta={status.late ? <View style={{ marginTop: 4 }}><Badge label={status.text} tone="danger" /></View> : undefined}
                    accessibilityLabel={`${p.name}, ${p.species}, ${status.text}`}
                    onPress={() => open(p)}
                  />
                );
              })}
            </Group>
          ))}
    </Screen>
  );
}

function PlantCard({ plant, width, onPress }: { plant: Plant; width: number; onPress: () => void }) {
  const { state } = useStore();
  const status = waterStatus(plant, state);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${plant.name}, ${plant.species}, ${status.text}`}
      style={(s) => {
        const st = interaction(s);
        return [
          {
            width,
            padding: 16,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: st.hovered ? colors.outlineStrong : colors.outline,
            backgroundColor: colors.surface,
            gap: 12,
            transform: st.hovered ? [{ translateY: -2 }] : undefined,
            shadowColor: '#0b2318',
            shadowOpacity: st.hovered ? 0.1 : 0,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
          },
          focusRing(st.focused, 14),
        ];
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PlantAvatar name={plant.name} size={44} />
        <View style={{ flex: 1 }}>
          <T type="headline" numberOfLines={1}>
            {plant.name}
          </T>
          <T type="subhead" muted numberOfLines={1} style={{ fontFamily: fonts.displayItalic }}>
            {plant.species}
          </T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Badge label={status.text} tone={status.late ? 'danger' : 'brand'} />
        <Badge label={`${LIGHT_SHORT[plant.light]} light`} tone="neutral" />
      </View>
    </Pressable>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { variant } = useEnv();
  const isIOS = variant === 'ios';
  const isAndroid = variant === 'android';
  const ts = typeScale[variant];
  const webNoOutline = variant === 'web' ? ({ outlineColor: 'transparent' }) : null;
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        marginHorizontal: variant === 'web' ? 0 : 16,
        height: isIOS ? 40 : isAndroid ? 56 : 44,
        marginVertical: isIOS ? 2 : 0,
        borderRadius: isIOS ? 10 : isAndroid ? 28 : 10,
        backgroundColor: isIOS ? colors.surfaceSunken : isAndroid ? colors.surfaceContainer : colors.surface,
        borderWidth: variant === 'web' ? (focused ? 2 : 1) : 0,
        borderColor: focused ? colors.brand : colors.outlineStrong,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: isAndroid ? 16 : 10,
        gap: isAndroid ? 12 : 6,
      }}
    >
      <Icon name="search" size={isAndroid ? 22 : 18} color={colors.onSurfaceMuted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={isIOS ? 'Search' : 'Search plants'}
        placeholderTextColor={colors.onSurfaceMuted}
        accessibilityLabel="Search plants by name, species or room"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="search"
        autoCorrect={false}
        style={[ts.body, { flex: 1, height: '100%', color: colors.onSurface, fontFamily: fonts.body }, webNoOutline]}
      />
      {value.length > 0 && <IconButton icon="close" label="Clear search" onPress={() => onChange('')} size={18} />}
    </View>
  );
}

