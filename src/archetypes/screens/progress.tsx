import { View } from 'react-native';
import { useProgressModel } from '../../domain/fitness/models';
import { useApp } from '../../runtime/app-context';
import { useTheme } from '../../runtime/theme';
import { Bars, Card, Divider, Page, Row, Txt, shortDate } from '../ui/primitives';
import { ScreenTitle } from '../ui/kit';

/* ---------- progress.charts: volume, records, tables ---------- */

export const ProgressCharts = () => {
  const m = useProgressModel();
  const theme = useTheme();
  return (
    <Page>
      <ScreenTitle title="Progress" />
      <Row gap={2}>
        {[
          ['Sessions', m.totalSessions],
          ['Hours', Math.round(m.totalMinutes / 60)],
          ['Streak', m.streak],
        ].map(([label, value]) => (
          <Card key={label} style={{ flex: 1 }}>
            <Txt variant="label">{label}</Txt>
            <Txt variant="number" style={{ fontSize: 32, lineHeight: 38 }}>{value}</Txt>
          </Card>
        ))}
      </Row>
      <Card>
        <Txt variant="label">Weekly volume (kg × reps)</Txt>
        <Bars values={m.volume} height={110} labels={m.volume.map((_, i) => `W${i + 1}`)} />
      </Card>
      <Card>
        <Txt variant="label">Personal records</Txt>
        {m.records.map((r, i) => (
          <View key={r.exerciseId} style={{ gap: theme.gap(2) }}>
            {i > 0 ? <Divider /> : null}
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt>{r.name}</Txt>
              <Txt variant="title" color={theme.colors.accent}>{r.load} kg × {r.reps}</Txt>
            </Row>
          </View>
        ))}
      </Card>
      <Card>
        <Txt variant="label">Recent</Txt>
        {m.history.slice(0, 6).map((h) => (
          <Row key={h.id} style={{ justifyContent: 'space-between' }}>
            <Txt numberOfLines={1} style={{ flex: 1 }}>{h.workoutTitle}</Txt>
            <Txt muted>{shortDate(h.finishedAt)} · {h.minutes}m</Txt>
          </Row>
        ))}
      </Card>
    </Page>
  );
};

/* ---------- progress.journal: practice as a diary ---------- */

export const ProgressJournal = () => {
  const m = useProgressModel();
  const theme = useTheme();
  const { copy } = useApp();
  return (
    <Page>
      <ScreenTitle title="Journal" />
      <Txt muted>{copy.streak(m.streak)} {m.totalSessions} practices, {Math.round(m.totalMinutes / 60)} hours on the mat.</Txt>
      {m.history.slice(0, 12).map((h) => (
        <Row key={h.id} gap={3} style={{ alignItems: 'flex-start' }}>
          <View style={{ alignItems: 'center', width: 18, paddingTop: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.accent }} />
            <View style={{ width: 2, height: 60, backgroundColor: theme.colors.border }} />
          </View>
          <View style={{ flex: 1, gap: theme.gap(1) }}>
            <Txt variant="label">{shortDate(h.finishedAt)}</Txt>
            <Txt variant="title">{h.workoutTitle}</Txt>
            <Txt muted>{h.note || `${h.minutes} minutes of practice.`}</Txt>
          </View>
        </Row>
      ))}
    </Page>
  );
};
