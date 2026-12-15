import { View } from 'react-native';
import { formatTime } from '../data/dates';
import { formatAmount } from '../data/format';
import { roomsOf } from '../data/schedule';
import { useStore } from '../data/store';
import type { WaterUnit } from '../data/types';
import { useEnv } from '../platform/variant';
import { useNav } from '../shell/nav';
import { Screen } from '../shell/Screen';
import { brandInfo, colors } from '../theme/theme';
import { Segmented, Toggle } from '../ui/controls';
import { Group, IconTile, ListItem } from '../ui/list';
import { LogoMark } from '../ui/Logo';
import { T } from '../ui/T';

const UNITS: { value: WaterUnit; label: string }[] = [
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'floz', label: 'Fluid ounces (fl oz)' },
];

export function SettingsScreen() {
  const { state, actions } = useStore();
  const nav = useNav();
  const { variant } = useEnv();
  const s = state.settings;
  const time = formatTime(s.reminderMinutes);

  return (
    <Screen title="Settings">
      <View style={{ maxWidth: variant === 'web' ? 640 : undefined }}>
        <Group title="Reminders" separatorInset={60} footer="Fern sends one reminder a day listing the plants that need water or feed.">
          <ListItem
            title="Daily reminder"
            leading={<IconTile name="bell" />}
            accessibilityLabel="Daily reminder"
            trailing={<Toggle value={s.remindersOn} onChange={(v) => actions.updateSettings({ remindersOn: v })} label="Daily reminder" />}
          />
          {s.remindersOn && (
            <ListItem
              title="Reminder time"
              leading={<IconTile name="clock" />}
              value={time}
              chevron={variant === 'ios'}
              onPress={() => nav.open({ kind: 'timePicker' })}
              accessibilityLabel={`Reminder time, ${time}`}
              accessibilityHint="Opens a list of times"
            />
          )}
        </Group>

        <Group
          title="Watering amounts"
          footer={`Used everywhere amounts appear. A 500 ml watering shows as ${formatAmount(500, s.unit === 'ml' ? 'floz' : 'ml')} in the other unit.`}
        >
          <View style={{ padding: variant === 'web' ? 16 : variant === 'ios' ? 12 : 0, paddingHorizontal: variant === 'android' ? 16 : undefined }}>
            <Segmented label="Unit for watering amounts" options={UNITS.map((u) => ({ value: u.value, label: variant === 'web' ? u.label : u.value === 'ml' ? 'ml' : 'fl oz' }))} value={s.unit} onChange={(unit) => actions.updateSettings({ unit })} />
          </View>
        </Group>

        <Group title="Your collection" separatorInset={60}>
          <ListItem title="Plants" leading={<IconTile name="leaf" />} value={String(state.plants.length)} />
          <ListItem title="Rooms" leading={<IconTile name="home" />} value={String(roomsOf(state.plants).length)} />
        </Group>

        <View style={{ alignItems: 'center', gap: 6, paddingVertical: 16 }} accessible accessibilityLabel={`${brandInfo.name} version 1.0. ${brandInfo.tagline}`}>
          <LogoMark size={48} />
          <T type="headline">{`${brandInfo.name} 1.0`}</T>
          <T type="footnote" muted>
            {brandInfo.tagline}
          </T>
          <T type="footnote" color={colors.onSurfaceMuted}>
            Your data stays on this device.
          </T>
        </View>
      </View>
    </Screen>
  );
}
