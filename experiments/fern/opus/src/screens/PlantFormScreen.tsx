import { useState, type ReactNode } from 'react';
import { ScrollView, TextInput, View, type ViewStyle } from 'react-native';
import { everyDays, everyWeeks, mlToUnit, unitLabel, unitSpoken, unitToMl } from '../data/format';
import { roomsOf } from '../data/schedule';
import { useStore } from '../data/store';
import type { Light, PlantDraft } from '../data/types';
import { useEnv } from '../platform/variant';
import { useNav } from '../shell/nav';
import { FormSheet } from '../shell/overlays';
import { colors, typeScale } from '../theme/theme';
import { Button, Chip, Segmented, Stepper, TextField } from '../ui/controls';
import { Group, ListItem } from '../ui/list';
import { T } from '../ui/T';

const LIGHTS: { value: Light; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'bright', label: 'Bright' },
];

/** Add or edit a plant. Presented as a sheet (iOS), full-screen dialog (Android) or dialog (web). */
export function PlantFormScreen({ plantId }: { plantId?: string }) {
  const { state, actions } = useStore();
  const nav = useNav();
  const { variant } = useEnv();
  const existing = plantId ? state.plants.find((p) => p.id === plantId) : undefined;
  const unit = state.settings.unit;
  const rooms = roomsOf(state.plants);

  const [name, setName] = useState(existing?.name ?? '');
  const [species, setSpecies] = useState(existing?.species ?? '');
  const [room, setRoom] = useState(existing?.room ?? rooms[0] ?? '');
  const [newRoom, setNewRoom] = useState('');
  const [addingRoom, setAddingRoom] = useState(rooms.length === 0);
  const [water, setWater] = useState(existing?.waterEveryDays ?? 7);
  const [feed, setFeed] = useState(existing?.feedEveryWeeks ?? 4);
  const [light, setLight] = useState<Light>(existing?.light ?? 'medium');
  const [amount, setAmount] = useState(String(mlToUnit(existing?.waterAmountMl ?? 250, unit)));
  const [tried, setTried] = useState(false);

  const finalRoom = addingRoom ? newRoom.trim() : room;
  const amountValue = Number(amount.replace(',', '.'));
  const errors = {
    name: name.trim() ? undefined : 'Give the plant a name.',
    room: finalRoom ? undefined : 'Choose or add a room.',
    amount: Number.isFinite(amountValue) && amountValue > 0 ? undefined : `Enter an amount in ${unitLabel(unit)}.`,
  };
  const valid = !errors.name && !errors.room && !errors.amount;

  const save = () => {
    if (!valid) {
      setTried(true);
      return;
    }
    const draft: PlantDraft = {
      name: name.trim(),
      species: species.trim() || 'Unknown species',
      room: finalRoom,
      waterEveryDays: water,
      feedEveryWeeks: feed,
      light,
      waterAmountMl: unitToMl(amountValue, unit),
    };
    if (existing) {
      actions.updatePlant(existing.id, draft);
      nav.close();
      nav.toast(`${draft.name} saved`);
    } else {
      const plant = actions.addPlant(draft);
      nav.close();
      nav.toast(`${plant.name} added to ${plant.room}`);
    }
  };

  const isIOS = variant === 'ios';
  const pad = variant === 'web' ? 0 : 16;
  const show = (e?: string) => (tried ? e : undefined);

  const details = isIOS ? (
    <Group footer={show(errors.name)}>
      <View style={{ paddingHorizontal: 16 }}>
        <TextField label="Name" placeholder="Name (e.g. Monty)" value={name} onChangeText={setName} autoFocus={!existing} />
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        <TextField label="Species" placeholder="Species (e.g. Monstera deliciosa)" value={species} onChangeText={setSpecies} />
      </View>
    </Group>
  ) : (
    <View style={{ paddingHorizontal: pad, gap: variant === 'android' ? 24 : 16, paddingTop: variant === 'android' ? 12 : 0, marginBottom: 24 }}>
      <TextField label="Name" placeholder="e.g. Monty" value={name} onChangeText={setName} error={show(errors.name)} autoFocus={!existing && variant === 'web'} />
      <TextField label="Species" placeholder="e.g. Monstera deliciosa" value={species} onChangeText={setSpecies} />
    </View>
  );

  const roomPicker = (
    <Section title="Room" error={show(errors.room)}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: pad }} accessibilityLabel="Room">
        {rooms.map((r) => (
          <Chip
            key={r}
            label={r}
            selected={!addingRoom && room === r}
            onPress={() => {
              setRoom(r);
              setAddingRoom(false);
            }}
          />
        ))}
        <Chip label="+ New room" accessibilityLabel="Add a new room" selected={addingRoom} onPress={() => setAddingRoom(true)} />
      </ScrollView>
      {addingRoom && (
        <View style={{ paddingHorizontal: pad, marginTop: 8 }}>
          <TextField label="New room name" placeholder="e.g. Office" value={newRoom} onChangeText={setNewRoom} />
        </View>
      )}
    </Section>
  );

  const care = (
    <Group title="Care" footer={show(errors.amount) ?? `Amounts are in ${unitSpoken(unit)}. Change the unit in Settings.`}>
      <FormRow label="Water every">
        <Stepper value={water} min={1} max={60} onChange={setWater} label="watering interval in days" format={(v) => everyDays(v).replace('Every ', '')} />
      </FormRow>
      <FormRow label="Amount per watering">
        <AmountInput value={amount} onChange={setAmount} unit={unitLabel(unit)} spoken={unitSpoken(unit)} />
      </FormRow>
      <FormRow label="Feed every">
        <Stepper value={feed} min={1} max={26} onChange={setFeed} label="feeding interval in weeks" format={(v) => everyWeeks(v).replace('Every ', '')} />
      </FormRow>
    </Group>
  );

  const lightPicker = (
    <Section title="Light">
      <View style={{ paddingHorizontal: pad }}>
        <Segmented label="Light" options={LIGHTS} value={light} onChange={setLight} />
      </View>
    </Section>
  );

  return (
    <FormSheet
      title={existing ? (isIOS ? 'Edit Plant' : 'Edit plant') : isIOS ? 'New Plant' : 'New plant'}
      onCancel={nav.close}
      onConfirm={save}
      confirmLabel={isIOS ? (existing ? 'Done' : 'Add') : 'Save'}
      confirmDisabled={isIOS ? !name.trim() : false}
    >
      {details}
      {roomPicker}
      {care}
      {lightPicker}
      {existing && isIOS && (
        <Group>
          <ListItem title="Delete Plant" titleColor={colors.danger} chevron={false} onPress={() => nav.open({ kind: 'confirmDelete', plantId: existing.id })} accessibilityLabel={`Delete ${existing.name}`} />
        </Group>
      )}
      {existing && variant === 'android' && (
        <View style={{ paddingHorizontal: 16, marginTop: 8 }}>
          <Button label="Delete plant" kind="outline" icon="trash" onPress={() => nav.open({ kind: 'confirmDelete', plantId: existing.id })} />
        </View>
      )}
    </FormSheet>
  );
}

