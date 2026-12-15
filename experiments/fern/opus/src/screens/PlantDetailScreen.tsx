import { useState } from 'react';
import { View } from 'react-native';
import { daysBetween, formatMonthDay, formatShort, relativeDay } from '../data/dates';
import { everyDays, everyWeeks, formatAmount, KIND_PAST, LIGHT_LABEL } from '../data/format';
import { historyOf, lastCare, nextDue, upcomingDates } from '../data/schedule';
import { useStore } from '../data/store';
import type { CareKind } from '../data/types';
import { useEnv } from '../platform/variant';
import { useNav } from '../shell/nav';
import { Screen, useContentWidth, type ScreenAction } from '../shell/Screen';
import { colors, fonts } from '../theme/theme';
import { Button } from '../ui/controls';
import { Badge, Group, IconTile, ListItem, PlantAvatar } from '../ui/list';
import { T } from '../ui/T';
import { KIND_ICON } from './common';

export function PlantDetailScreen({ plantId, backLabel }: { plantId: string; backLabel: string }) {
  const { state, actions } = useStore();
  const nav = useNav();
  const { variant } = useEnv();
  const contentWidth = useContentWidth();
  const [showAll, setShowAll] = useState(false);
  const plant = state.plants.find((p) => p.id === plantId);
  const back = { label: backLabel, onPress: nav.pop };

  if (!plant) {
    return (
      <Screen title="Plant" back={back}>
        <T muted center style={{ padding: 32 }}>
          This plant was deleted.
        </T>
      </Screen>
    );
  }

  const unit = state.settings.unit;
  const history = historyOf(plant.id, state.events);
  const shown = showAll ? history : history.slice(0, 8);

  const log = (kind: CareKind) => {
    const event = actions.logCare(plant, kind);
    nav.toast(`${KIND_PAST[kind]} ${plant.name}${kind === 'water' ? ` · ${formatAmount(plant.waterAmountMl, unit)}` : ''}`, 'Undo', () =>
      actions.removeEvent(event.id),
    );
  };
  const edit = () => nav.open({ kind: 'plantForm', plantId: plant.id });
  const remove = () => nav.open({ kind: 'confirmDelete', plantId: plant.id });

  const screenActions: ScreenAction[] =
    variant === 'ios'
      ? [{ icon: 'pencil', label: `Edit ${plant.name}`, text: 'Edit', onPress: edit }]
      : [
          { icon: 'pencil', label: `Edit ${plant.name}`, text: 'Edit', onPress: edit },
          { icon: 'trash', label: `Delete ${plant.name}`, text: 'Delete', onPress: remove },
        ];

  const pad = variant === 'web' ? 0 : 16;

  const hero = (
    <View style={{ paddingHorizontal: pad, paddingBottom: 20, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <PlantAvatar name={plant.name} size={variant === 'web' ? 72 : 64} />
        <View style={{ flex: 1 }}>
          {variant === 'ios' && (
            <T type="largeTitle" accessibilityRole="header" numberOfLines={1}>
              {plant.name}
            </T>
          )}
          <T type={variant === 'web' ? 'body' : 'subhead'} muted style={{ fontFamily: fonts.displayItalic }}>
            {plant.species}
          </T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            <Badge label={plant.room} tone="brand" />
            <Badge label={LIGHT_LABEL[plant.light]} tone="neutral" />
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Button label="Log watering" icon="droplet" block onPress={() => log('water')} accessibilityLabel={`Log watering for ${plant.name}`} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Log feed" icon="sprout" kind="tonal" block onPress={() => log('feed')} accessibilityLabel={`Log feed for ${plant.name}`} />
        </View>
      </View>
    </View>
  );

  const lastWater = lastCare(state.events, plant.id, 'water');
  const lastFeed = lastCare(state.events, plant.id, 'feed');

  const schedule = (
    <Group title="Schedule" separatorInset={60}>
      <ListItem
        title="Water"
        subtitle={`${everyDays(plant.waterEveryDays)} · ${formatAmount(plant.waterAmountMl, unit)}`}
        leading={<IconTile name="droplet" />}
        value={lastWater ? `Last: ${lastLabel(lastWater, state.today)}` : 'Never'}
      />
      <ListItem
        title="Feed"
        subtitle={everyWeeks(plant.feedEveryWeeks)}
        leading={<IconTile name="sprout" tone="accent" />}
        value={lastFeed ? `Last: ${lastLabel(lastFeed, state.today)}` : 'Never'}
      />
      <ListItem title="Light" subtitle={LIGHT_LABEL[plant.light]} leading={<IconTile name="sun" tone="warning" />} />
    </Group>
  );

  const nextRows = (['water', 'feed'] as const).map((kind) => {
    const due = nextDue(plant, kind, state.events);
    const late = daysBetween(due, state.today);
    const dates = upcomingDates(plant, kind, state, kind === 'water' ? 3 : 2);
    return (
      <ListItem
        key={kind}
        title={kind === 'water' ? 'Next waterings' : 'Next feeds'}
        subtitle={dates.map((d) => (d === state.today ? 'Today' : formatShort(d))).join('  ·  ')}
        leading={<IconTile name={KIND_ICON[kind]} tone={kind === 'water' ? 'brand' : 'accent'} />}
        meta={
          late > 0 ? (
            <View style={{ marginTop: 4 }}>
              <Badge label={`${late} ${late === 1 ? 'day' : 'days'} late`} tone="danger" />
            </View>
          ) : undefined
        }
      />
    );
  });
  const next = (
    <Group title="Coming up" separatorInset={60}>
      {nextRows}
    </Group>
  );

  const historyGroup = (
    <Group
      title={`Care history · ${history.length}`}
      separatorInset={60}
      footer={history.length === 0 ? 'Nothing logged yet.' : undefined}
    >
      {shown.map((e) => (
        <ListItem
          key={e.id}
          title={KIND_PAST[e.kind]}
          subtitle={e.kind === 'water' && e.amountMl ? formatAmount(e.amountMl, unit) : 'Liquid plant food'}
          leading={<IconTile name={KIND_ICON[e.kind]} tone={e.kind === 'water' ? 'brand' : 'accent'} />}
          value={e.date === state.today ? 'Today' : formatShort(e.date)}
        />
      ))}
      {history.length > 8 && (
        <ListItem
          title={showAll ? 'Show fewer' : `Show all ${history.length}`}
          titleColor={colors.brandText}
          onPress={() => setShowAll((v) => !v)}
          chevron={false}
          accessibilityLabel={showAll ? 'Show fewer history entries' : `Show all ${history.length} history entries`}
        />
      )}
    </Group>
  );

  const deleteRow =
    variant === 'ios' ? (
      <Group>
        <ListItem title="Delete Plant" titleColor={colors.danger} onPress={remove} chevron={false} accessibilityLabel={`Delete ${plant.name}`} />
      </Group>
    ) : null;

  const wide = variant === 'web' && contentWidth >= 760;
  return (
    <Screen title={plant.name} back={back} actions={screenActions}>
      {hero}
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 32, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            {schedule}
            {next}
          </View>
          <View style={{ flex: 1 }}>{historyGroup}</View>
        </View>
      ) : (
        <>
          {schedule}
          {next}
          {historyGroup}
          {deleteRow}
        </>
      )}
    </Screen>
  );
}


/** "today", "yesterday", "3 days ago" or a date. */
function lastLabel(date: string, today: string): string {
  const r = relativeDay(date, today);
  return r === 'Today' || r === 'Yesterday' || /ago$/.test(r) ? r.toLowerCase() : formatMonthDay(date);
}
