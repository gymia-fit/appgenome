import { SharedHomeBlock } from './home-shared';
import { useFitnessApp } from '../../domain/fitness/copy';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useCommandModel } from '../../domain/fitness/models';
import { useBlocks } from '../../runtime/app-context';
import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Gauge, RingStack, Sparkline } from '../ui/charts';
import { pressedStyle } from '../ui/motion';
import { Bars, Card, Page, Row, Txt, shortDate, timeOf, weekdayLabels } from '../ui/primitives';
import { Icon, Skeleton } from '../ui/kit';

/**
 * home.command: the info-dense home for gyms with wearables, nutrition,
 * classes and coaching. Every block reads a different model; the layout is a
 * two-column grid of instruments with a timeline of the day.
 */

const HALF = new Set(['week-load', 'rank-card']);

const Panel = ({ title, action, onPress, children, wide = true }: { title: string; action?: string; onPress?: () => void; children: ReactNode; wide?: boolean }) => {
  const theme = useTheme();
  return (
    <Card style={{ width: wide ? '100%' : '48.5%', gap: theme.ui.space.stack }} onPress={onPress} accessibilityLabel={title}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt variant="label">{title}</Txt>
        {action ? <Txt variant="label" color={theme.colors.accentText}>{action} ›</Txt> : null}
      </Row>
      {children}
    </Card>
  );
};

const Vital = ({ label, value, unit, series, good }: { label: string; value: string; unit: string; series: number[]; good: boolean }) => {
  const theme = useTheme();
  return (
    <View style={{ width: '48.5%', backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius, padding: theme.ui.space.stack, gap: theme.ui.space.tight }}>
      <Txt variant="label">{label}</Txt>
      <Row gap="tight" style={{ alignItems: 'flex-end' }}>
        <Txt variant="stat">{value}</Txt>
        <Txt variant="caption">{unit}</Txt>
        <Txt variant="label" color={good ? theme.colors.success : theme.colors.danger} style={{ marginLeft: 'auto' }}>{good ? '▲' : '▼'}</Txt>
      </Row>
      <Sparkline values={series} />
    </View>
  );
};

