export type Light = 'low' | 'medium' | 'bright';
export type CareKind = 'water' | 'feed';
export type WaterUnit = 'ml' | 'floz';

/** Calendar dates are stored as local `YYYY-MM-DD` strings. */
export type ISODate = string;

export type Plant = {
  id: string;
  name: string;
  species: string;
  room: string;
  waterEveryDays: number;
  feedEveryWeeks: number;
  light: Light;
  /** Amount per watering, always stored in millilitres. */
  waterAmountMl: number;
  addedOn: ISODate;
};

export type CareEvent = {
  id: string;
  plantId: string;
  kind: CareKind;
  date: ISODate;
  /** Millilitres, for waterings. */
  amountMl?: number;
};

export type Settings = {
  remindersOn: boolean;
  /** Minutes after midnight. */
  reminderMinutes: number;
  unit: WaterUnit;
};

export type PlantDraft = Omit<Plant, 'id' | 'addedOn'>;

export type State = {
  today: ISODate;
  plants: Plant[];
  events: CareEvent[];
  settings: Settings;
};
