import { useState } from 'react';
import { useFitnessApp } from '../../domain/fitness/copy';
import { View } from 'react-native';
import { useTrainModel } from '../../domain/fitness/models';
import type { Workout } from '../../domain/fitness/types';

import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Card, Chip, Page, Row, Tap, Txt } from '../ui/primitives';
import { Icon, IconTile, ScreenTitle } from '../ui/kit';
import { EmptyState, SearchField } from '../ui/controls';

const STYLES: (Workout['style'] | 'all')[] = ['all', 'strength', 'conditioning', 'mobility', 'flow'];

/* ---------- train.list: filter, scan, expand, start ---------- */

export const TrainList = () => {
  const m = useTrainModel();
  const nav = useNavActions();
  const theme = useTheme();
  const [style, setStyle] = useState<(typeof STYLES)[number]>('all');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = m.workouts.filter((w) => (style === 'all' || w.style === style) && (!q || `${w.title} ${w.focus}`.toLowerCase().includes(q)));
  return (
    <Page>
      <ScreenTitle overline={`${m.workouts.length} workouts`} title="Workouts" />
      <SearchField label="Search workouts" value={query} onChangeText={setQuery} />
      <Row gap="inline" style={{ flexWrap: 'wrap' }}>
        {STYLES.map((s) => (
          <Chip key={s} label={s[0]!.toUpperCase() + s.slice(1)} active={s === style} onPress={() => setStyle(s)} />
        ))}
      </Row>
      {list.length === 0 ? (
        <EmptyState
          icon="search"
          title="No workouts match"
          body={q ? `Nothing for “${query.trim()}”${style === 'all' ? '' : ` in ${style}`}.` : `No ${style} workouts yet.`}
          action="Show all workouts"
          onAction={() => { setQuery(''); setStyle('all'); }}
        />
      ) : null}
      <View style={{ gap: theme.ui.space.inline }}>
        {list.map((w) => (
          <View key={w.id}>
            <Card onPress={() => nav.go('workout', { id: w.id })} accessibilityLabel={w.title}>
              <Row gap="stack">
                <IconTile icon={w.style} />
                <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
                  <Txt variant="headline" numberOfLines={1}>{w.title}</Txt>
                  <Txt variant="caption" numberOfLines={1}>{w.focus}</Txt>
                  <Row gap="inline" style={{ marginTop: theme.ui.space.hairline }}>
                    <Icon name="clock" size="sm" color={theme.colors.onSurfaceMuted} />
                    <Txt variant="caption">{w.minutes} min · {w.level[0]!.toUpperCase() + w.level.slice(1)}</Txt>
                  </Row>
                </View>
                <Icon name="next" size="md" color={theme.colors.onSurfaceMuted} />
              </Row>
            </Card>
          </View>
        ))}
      </View>
    </Page>
  );
};

/* ---------- train.collections: programmes as curated rooms ---------- */

export const TrainCollections = () => {
  const m = useTrainModel();
  const nav = useNavActions();
  const theme = useTheme();
  const { copy } = useFitnessApp();
  return (
    <Page>
      <ScreenTitle title={copy.library} />
      {m.programs.map((p) => (
        <Card key={p.id} tone="soft" style={{ gap: theme.ui.space.stack }}>
          <Txt variant="label">{p.weeks} weeks</Txt>
          <Tap label={`${p.title}, program details`} onPress={() => nav.go('program', { id: p.id })} align="flex-start">
            <Row gap="inline">
              <Txt variant="title">{p.title}</Txt>
              <Icon name="next" size="md" color={theme.colors.brandText} />
            </Row>
          </Tap>
          <Txt muted>{p.blurb}</Txt>
          {p.workoutIds.map((id) => {
            const w = m.workoutById(id);
            if (!w) return null;
            return (
              <Card key={id} onPress={() => nav.go('workout', { id: w.id })} accessibilityLabel={w.title}>
                <Row gap="stack">
                  <IconTile icon={w.style} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="headline">{w.title}</Txt>
                    <Txt variant="caption">{w.minutes} min</Txt>
                  </View>
                  <Icon name="next" size="md" color={theme.colors.onSurfaceMuted} />
                </Row>
              </Card>
            );
          })}
        </Card>
      ))}
    </Page>
  );
};
