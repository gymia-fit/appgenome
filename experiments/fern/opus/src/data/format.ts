import type { CareKind, Light, WaterUnit } from './types';

export const ML_PER_FL_OZ = 29.5735;

export function mlToUnit(ml: number, unit: WaterUnit): number {
  return unit === 'ml' ? Math.round(ml) : Math.round((ml / ML_PER_FL_OZ) * 10) / 10;
}

export function unitToMl(value: number, unit: WaterUnit): number {
  return unit === 'ml' ? Math.round(value) : Math.round(value * ML_PER_FL_OZ);
}

export function unitLabel(unit: WaterUnit): string {
  return unit === 'ml' ? 'ml' : 'fl oz';
}

export function unitSpoken(unit: WaterUnit): string {
  return unit === 'ml' ? 'millilitres' : 'fluid ounces';
}

/** "500 ml" or "16.9 fl oz" */
export function formatAmount(ml: number, unit: WaterUnit): string {
  return `${mlToUnit(ml, unit)} ${unitLabel(unit)}`;
}

export const LIGHT_LABEL: Record<Light, string> = {
  low: 'Low light',
  medium: 'Medium light',
  bright: 'Bright light',
};

export const LIGHT_SHORT: Record<Light, string> = { low: 'Low', medium: 'Medium', bright: 'Bright' };

export const KIND_VERB: Record<CareKind, string> = { water: 'Water', feed: 'Feed' };
export const KIND_PAST: Record<CareKind, string> = { water: 'Watered', feed: 'Fed' };

export function everyDays(n: number): string {
  return n === 1 ? 'Every day' : `Every ${n} days`;
}

export function everyWeeks(n: number): string {
  return n === 1 ? 'Every week' : `Every ${n} weeks`;
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
