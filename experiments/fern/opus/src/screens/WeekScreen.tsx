import { Pressable, View } from 'react-native';
import { dayOfMonth, formatMonthDay, formatShort, weekdayName, weekdayShort } from '../data/dates';
import { formatAmount, plural } from '../data/format';
import { weekPlan, type DayPlan, type Task } from '../data/schedule';
import { useStore } from '../data/store';
import { useEnv } from '../platform/variant';
import { useNav } from '../shell/nav';
import { Screen, useContentWidth } from '../shell/Screen';
import { colors, fonts } from '../theme/theme';
import { focusRing, interaction } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Badge, Group, IconTile, ListItem } from '../ui/list';
import { T } from '../ui/T';
import { KIND_ICON } from './common';

export function WeekScreen() {
  const { state } = useStore();
  const nav = useNav();
  const { variant } = useEnv();
  const contentWidth = useContentWidth();
  const days = weekPlan(state);
  const total = days.reduce((n, d) => n + d.tasks.length, 0);
  const unit = state.settings.unit;
  const open = (plantId: string) => nav.push({ name: 'plant', plantId });

  const dayTitle = (d: DayPlan, i: number) => (i === 0 ? `Today · ${formatShort(d.date)}` : i === 1 ? `Tomorrow · ${formatShort(d.date)}` : `${weekdayName(d.date)} · ${formatMonthDay(d.date)}`);
  const detail = (t: Task) => `${t.kind === 'water' ? `Water ${formatAmount(t.plant.waterAmountMl, unit)}` : 'Feed'} · ${t.plant.room}`;

  const strip = <DayStrip days={days} />;

  if (variant === 'web' && contentWidth >= 900) {
    return (
      <Screen title="This week" subtitle={`${plural(total, 'task', 'tasks')} over the next 7 days`}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'stretch' }}>
          {days.map((d, i) => (
            <View key={d.date} style={{ flex: 1, minWidth: 0, borderRadius: 12, borderWidth: 1, borderColor: i === 0 ? colors.brand : colors.outline, backgroundColor: colors.surface, overflow: 'hidden' }}>
              <View accessibilityRole="header" style={{ padding: 10, backgroundColor: i === 0 ? colors.brand : colors.surfaceSunken }}>
                <T type="caption" color={i === 0 ? colors.brandContainer : colors.onSurfaceMuted}>
                  {i === 0 ? 'TODAY' : weekdayShort(d.date).toUpperCase()}
                </T>
                <T type="title" color={i === 0 ? colors.white : colors.onSurface}>
                  {String(dayOfMonth(d.date))}
                </T>
              </View>
              <View style={{ padding: 6, gap: 6, minHeight: 220 }}>
                {d.tasks.length === 0 && (
                  <T type="footnote" muted style={{ padding: 6 }}>
                    Rest day
                  </T>
                )}
                {d.tasks.map((t) => (
                  <Pressable
                    key={`${t.plant.id}-${t.kind}`}
                    onPress={() => open(t.plant.id)}
                    accessibilityRole="link"
                    accessibilityLabel={`${weekdayName(d.date)}: ${t.kind === 'water' ? 'water' : 'feed'} ${t.plant.name}, ${t.plant.room}`}
                    style={(s) => {
                      const st = interaction(s);
                      return [{ padding: 8, minHeight: 44, borderRadius: 8, backgroundColor: st.hovered ? colors.brandTint : t.kind === 'water' ? '#eef7f1' : '#fdf1e8', gap: 2 }, focusRing(st.focused, 8)];
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon name={KIND_ICON[t.kind]} size={14} color={t.kind === 'water' ? colors.brand : colors.onAccentContainer} />
                      <T type="caption" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
                        {t.plant.name}
                      </T>
                    </View>
                    <T type="caption" muted numberOfLines={1} style={{ fontFamily: fonts.body }}>
                      {t.kind === 'water' ? formatAmount(t.plant.waterAmountMl, unit) : 'Feed'}
                    </T>
                    {t.lateBy > 0 && <T type="caption" color={colors.danger}>{`${t.lateBy}d late`}</T>}
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={variant === 'ios' ? 'Week' : 'This week'} subtitle={`${plural(total, 'task', 'tasks')} over the next 7 days`} header={strip}>
      {days.map((d, i) => (
        <Group key={d.date} title={dayTitle(d, i)} separatorInset={60}>
          {d.tasks.length === 0 ? (
            <ListItem title="Nothing due" subtitle="A rest day for you and your plants" leading={<IconTile name="sun" tone="warning" />} />
          ) : (
            d.tasks.map((t) => (
              <ListItem
                key={`${t.plant.id}-${t.kind}`}
                title={t.plant.name}
                subtitle={detail(t)}
                leading={<IconTile name={KIND_ICON[t.kind]} tone={t.kind === 'water' ? 'brand' : 'accent'} />}
                meta={t.lateBy > 0 ? <View style={{ marginTop: 4 }}><Badge label={`${t.lateBy} ${t.lateBy === 1 ? 'day' : 'days'} late`} tone="danger" /></View> : undefined}
                onPress={() => open(t.plant.id)}
                accessibilityLabel={`${t.plant.name}: ${detail(t)}${t.lateBy > 0 ? `, ${t.lateBy} days late` : ''}`}
              />
            ))
          )}
        </Group>
      ))}
    </Screen>
  );
}

/** Seven-day overview: how many tasks fall on each day. */
function DayStrip({ days }: { days: DayPlan[] }) {
  const { variant } = useEnv();
  const max = Math.max(1, ...days.map((d) => d.tasks.length));
  return (
    <View
      accessible
      accessibilityLabel={days.map((d, i) => `${i === 0 ? 'Today' : weekdayName(d.date)}: ${plural(d.tasks.length, 'task', 'tasks')}`).join('. ')}
      style={{
        flexDirection: 'row',
        marginHorizontal: variant === 'web' ? 0 : 16,
        marginTop: 4,
        marginBottom: variant === 'ios' ? 24 : 12,
        padding: 12,
        gap: 6,
        borderRadius: variant === 'android' ? 20 : 14,
        backgroundColor: variant === 'android' ? colors.surfaceContainer : colors.surface,
        borderWidth: variant === 'web' ? 1 : 0,
        borderColor: colors.outline,
      }}
    >
      {days.map((d, i) => (
        <View key={d.date} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <T type="caption" color={i === 0 ? colors.brandText : colors.onSurfaceMuted}>
            {weekdayShort(d.date).slice(0, variant === 'ios' ? 3 : 3)}
          </T>
          <View style={{ height: 48, justifyContent: 'flex-end' }}>
            <View
              style={{
                width: 14,
                height: Math.max(6, (d.tasks.length / max) * 48),
                borderRadius: 7,
                backgroundColor: i === 0 ? colors.brand : d.tasks.length ? colors.logoLight : colors.surfaceSunken,
              }}
            />
          </View>
          <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: i === 0 ? colors.brand : 'transparent' }}>
            <T type="subhead" color={i === 0 ? colors.white : colors.onSurface} style={{ fontFamily: fonts.semibold }}>
              {String(dayOfMonth(d.date))}
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}
