import type { ImageSourcePropType } from 'react-native';
import bold from '../../examples/todo/brands/bold.json';
import calm from '../../examples/todo/brands/calm.json';
import playful from '../../examples/todo/brands/playful.json';
import todoComponents from '../../examples/todo/components.json';
import type { AppSpec } from '../engine/spec';
import { designFromJson, DesignBrandSchema, type DesignBrand } from '../library/brand-json';

/**
 * The example: one todo app, three brands. Each brand is a brand JSON as an AI
 * model would write it from the logo beside it; the app's screens and logic
 * are the same for all three, only the design differs.
 */
export type Example = { id: string; brand: DesignBrand; logo: ImageSourcePropType };

/* eslint-disable @typescript-eslint/no-require-imports -- Metro resolves images through require. */
const LOGOS: Record<string, ImageSourcePropType> = {
  calm: require('../../examples/todo/brands/calm.png') as number,
  bold: require('../../examples/todo/brands/bold.png') as number,
  playful: require('../../examples/todo/brands/playful.png') as number,
};
/* eslint-enable @typescript-eslint/no-require-imports */
const logo = (id: string): ImageSourcePropType => LOGOS[id]!;

export const EXAMPLES: readonly Example[] = [
  { id: 'calm', brand: DesignBrandSchema.parse(calm), logo: logo('calm') },
  { id: 'bold', brand: DesignBrandSchema.parse(bold), logo: logo('bold') },
  { id: 'playful', brand: DesignBrandSchema.parse(playful), logo: logo('playful') },
];

/** The library components the todo app really uses (npm run usage), parts included. */
export const TODO_COMPONENTS: readonly string[] = todoComponents;

export const exampleById = (id: string): Example | undefined => EXAMPLES.find((e) => e.id === id);

/** An example's design: generated from its brand JSON, the same way an app would. */
export const exampleSpec = (e: Example): AppSpec => designFromJson(e.brand);
