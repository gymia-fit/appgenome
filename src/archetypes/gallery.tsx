import { componentBeauty } from '../engine/anatomy';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { COMPONENTS, componentCode } from '../engine/components';
import { useApp } from '../runtime/app-context';
import { useTheme } from '../runtime/theme';
import { SectionHeader } from './ui/kit';
import { Page, Row, Txt } from './ui/primitives';
import { ComponentPreview, hasPreview } from './previews';

/**
 * Every component of the app's genome on one page, in this brand. The heading
 * of each shows its code and genes, so a shuffle visibly restyles all of them
 * and the codes show which ones changed (and which parents changed with them).
 */
const Spec = ({ id, children }: { id: string; children: ReactNode }) => {
  const theme = useTheme();
  const def = COMPONENTS.find((c) => c.id === id);
  const beauty = componentBeauty(theme.system)[id];
  const genes = Object.entries(theme.genes[id] ?? {})
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ');
  return (
    <View style={{ gap: theme.ui.space.stack }}>
      <View>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="headline">{def?.label ?? id}</Txt>
          <Txt variant="micro" style={{ fontVariant: ['tabular-nums'] }}>{componentCode(theme.genes, id)}</Txt>
        </Row>
        <Txt variant="caption">
          {genes}
          {def && def.uses.length > 0 ? ` · uses ${def.uses.join(', ')}` : ''}
          {beauty !== undefined ? ` · proportions ${Math.round(beauty * 100)}%` : ''}
        </Txt>
      </View>
      {children}
    </View>
  );
};


const Level = ({ title, children }: { title: string; children: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.ui.space.section }}>
      <SectionHeader title={title} />
      {children}
    </View>
  );
};

export const ComponentGallery = () => {
  const theme = useTheme();
  const { spec } = useApp();
  const levels: { title: string; level: string }[] = [
    { title: 'Atoms', level: 'atom' },
    { title: 'Molecules', level: 'molecule' },
    { title: 'Organisms', level: 'organism' },
  ];
  return (
    <View style={{ flex: 1 }}>
      <Page>
        <View>
          <Txt variant="label">{spec.brand.name}</Txt>
          <Txt variant="display">Components</Txt>
          <Txt muted>{COMPONENTS.length} components, each drawn from this app's genome. Shuffle to see every one change within the rules.</Txt>
        </View>
        {levels.map((l) => (
          <Level key={l.level} title={l.title}>
            {COMPONENTS.filter((c) => c.level === l.level && hasPreview(c.id)).map((c) => (
              <Spec key={c.id} id={c.id}>
                <ComponentPreview id={c.id} />
              </Spec>
            ))}
          </Level>
        ))}
        <View style={{ height: theme.ui.space.section }} />
      </Page>
    </View>
  );
};
