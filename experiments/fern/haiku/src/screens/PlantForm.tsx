import { useState } from 'react';
import { Button, Field, NumberStepper, Sheet, TextField } from 'appgenome';
import { LIGHT_OPTIONS, ROOM_OPTIONS } from '../data/options';
import { useStore } from '../data/store';
import { amountRange, fromUnit, toUnit } from '../data/units';
import { LIGHTS, ROOMS, type Light, type Plant, type Room, type Unit } from '../data/types';

type Draft = { name: string; species: string; room: Room; light: Light; waterEvery: number; feedEvery: number; amount: number };

const DEFAULT_ML = 250;

const draftOf = (plant: Plant | undefined, unit: Unit): Draft =>
  plant
    ? { name: plant.name, species: plant.species, room: plant.room, light: plant.light, waterEvery: plant.waterEvery, feedEvery: plant.feedEvery, amount: toUnit(plant.waterMl, unit) }
    : { name: '', species: '', room: ROOMS[0], light: LIGHTS[1], waterEvery: 7, feedEvery: 4, amount: toUnit(DEFAULT_ML, unit) };

const newId = (): string => `p${Date.now().toString(36)}`;

/** Add a plant, or edit one. Mounted fresh for each opening (the parent keys it). */
export const PlantForm = ({ plant, visible, onClose }: { plant?: Plant; visible: boolean; onClose: () => void }) => {
  const { data, dispatch } = useStore();
  const unit = data.settings.unit;
  const [draft, setDraft] = useState<Draft>(() => draftOf(plant, unit));
  const change = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const save = () => {
    dispatch({
      type: 'savePlant',
      plant: {
        id: plant?.id ?? newId(),
        name: draft.name.trim(),
        species: draft.species.trim(),
        room: draft.room,
        light: draft.light,
        waterEvery: draft.waterEvery,
        feedEvery: draft.feedEvery,
        waterMl: fromUnit(draft.amount, unit),
      },
    });
    onClose();
  };
  return (
    <Sheet visible={visible} title={plant ? 'Edit plant' : 'New plant'} onClose={onClose}>
      <TextField label="Name" value={draft.name} onChangeText={(name) => change({ name })} autoCapitalize="words" />
      <TextField label="Species" value={draft.species} onChangeText={(species) => change({ species })} autoCapitalize="words" />
      <Field ask="pick" label="Room" options={ROOM_OPTIONS} value={draft.room} onChange={(room) => change({ room })} />
      <Field ask="pick" label="Light" options={LIGHT_OPTIONS} value={draft.light} onChange={(light) => change({ light })} />
      <NumberStepper label="Water every" unit="days" min={1} max={30} value={draft.waterEvery} onChange={(waterEvery) => change({ waterEvery })} />
      <NumberStepper label="Feed every" unit="weeks" min={1} max={12} value={draft.feedEvery} onChange={(feedEvery) => change({ feedEvery })} />
      <NumberStepper label="Amount per watering" unit={unit} {...amountRange(unit)} value={draft.amount} onChange={(amount) => change({ amount })} />
      <Button label="Save plant" disabled={draft.name.trim() === ''} onPress={save} />
    </Sheet>
  );
};