export const HomeCommand = () => {
  const { home, body, nutrition, coach, classes, community } = useCommandModel();
  const blocks = useBlocks('home');
  const nav = useNavActions();
  const theme = useTheme();
  const { copy } = useFitnessApp();
  if (!home.ready) return <Skeleton blocks={['hero', 'hero', 'row']} />;

  const r = body.readiness;
  const last = body.recovery[body.recovery.length - 1];
  const prev = body.recovery[body.recovery.length - 2];
  const targets = nutrition.day?.targets;
  const nextBooked = classes.mine[0] ?? null;
  const myRank = community.board.findIndex((b) => 'me' in b && b.me) + 1;
  const lastCoach = [...coach.messages].reverse().find((m) => m.from === 'coach') ?? null;
  const advice = r.band === 'high' ? 'Green light: go heavy today.' : r.band === 'steady' ? 'Train as planned, keep RPE ≤ 8.' : 'Recovery day: mobility or zone 2.';

  const renderBlock = (id: string, alone = false) => {
    switch (id) {
      case 'readiness-gauge':
        return (
          <Panel key={id} title="Readiness" action="Body" onPress={() => nav.go('body')}>
            <Row gap="inset">
              <Gauge value={r.score} label={String(r.score)} sub={r.band} size={theme.ui.ring.md} />
              <View style={{ flex: 1, gap: theme.ui.space.inline }}>
                <Txt variant="headline">{advice}</Txt>
                <Txt muted>HRV {r.hrvDelta >= 0 ? '+' : ''}{r.hrvDelta}% vs baseline</Txt>
                {last ? <Txt muted>Sleep {last.sleepHours} h · RHR {last.restingHr}</Txt> : null}
              </View>
            </Row>
          </Panel>
        );
      case 'today-timeline': {
        const items = [
          ...(nutrition.day?.meals ?? []).map((m) => ({ at: m.at, title: m.name, kind: 'Meal', done: true })),
          ...(home.suggested ? [{ at: new Date(Date.now() + 2 * 3_600_000).toISOString(), title: home.suggested.title, kind: 'Workout', done: false }] : []),
          ...(nextBooked ? [{ at: nextBooked.startsAt, title: `${nextBooked.title} · ${nextBooked.room}`, kind: `${nextBooked.waitlistedByMe ? 'Waitlist' : 'Class'}${nextBooked.startsAt.slice(0, 10) === new Date().toISOString().slice(0, 10) ? '' : ` · ${shortDate(nextBooked.startsAt)}`}`, done: false }] : []),
        ].sort((a, b) => a.at.localeCompare(b.at));
        return (
          <Panel key={id} title="Up next" action="Classes" onPress={() => nav.go('classes')}>
            {items.map((item, i) => (
              <Row key={i} gap="stack" style={{ alignItems: 'flex-start' }}>
                <Txt variant="label" numberOfLines={1} style={{ width: theme.ui.column.narrow, marginTop: theme.ui.space.hairline }}>{timeOf(item.at)}</Txt>
                {/* Done = a check in the success colour plus "done" in words (never colour or strikethrough alone). */}
                <View style={{ width: theme.ui.icon.md, height: theme.ui.icon.md, borderRadius: theme.ui.icon.md / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: item.done ? theme.colors.success : 'transparent', borderWidth: item.done ? 0 : theme.ui.track.line, borderColor: theme.colors.accent }}>
                  {item.done ? <Icon name="check" size="xs" color={theme.colors.bg} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={1} muted={item.done}>{item.title}</Txt>
                  <Txt variant="label">{item.done ? `${item.kind} · done` : item.kind}</Txt>
                </View>
              </Row>
            ))}
          </Panel>
        );
      }
      case 'macro-rings':
        return targets ? (
          <Panel key={id} title="Fuel" action="Log" onPress={() => nav.go('nutrition')}>
            <Row gap="inset">
              <RingStack size={theme.ui.ring.md} rings={[
                { value: nutrition.totals.protein / targets.protein, color: theme.series[0] },
                { value: nutrition.totals.carbs / targets.carbs, color: theme.series[1] },
                { value: nutrition.totals.fat / targets.fat, color: theme.series[2] },
              ]} />
              <View style={{ flex: 1, gap: theme.ui.space.inline }}>
                <Txt variant="title">{targets.kcal - nutrition.totals.kcal} kcal left</Txt>
                {(['protein', 'carbs', 'fat'] as const).map((k, i) => (
                  <Row key={k} gap="inline">
                    <View style={{ width: theme.ui.dot, height: theme.ui.dot, borderRadius: theme.ui.dot / 2, backgroundColor: theme.series[i] }} />
                    <Txt muted style={{ flex: 1 }}>{k}</Txt>
                    <Txt>{nutrition.totals[k]}/{targets[k]} g</Txt>
                  </Row>
                ))}
                <Txt muted>Water {(nutrition.day!.waterMl / 1000).toFixed(1)} / {(targets.waterMl / 1000).toFixed(1)} L</Txt>
              </View>
            </Row>
          </Panel>
        ) : null;
      case 'vitals-grid':
        return last && prev ? (
          <Panel key={id} title="Vitals · 14 days" action="Trends" onPress={() => nav.go('body')}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inline }}>
              <Vital label="HRV" value={String(last.hrv)} unit="ms" series={body.recovery.map((x) => x.hrv)} good={last.hrv >= prev.hrv} />
              <Vital label="Resting HR" value={String(last.restingHr)} unit="bpm" series={body.recovery.map((x) => x.restingHr)} good={last.restingHr <= prev.restingHr} />
              <Vital label="Sleep" value={String(last.sleepHours)} unit="h" series={body.recovery.map((x) => x.sleepHours)} good={last.sleepHours >= 7} />
              <Vital label="Weight" value={String(body.latest?.weightKg ?? '–')} unit="kg" series={body.body.map((x) => x.weightKg)} good={body.change <= 0} />
            </View>
          </Panel>
        ) : null;
      case 'coach-note':
        return lastCoach ? (
          <Panel key={id} title={`Coach ${coach.coach?.name ?? ''}`} action="Reply" onPress={() => nav.go('coach')}>
            <Txt>“{lastCoach.body}”</Txt>
          </Panel>
        ) : null;
      case 'week-load':
        return (
          <Panel key={id} title={`Load · ${home.weekCount}/${home.goalPerWeek} sessions`} wide={alone}>
            <Bars values={home.week} labels={weekdayLabels(Date.now())} />
          </Panel>
        );
      case 'rank-card':
        return (
          <Panel key={id} title="Rank · 30 days" wide={alone} onPress={() => nav.go('community')}>
            <Txt variant="number" color={theme.colors.accentText}>#{myRank || '–'}</Txt>
            <Txt muted>{home.streak}-day streak</Txt>
          </Panel>
        );
      default:
        return (
          <View key={id} style={{ width: '100%' }}>
            <SharedHomeBlock id={id} m={home} />
          </View>
        );
    }
  };

  return (
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flexShrink: 1 }}>
          <Txt variant="label">{new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</Txt>
          <Txt variant="title">{home.member.name}</Txt>
        </View>
        {home.suggested ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${copy.start}: ${home.suggested.title}`} onPress={() => { home.start(home.suggested!.id); nav.go('session'); }} style={({ pressed }) => ({ flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline, backgroundColor: theme.colors.accent, borderRadius: theme.shape.button, paddingHorizontal: theme.ui.space.inset, minHeight: theme.system.size.touch, ...(pressed ? pressedStyle(theme) : null), ...theme.lift('glow') })}>
            <Icon name="session" size="md" color={theme.colors.onAccent} />
            {/* A header action is a short verb; the workout's name is in the label and the timeline below. */}
            <Txt variant="headline" numberOfLines={1} color={theme.colors.onAccent}>{copy.start}</Txt>
          </Pressable>
        ) : null}
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: theme.ui.space.stack }}>
        {blocks.flatMap((id, index) => {
          // Half-width instruments are grouped at the position of the first one.
          if (!HALF.has(id)) return [renderBlock(id)];
          const firstHalf = blocks.findIndex((b) => HALF.has(b));
          return index === firstHalf ? blocks.filter((b) => HALF.has(b)).map((b, i, all) => renderBlock(b, all.length === 1)) : [];
        })}
      </View>
    </Page>
  );
};
