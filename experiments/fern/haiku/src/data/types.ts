export const ROOMS = ['Living room', 'Kitchen', 'Bedroom', 'Office'] as const;
export type Room = (typeof ROOMS)[number];

export const LIGHTS = ['low', 'medium', 'bright'] as const;
export type Light = (typeof LIGHTS)[number];

export type CareKind = 'water' | 'feed';

export type Plant = {
  id: string;
  name: string;
  species: string;
  room: Room;
  /** Water every this many days. */
  waterEvery: number;
  /** Feed every this many weeks. */
  feedEvery: number;
  light: Light;
  /** How much one watering gives, in millilitres (shown in the chosen unit). */
  waterMl: number;
};

/** One thing done for a plant on a day. Water entries carry the amount given. */
export type CareEntry = {
  id: string;
  plantId: string;
  kind: CareKind;
  /** 'YYYY-MM-DD' */
  date: string;
  ml?: number;
};

export type Unit = 'ml' | 'fl oz';

export type Settings = {
  /** 'HH:MM' */
  reminder: string;
  unit: Unit;
};

export type AppData = {
  plants: Plant[];
  care: CareEntry[];
  settings: Settings;
};
