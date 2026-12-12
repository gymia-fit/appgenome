import { View } from 'react-native';
import { useCore, useProfileModel, useProgressModel } from '../../domain/fitness/models';
import { loadIn } from '../../domain/fitness/insights';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Bars, Card, Page, Row, Txt, shortDate } from '../ui/primitives';
import { IconTile, ListRow, ScreenTitle, SectionHeader } from '../ui/kit';
import { MonthGrid, Shelf, StatTile, Timeline } from '../ui/blocks';
import { AchievementCard } from './home-shared';

const MONDAY_FIRST = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/* ---------- progress.charts: volume, records, tables ---------- */

export const ProgressCharts = () => {
  const m = useProgressModel();
  const nav = useNav();
  const core = useCore();
  const units = useProfileModel().settings?.units ?? 'kg';
  const theme = useTheme();
  return (
    <Page onRefresh={core.actions.load}>
      <ScreenTitle title="Progress" />
      <Row gap="inline">
        <StatTile label="Sessions" value={m.totalSessions} series={m.volume.map((v) => (v > 0 ? 1 : 0))} />
        <StatTile label="Hours" value={Math.round(m.totalMinutes / 60)} />
        <StatTile label="Streak" value={m.streak} unit="d" />
      </Row>
      <Card>
        <Txt variant="label">Last 5 weeks</Txt>
        <MonthGrid days={m.calendar} labels={MONDAY_FIRST} />
      </Card>
      <Card>
        <Txt variant="label">Weekly volume ({units} × reps)</Txt>
        <Bars values={m.volume.map((v) => loadIn(v, units))} size="md" labels={m.volume.map((_, i) => `W${i + 1}`)} />
      </Card>
      <View style={{ gap: theme.ui.space.inline }}>
        <SectionHeader title="Personal records" />
        <Card style={{ paddingVertical: theme.ui.space.tight }}>
          {m.records.map((r, i) => (
            <ListRow
              key={r.exerciseId}
              leading={<IconTile icon="record" />}
              title={r.name}
              subtitle={`${loadIn(r.load, units)} ${units} × ${r.reps}`}
              onPress={() => nav.go('exercise', { id: r.exerciseId })}
              last={i === m.records.length - 1}
            />
          ))}
        </Card>
      </View>
      <Shelf title="Achievements" items={m.achievements} keyOf={(a) => a.id} render={(a, size) => <AchievementCard a={a} height={size.height} />} />
      <View style={{ gap: theme.ui.space.inline }}>
        <SectionHeader title="Recent" />
        <Card style={{ paddingVertical: theme.ui.space.tight }}>
          {m.history.slice(0, 6).map((h, i, all) => (
            <ListRow
              key={h.id}
              title={h.workoutTitle}
              subtitle={`${shortDate(h.finishedAt)} · ${h.minutes} min${h.effort ? ` · effort ${h.effort}/10` : ''}`}
              onPress={() => nav.go('log', { id: h.id })}
              last={i === all.length - 1}
            />
          ))}
        </Card>
      </View>
    </Page>
  );
};

/* ---------- progress.journal: practice as a diary ---------- */

export const ProgressJournal = () => {
  const m = useProgressModel();
  const nav = useNav();
  const core = useCore();
  const { copy } = useApp();
  return (
    <Page onRefresh={core.actions.load}>
      <ScreenTitle title="Journal" />
      <Txt muted>{copy.streak(m.streak)} {copy.totals(m.totalSessions, Math.round(m.totalMinutes / 60))}</Txt>
      <Card>
        <MonthGrid days={m.calendar} labels={MONDAY_FIRST} />
      </Card>
      <Timeline
        items={m.history.slice(0, 12).map((h) => ({
          key: h.id,
          time: shortDate(h.finishedAt),
          title: h.workoutTitle,
          detail: `${h.note || copy.sessionNote(h.minutes)}${h.effort ? ` Effort ${h.effort}/10.` : ''}`,
          done: true,
          onPress: () => nav.go('log', { id: h.id }),
        }))}
      />
    </Page>
  );
};
