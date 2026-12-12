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
      <Row gap="inline">
        {[
          ['Sessions', m.totalSessions],
          ['Hours', Math.round(m.totalMinutes / 60)],
          ['Streak', m.streak],
        ].map(([label, value]) => (
          <Card key={label} style={{ flex: 1 }}>
            <Txt variant="label">{label}</Txt>
            <Txt variant="stat">{value}</Txt>
          </Card>
        ))}
      </Row>
      <Card>
        <Txt variant="label">Weekly volume (kg × reps)</Txt>
        <Bars values={m.volume} size="md" labels={m.volume.map((_, i) => `W${i + 1}`)} />
      </Card>
      <Card>
        <Txt variant="label">Personal records</Txt>
        {m.records.map((r, i) => (
          <View key={r.exerciseId} style={{ gap: theme.ui.space.inline }}>
            {i > 0 ? <Divider /> : null}
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt>{r.name}</Txt>
              <Txt variant="title" color={theme.colors.accentText}>{r.load} kg × {r.reps}</Txt>
            </Row>
          </View>
        ))}
      </Card>
      <Card>
        <Txt variant="label">Recent</Txt>
        {m.history.slice(0, 6).map((h) => (
          <Row key={h.id} style={{ justifyContent: 'space-between' }}>
            <Txt numberOfLines={1} style={{ flex: 1 }}>{h.workoutTitle}</Txt>
            <Txt muted>{shortDate(h.finishedAt)} · {h.minutes}m{h.effort ? ` · RPE ${h.effort}` : ''}</Txt>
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
      <Txt muted>{copy.streak(m.streak)} {copy.totals(m.totalSessions, Math.round(m.totalMinutes / 60))}</Txt>
      {m.history.slice(0, 12).map((h) => (
        <Row key={h.id} gap="stack" style={{ alignItems: 'flex-start' }}>
          <View style={{ alignItems: 'center', width: theme.ui.icon.md, paddingTop: theme.ui.space.tight }}>
            <View style={{ width: theme.ui.dot, height: theme.ui.dot, borderRadius: theme.ui.dot / 2, backgroundColor: theme.colors.accent }} />
            <View style={{ width: theme.ui.track.line, flex: 1, minHeight: theme.ui.leading, backgroundColor: theme.colors.border }} />
          </View>
          <View style={{ flex: 1, gap: theme.ui.space.tight }}>
            <Txt variant="label">{shortDate(h.finishedAt)}</Txt>
            <Txt variant="title">{h.workoutTitle}</Txt>
            <Txt muted>{h.note || copy.sessionNote(h.minutes)}{h.effort ? ` Effort ${h.effort}/10.` : ''}</Txt>
          </View>
        </Row>
      ))}
    </Page>
  );
};
