import type { BlockConfig, VariantConfig } from './define';

/**
 * The brief for writing a variant: everything a developer or an AI needs in
 * one text, so a variant can be written without reading the engine. The
 * scaffold script prints it and puts the short form at the top of the new
 * .tsx file; the manifest carries the same rules.
 */

export const VARIANT_RULES: readonly string[] = [
  'Take exactly the Props given; a variant changes how the block looks, never what data it needs.',
  'Export the component as default; the file name is <name>.<variant>.tsx beside <name>.<variant>.ts.',
  'Build from the appgenome UI (import from src/ui): Txt, Card, Row, Button, Chip, Bars, ProgressLine, Icon and the rest.',
  'No literal colours, sizes, radii, spacing or font weights: read them from useTheme() so every brand and the accessibility rules still apply.',
  'Navigate with useNavActions().go(<page id>) to the pages listed in links only.',
  'Motion on transform and opacity only.',
  'Every control has an accessible label; touch targets stay at the theme minimum.',
  'Keep text in the props or useStrings(); no hard-coded copy.',
];

export type BriefInput = {
  name: string;
  /** Where the block or component lives, e.g. "components/next-class" or "home/blocks/streak". */
  path: string;
  config: BlockConfig & { about?: string };
  variant: string;
  variantConfig?: Partial<VariantConfig>;
  /** The default drawing's source, when there is one. */
  baseSource?: string;
};

export const propsType = (props: BlockConfig['props']): string =>
  props && Object.keys(props).length > 0
    ? `export type Props = {\n${Object.entries(props).map(([k, t]) => `  ${k}: ${t};`).join('\n')}\n};`
    : 'export type Props = Record<string, never>;';

export const variantBrief = (b: BriefInput): string => {
  const style = b.variantConfig?.style && Object.keys(b.variantConfig.style).length > 0 ? JSON.stringify(b.variantConfig.style) : 'not set yet: say which brands it suits (style vector, 0..1 per dimension)';
  return [
    `Write the "${b.variant}" variant of "${b.config.label ?? b.name}" (${b.path}).`,
    '',
    `What it is: ${b.config.describe ?? '(no describe yet: add one to the config)'}`,
    b.config.about ? `It shows the content of the page "${b.config.about}".` : '',
    b.config.links?.length ? `It may open: ${b.config.links.join(', ')}.` : 'It opens no other page.',
    b.variantConfig?.describe ? `What is different in this variant: ${b.variantConfig.describe}` : '',
    b.variantConfig?.prompt ? `Request: ${b.variantConfig.prompt}` : '',
    `Brands it should suit: ${style}`,
    '',
    'Props (the same for every variant):',
    propsType(b.config.props),
    '',
    'Rules:',
    ...VARIANT_RULES.map((r) => `- ${r}`),
    ...(b.baseSource ? ['', 'The default drawing, for reference:', '```tsx', b.baseSource.trim(), '```'] : []),
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');
};
