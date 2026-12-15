import { LIGHT_LABEL } from './format';
import { LIGHTS, ROOMS } from './types';

export const ROOM_OPTIONS = ROOMS.map((room) => ({ value: room, label: room }));
export const LIGHT_OPTIONS = LIGHTS.map((light) => ({ value: light, label: LIGHT_LABEL[light] }));
export const UNIT_OPTIONS = [
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'fl oz', label: 'Fluid ounces (fl oz)' },
] as const;
