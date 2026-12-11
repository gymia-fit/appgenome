import { useState } from 'react';
import { View } from 'react-native';
import { useTrainModel } from '../../domain/fitness/models';
import type { Workout } from '../../domain/fitness/types';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Chip, Divider, Page, Row, Txt } from '../ui/primitives';

const STYLES: (Workout['style'] | 'all')[] = ['all', 'strength', 'conditioning', 'mobility', 'flow'];

/* ---------- train.list: filter, scan, expand, start ---------- */

export const TrainList = () => {
  const m = useTrainModel();
  const nav = useNav();
  const theme = useTheme();
  const { copy } = useApp();
  const [style, setStyle] = useState<(typeof STYLES)[number]>('all');
  const [open, setOpen] = useState<string | null>(null);
  const list = m.workouts.filter((w) => style === 'all' || w.style === style);
  return (
    <Page>
      <Txt variant="display">Workouts</Txt>
      <Row gap={2} style={{ flexWrap: 'wrap' }}>
        {STYLES.map((s) => (
          <Chip key={s} label={s} active={s === style} onPress={() => setStyle(s)} />
        ))}
      </Row>
      <Card style={{ padding: 0, gap: 0 }}>
        {list.map((w, i) => (
          <View key={w.id}>
            {i > 0 ? <Divider /> : null}
            <Card style={{ borderWidth: 0, backgroundColor: 'transparent' }} onPress={() => setOpen(open === w.id ? null : w.id)} accessibilityLabel={w.title}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Txt variant="title">{w.title}</Txt>
                  <Txt muted>{w.focus}</Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt variant="label">{w.minutes} min</Txt>
                  <Txt variant="label">{w.level}</Txt>
                </View>
              </Row>
              {open === w.id ? (
                <View style={{ gap: theme.gap(2), marginTop: theme.gap(2) }}>
                  {w.exercises.map((e) => (
                    <Row key={e.id} style={{ justifyContent: 'space-between' }}>
                      <Txt>{e.name}</Txt>
                      <Txt muted>{e.sets} × {e.target}{e.timed ? 's' : ''}</Txt>
                    </Row>
                  ))}
                  <Button label={copy.start} onPress={() => { m.start(w.id); nav.go('session'); }} />
                </View>
              ) : null}
            </Card>
          </View>
        ))}
      </Card>
    </Page>
  );
};

/* ---------- train.collections: programmes as curated rooms ---------- */

export const TrainCollections = () => {
  const m = useTrainModel();
  const nav = useNav();
  const theme = useTheme();
  const { copy } = useApp();
  return (
    <Page>
      <Txt variant="display">Practices</Txt>
      {m.programs.map((p) => (
        <Card key={p.id} tone="soft" style={{ gap: theme.gap(3) }}>
          <Txt variant="label">{p.weeks} weeks</Txt>
          <Txt variant="title">{p.title}</Txt>
          <Txt muted>{p.blurb}</Txt>
          {p.workoutIds.map((id) => {
            const w = m.workoutById(id);
            if (!w) return null;
            return (
              <Card key={id} onPress={() => { m.start(w.id); nav.go('session'); }} accessibilityLabel={`${copy.start}: ${w.title}`}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt>{w.title}</Txt>
                  <Txt muted>{w.minutes} min</Txt>
                </Row>
              </Card>
            );
          })}
        </Card>
      ))}
    </Page>
  );
};
