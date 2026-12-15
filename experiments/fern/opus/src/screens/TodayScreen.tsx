import { View } from 'react-native';
import { formatLong, formatTime } from '../data/dates';
import { formatAmount, KIND_PAST, plural } from '../data/format';
import { doneToday, dueTasks, onScheduleCount, type Task } from '../data/schedule';
import { useStore } from '../data/store';
import type { CareEvent } from '../data/types';
import { useEnv } from '../platform/variant';
import { useNav } from '../shell/nav';
import { Screen, useContentWidth } from '../shell/Screen';
import { colors, fonts } from '../theme/theme';
import { Icon } from '../ui/Icon';
import { Badge, Group, ListItem, PlantAvatar } from '../ui/list';
import { LogoMark } from '../ui/Logo';
import { T } from '../ui/T';
import { DoneControl } from './common';

export function TodayScreen() {
  const { state, actions } = useStore();
  const nav = useNav();
  const { variant } = useEnv();
  const contentWidth = useContentWidth();
  const unit = state.settings.unit;

  const tasks = dueTasks(state);
  const overdue = tasks.filter((t) => t.lateBy > 0);
  const dueNow = tasks.filter((t) => t.lateBy === 0);
  const done = doneToday(state);
  const onSchedule = onScheduleCount(state);
  const total = state.plants.length;

  const complete = (task: Task) => {
    const event = actions.logCare(task.plant, task.kind);
    nav.toast(`${task.plant.name} ${KIND_PAST[task.kind].toLowerCase()}`, 'Undo', () => actions.removeEvent(event.id));
  };
  const undo = (event: CareEvent) => actions.removeEvent(event.id);
  const open = (plantId: string) => nav.push({ name: 'plant', plantId });

  const taskRow = (task: Task) => (
    <ListItem
      key={`${task.plant.id}-${task.kind}`}
      title={`${task.kind === 'water' ? 'Water' : 'Feed'} ${task.plant.name}`}
      subtitle={`${task.kind === 'water' ? formatAmount(task.plant.waterAmountMl, unit) : 'Plant food'} · ${task.plant.room}`}
      leading={<PlantAvatar name={task.plant.name} />}
      meta={
        task.lateBy > 0 ? (
          <View style={{ marginTop: 4 }}>
            <Badge label={task.lateBy === 1 ? '1 day late' : `${task.lateBy} days late`} tone="danger" />
          </View>
        ) : undefined
      }
      onPress={() => open(task.plant.id)}
      accessibilityLabel={`${task.kind === 'water' ? 'Water' : 'Feed'} ${task.plant.name}, ${task.plant.room}${task.lateBy > 0 ? `, ${task.lateBy} days late` : ''}. Opens plant.`}
      trailing={<DoneControl plant={task.plant} kind={task.kind} done={false} onToggle={() => complete(task)} />}
    />
  );

  const summary = (
    <SummaryCard
      onSchedule={onSchedule}
      total={total}
      overdue={overdue.length}
      due={dueNow.length}
      reminder={state.settings.remindersOn ? formatTime(state.settings.reminderMinutes) : null}
    />
  );

  const lists = (
    <View>
      {overdue.length > 0 && (
        <Group title={`Overdue · ${overdue.length}`} separatorInset={68} tone="danger">
          {overdue.map(taskRow)}
        </Group>
      )}
      {dueNow.length > 0 && (
        <Group title={`Due today · ${dueNow.length}`} separatorInset={68}>
          {dueNow.map(taskRow)}
        </Group>
      )}
      {tasks.length === 0 && <AllDone />}
      {done.length > 0 && (
        <Group title={`Done today · ${done.length}`} separatorInset={68}>
          {done.map(({ plant, event }) => (
            <ListItem
              key={event.id}
              title={`${KIND_PAST[event.kind]} ${plant.name}`}
              subtitle={plant.room}
              leading={<PlantAvatar name={plant.name} />}
              dim
              onPress={() => open(plant.id)}
              trailing={<DoneControl plant={plant} kind={event.kind} done onToggle={() => undo(event)} />}
            />
          ))}
        </Group>
      )}
    </View>
  );

  const wide = variant === 'web' && contentWidth >= 760;
  return (
    <Screen title="Today" subtitle={formatLong(state.today)}>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 32, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>{lists}</View>
          <View style={{ width: 300 }}>{summary}</View>
        </View>
      ) : (
        <>
          {summary}
          {lists}
        </>
      )}
      {total > 0 && variant !== 'web' && (
        <T type="footnote" muted center style={{ paddingHorizontal: 32, marginTop: variant === 'android' ? 16 : 0 }}>
          {`${plural(total, 'plant', 'plants')} in ${new Set(state.plants.map((p) => p.room)).size} rooms`}
        </T>
      )}
    </Screen>
  );
}

function SummaryCard({ onSchedule, total, overdue, due, reminder }: { onSchedule: number; total: number; overdue: number; due: number; reminder: string | null }) {
  const { variant } = useEnv();
  const ratio = total ? onSchedule / total : 1;
  const isIOS = variant === 'ios';
  const isAndroid = variant === 'android';
  return (
    <View
      accessible
      accessibilityLabel={`${onSchedule} of ${total} plants on schedule. ${overdue} overdue, ${due} due today.${reminder ? ` Reminder at ${reminder}.` : ''}`}
      style={{
        marginHorizontal: variant === 'web' ? 0 : 16,
        marginTop: isIOS ? 8 : 0,
        marginBottom: isIOS ? 28 : 16,
        padding: isAndroid ? 20 : 18,
        borderRadius: isAndroid ? 24 : isIOS ? 16 : 14,
        backgroundColor: colors.brand,
        gap: 12,
        overflow: 'hidden',
      }}
    >
      <View style={{ position: 'absolute', right: -26, top: -22, opacity: 0.22 }}>
        <LogoMark size={140} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <T style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 50, color: colors.white, letterSpacing: -1 }}>{onSchedule}</T>
        <T style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.brandContainer }}>{`of ${total}`}</T>
      </View>
      <T type="headline" color={colors.white} style={{ marginTop: -8 }}>
        {total === onSchedule ? 'Every plant is on schedule' : 'plants on schedule'}
      </T>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' }}>
        <View style={{ width: `${Math.round(ratio * 100)}%`, height: 8, borderRadius: 4, backgroundColor: colors.brandContainer }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        <Stat label="overdue" value={overdue} />
        <Stat label="due today" value={due} />
        {reminder && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="bell" size={16} color={colors.brandContainer} />
            <T type="subhead" color={colors.white}>
              {reminder}
            </T>
          </View>
        )}
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <T type="subhead" color={colors.white}>
      <T type="subhead" color={colors.white} style={{ fontFamily: fonts.bold }}>
        {value}
      </T>
      {` ${label}`}
    </T>
  );
}

function AllDone() {
  const { variant } = useEnv();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 32, gap: 8 }}>
      <LogoMark size={64} />
      <T type={variant === 'web' ? 'title' : 'title2'} center>
        All caught up
      </T>
      <T type="subhead" muted center>
        Nothing else needs water or feed today.
      </T>
    </View>
  );
}
