/** The design concepts the site's "Design concepts" page lists, with the rules that check each. */

export type Concept = { name: string; means: string; library: string; rules: string };

export const CONCEPTS: readonly Concept[] = [
  { name: 'Palette first', means: 'Fix the colours before any screen; use only their tints and shades.', library: 'Six tonal palettes from the logo; every colour role is a tone of one.', rules: 'palette.off, off-palette, no-literals' },
  { name: '60-30-10', means: 'About 60% neutral, 30% text and soft fills, 10% strong colour.', library: 'Pages and cards neutral; the brand fills only the main action and selection.', rules: 'colour-share, one-primary' },
  { name: 'Contrast', means: 'Text 4.5:1, graphics and edges 3:1 on what they sit on.', library: 'Every role pair is pushed to its bar when the palette is made.', rules: 'contrast' },
  { name: 'Not colour alone', means: 'A state is also a word or an icon, never only a hue.', library: 'Status chips, tabs and steps carry a label or a mark.', rules: 'nav-current-marked' },
  { name: 'Hierarchy', means: 'One thing matters most; size and weight say how much.', library: 'One primary action per screen, a type scale with few sizes.', rules: 'one-primary, medium-budget, font-sizes, font-weights' },
  { name: 'Proximity', means: 'Related things sit together, groups sit apart.', library: 'Fields keep their label close; stacks take gaps from the space scale.', rules: 'label-proximity, target-spacing' },
  { name: 'Alignment and consistency', means: 'One grid, one spacing scale, one component per job.', library: 'Spacing, radii and sizes come only from the theme.', rules: 'no-literals, edge-hug, raw-value' },
  { name: 'Whitespace and measure', means: 'Room around content; lines short enough to read.', library: 'Density from the brand; text columns capped.', rules: 'line-length, crowded-bar, bar-height' },
];
