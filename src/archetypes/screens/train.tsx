import { useState } from 'react';
import { View } from 'react-native';
import { useTrainModel } from '../../domain/fitness/models';
import type { Workout } from '../../domain/fitness/types';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Chip, Page, Row, Txt } from '../ui/primitives';
import { Icon, IconTile, ScreenTitle } from '../ui/kit';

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
      <ScreenTitle overline={`${m.workouts.length} workouts`} title="Workouts" />
      <Row gap={2} style={{ flexWrap: 'wrap' }}>
        {STYLES.map((s) => (
          <Chip key={s} label={s[0]!.toUpperCase() + s.slice(1)} active={s === style} onPress={() => setStyle(s)} />
        ))}
      </Row>
      <View style={{ gap: theme.gap(2) }}>
        {list.map((w) => (
          <View key={w.id}>
            <Card onPress={() => setOpen(open === w.id ? null : w.id)} accessibilityLabel={w.title}>
              <Row gap={3}>
                <IconTile icon={w.style} size={48} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt style={{ fontWeight: '700', fontSize: 17, lineHeight: 22 }} numberOfLines={1}>{w.title}</Txt>
                  <Txt muted style={{ fontSize: 14, lineHeight: 20 }} numberOfLines={1}>{w.focus}</Txt>
                  <Row gap={1.5} style={{ marginTop: 2 }}>
                    <Icon name="clock" size={13} color={theme.colors.textMuted} />
                    <Txt muted style={{ fontSize: 13, lineHeight: 18 }}>{w.minutes} min · {w.level[0]!.toUpperCase() + w.level.slice(1)}</Txt>
                  </Row>
                </View>
                <Icon name="next" size={18} color={theme.colors.textMuted} />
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
      </View>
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
      <ScreenTitle title="Practices" />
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
                <Row gap={3}>
                  <IconTile icon={w.style} size={40} />
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontWeight: '600' }}>{w.title}</Txt>
                    <Txt muted style={{ fontSize: 13, lineHeight: 18 }}>{w.minutes} min</Txt>
                  </View>
                  <Icon name="session" size={18} color={theme.colors.accent} />
                </Row>
              </Card>
            );
          })}
        </Card>
      ))}
    </Page>
  );
};
