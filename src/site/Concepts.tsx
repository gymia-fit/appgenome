import { View } from 'react-native';
import { definePalettes, PALETTE_FAMILIES, PALETTE_TONES } from '../engine/palettes';
import { DataTable, type TableColumn } from '../archetypes/ui/extras';
import { CONCEPTS, type Concept } from './concepts-data';
import { Block, Bullets, Code, Eyebrow, PageTitle, T, usePageSpec, useSite } from './chrome';

/**
 * The design concepts every designer works by, in the order they work: the
 * palette first, then how it shares a screen, then the rest. Each one names
 * the rules that hold the library and the apps built with it to it.
 */

const COLUMNS: readonly TableColumn<Concept>[] = [
  { key: 'name', label: 'Concept', value: (c) => c.name },
  { key: 'means', label: 'What it means', value: (c) => c.means, weight: 2 },
  { key: 'library', label: 'How the library keeps it', value: (c) => c.library, weight: 2 },
  { key: 'rules', label: 'Checked by', mono: true, value: (c) => c.rules },
];

const PALETTE_CMD = `npx tsx skills/appgenome/scripts/palette.ts --primary <logo colour> --accent <logo second colour>`;

export const Concepts = ({ seed }: { seed: number }) => {
  const spec = usePageSpec(seed);
  const { theme } = useSite();
  const sp = theme.ui.space;
  const palettes = definePalettes({ primary: spec.brand.primary, ...(spec.brand.accent ? { accent: spec.brand.accent } : {}), warmth: spec.brand.vector.warmth });
  const tile = theme.ui.icon.md;
  return (
    <>
      <PageTitle trail="How the design works" title="Design concepts" summary="The palette comes first. Then the rules every designer works by, each checked on every screen." />
      <Block title="1. The palette" intro="From the logo's colours, six tonal palettes. Every colour on screen is one of these tones, picked for a role.">
        {/* Colours shown as content: the off-palette rule passes them by. */}
        <View {...({ dataSet: { agSeries: '1' } } as object)} style={{ gap: sp.tight }}>
          {PALETTE_FAMILIES.map((f) => (
            <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: sp.inline }}>
              <T role="caption" mono style={{ width: tile * 3 }}>{f}</T>
              <View accessibilityLabel={`${f} palette`} style={{ flexDirection: 'row', flex: 1, borderRadius: theme.shape.chip, overflow: 'hidden' }}>
                {PALETTE_TONES.map((t) => <View key={t} style={{ flex: 1, height: tile, backgroundColor: palettes[f].tones[t] }} />)}
              </View>
            </View>
          ))}
        </View>
        <Bullets
          items={[
            'brand: the logo colour. accent: the logo\'s second colour, or the brand again.',
            'neutral: greys leaning toward the brand, for pages, cards and text.',
            'success, warning, danger: kept apart from the brand hue so they never read as it.',
          ]}
        />
        <Code title="Print a brand's palettes, roles and contrast" code={PALETTE_CMD} />
      </Block>
      <Block title="2. How a screen shares it: 60-30-10">
        <Bullets
          items={[
            '60%: bg and surface, the neutrals.',
            '30%: text, edges and soft fills (brandContainer).',
            '10%: strong colour, brand, for the main action, selection and links.',
          ]}
        />
      </Block>
      <Block title="3. Every concept, and what checks it">
        <Eyebrow>Concepts</Eyebrow>
        <DataTable label="Design concepts" wrap rows={CONCEPTS} keyOf={(c) => c.name} columns={COLUMNS} />
      </Block>
    </>
  );
};
