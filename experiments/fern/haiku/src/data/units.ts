import type { Unit } from './types';

const ML_PER_FL_OZ = 29.5735;

/** An amount in the chosen unit, as text: "300 ml" or "10.1 fl oz". */
export const amountText = (ml: number, unit: Unit): string =>
  unit === 'ml' ? `${Math.round(ml)} ml` : `${(ml / ML_PER_FL_OZ).toFixed(1)} fl oz`;

/** A stored amount as a number in the chosen unit, for a stepper. */
export const toUnit = (ml: number, unit: Unit): number =>
  unit === 'ml' ? Math.round(ml) : Math.round((ml / ML_PER_FL_OZ) * 2) / 2;

/** A number typed or stepped in the chosen unit, stored as millilitres. */
export const fromUnit = (value: number, unit: Unit): number =>
  unit === 'ml' ? Math.round(value) : Math.round(value * ML_PER_FL_OZ);

export const amountRange = (unit: Unit) => (unit === 'ml' ? { min: 25, max: 1000, step: 25 } : { min: 1, max: 32, step: 0.5 });