function Section({ title, error, children }: { title: string; error?: string; children: ReactNode }) {
  const { variant } = useEnv();
  const isIOS = variant === 'ios';
  return (
    <View style={{ marginBottom: isIOS ? 24 : 24 }}>
      <T
        accessibilityRole="header"
        type={isIOS ? 'overline' : variant === 'android' ? 'label' : 'label'}
        color={isIOS ? colors.onSurfaceMuted : variant === 'android' ? colors.brandText : colors.onSurface}
        style={{ paddingHorizontal: isIOS ? 32 : variant === 'web' ? 0 : 16, marginBottom: 4 }}
      >
        {title}
      </T>
      {children}
      {error && (
        <T type="footnote" color={colors.danger} style={{ paddingHorizontal: isIOS ? 32 : variant === 'web' ? 0 : 16, marginTop: 4 }} accessibilityLiveRegion="polite">
          {error}
        </T>
      )}
    </View>
  );
}

function FormRow({ label, children }: { label: string; children: ReactNode }) {
  const { variant } = useEnv();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: variant === 'android' ? 64 : 52, paddingHorizontal: variant === 'web' ? 16 : 16, paddingVertical: 4, gap: 12 }}>
      <T type={variant === 'web' ? 'label' : 'body'} style={{ flexShrink: 1 }}>
        {label}
      </T>
      {children}
    </View>
  );
}

function AmountInput({ value, onChange, unit, spoken }: { value: string; onChange: (v: string) => void; unit: string; spoken: string }) {
  const { variant } = useEnv();
  const ts = typeScale[variant];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        borderRadius: variant === 'android' ? 4 : variant === 'ios' ? 9 : 10,
        borderWidth: variant === 'ios' ? 0 : 1,
        borderColor: colors.outlineStrong,
        backgroundColor: variant === 'ios' ? colors.surfaceSunken : colors.surface,
        paddingHorizontal: 12,
        gap: 6,
      }}
    >
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        accessibilityLabel={`Amount per watering in ${spoken}`}
        selectTextOnFocus
        style={[ts.body, { width: 64, textAlign: 'right', color: colors.onSurface, paddingVertical: 8 }, variant === 'web' ? ({ outlineColor: colors.focus } as ViewStyle) : null]}
      />
      <T muted>{unit}</T>
    </View>
  );
}
