import type { ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useCore, useHomeModel } from '../../domain/fitness/models';
import { useApp, useBlocks } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { SharedHomeBlock } from './home-shared';
import { Bars, Card, Page, Row, Txt, shortDate, timeOf, weekdayLabels } from '../ui/primitives';

type HomeModel = Extract<ReturnType<typeof useHomeModel>, { ready: true }>;

const Loading = () => (
  <Page>
    <Txt muted>Loading…</Txt>
  </Page>
);

/* ---------- home.dashboard: numbers first, dense, everything at a glance ---------- */

const DashboardBlock = ({ id, m }: { id: string; m: HomeModel }) => {
  const theme = useTheme();
  const nav = useNav();
  const { copy } = useApp();
  const core = useCore();
  const start = (workoutId: string) => {
    m.start(workoutId);
    nav.go('session');
  };
  switch (id) {
    case 'start-cta':
      return m.suggested ? (
        <Card tone="accent" onPress={() => start(m.suggested!.id)} accessibilityLabel={`${copy.start}: ${m.suggested.title}`}>
          <Txt variant="label" color={theme.colors.onAccent}>Today · {m.suggested.minutes} min</Txt>
          <Txt variant="display" color={theme.colors.onAccent}>{m.suggested.title}</Txt>
          <Txt color={theme.colors.onAccent}>{m.suggested.focus} — {copy.start} →</Txt>
        </Card>
      ) : null;
    case 'streak':
      return (
        <Card>
          <Row>
            <Txt variant="number" color={theme.colors.accent}>{m.streak}</Txt>
            <Txt style={{ flex: 1 }}>{copy.streak(m.streak)}</Txt>
          </Row>
        </Card>
      );
    case 'week-bars':
      return (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="label">Last 7 days</Txt>
            <Txt variant="label">{m.weekCount}/{m.goalPerWeek} goal</Txt>
          </Row>
          <Bars values={m.week} labels={weekdayLabels(core.now())} height={56} />
        </Card>
      );
    case 'stats-row':
      return (
        <Row gap={2}>
          {[
            ['Streak', `${m.streak}d`],
            ['This week', `${m.weekCount}`],
            ['Last', m.lastSession ? `${m.lastSession.minutes}m` : '—'],
          ].map(([label, value]) => (
            <Card key={label} style={{ flex: 1 }}>
              <Txt variant="label">{label}</Txt>
              <Txt variant="title">{value}</Txt>
            </Card>
          ))}
        </Row>
      );
    case 'next-class':
      return m.nextClass ? (
        <Card>
          <Txt variant="label">Next class · {timeOf(m.nextClass.startsAt)}</Txt>
          <Txt variant="title">{m.nextClass.title}</Txt>
          <Txt muted>with {m.nextClass.coach} · {m.nextClass.spotsLeft} spots left</Txt>
        </Card>
      ) : null;
    case 'top-post':
      return m.highlight ? (
        <Card onPress={() => nav.go('community')}>
          <Txt variant="label">Top of the board · {m.highlight.cheers} {copy.cheer.toLowerCase()}</Txt>
          <Txt>“{m.highlight.body}” — {m.highlight.author}</Txt>
        </Card>
      ) : null;
    case 'programs-strip':
      return (
        <View style={{ gap: theme.gap(2) }}>
          <Txt variant="label">Programs</Txt>
          <Row gap={2}>
            {m.programs.slice(0, 2).map((p) => (
              <Card key={p.id} tone="alt" style={{ flex: 1 }} onPress={() => nav.go('train')}>
                <Txt variant="title" numberOfLines={2}>{p.title}</Txt>
                <Txt muted>{p.weeks} weeks</Txt>
              </Card>
            ))}
          </Row>
        </View>
      );
    default:
      return <SharedHomeBlock id={id} m={m} />;
  }
};

export const HomeDashboard = () => {
  const m = useHomeModel(['strength', 'conditioning']);
  const blocks = useBlocks('home');
  const { copy } = useApp();
  if (!m.ready) return <Loading />;
  return (
    <Page>
      <Txt variant="label">{copy.greeting(m.member.name)}</Txt>
      {blocks.map((id) => (
        <DashboardBlock key={id} id={id} m={m} />
      ))}
    </Page>
  );
};

/* ---------- home.sanctuary: photo-led, one thing at a time, lots of air ---------- */

const Section = ({ title, children }: { title: string; children: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.gap(2.5) }}>
      <Txt variant="title">{title}</Txt>
      {children}
    </View>
  );
};

const SanctuaryBlock = ({ id, m }: { id: string; m: HomeModel }) => {
  const theme = useTheme();
  const nav = useNav();
  const { copy, photo, spec } = useApp();
  switch (id) {
    case 'greeting-hero':
      return (
        <View style={{ borderRadius: theme.radius * 1.5, overflow: 'hidden' }}>
          <Image source={photo} style={{ width: '100%', height: 240 }} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: theme.gap(5), backgroundColor: `${theme.colors.surface}e6`, gap: theme.gap(1) }}>
            <Txt variant="display">{copy.greeting(m.member.name)}</Txt>
            <Txt muted>{spec.brand.tagline}</Txt>
          </View>
        </View>
      );
    case 'practice-card':
      return m.suggested ? (
        <Section title="Today's practice">
          <Card tone="soft" onPress={() => { m.start(m.suggested!.id); nav.go('session'); }} accessibilityLabel={`${copy.start}: ${m.suggested.title}`}>
            <Txt variant="title">{m.suggested.title}</Txt>
            <Txt muted>{m.suggested.minutes} minutes · {m.suggested.focus}</Txt>
            <Txt color={theme.colors.accent} style={{ fontWeight: '700' }}>{copy.start}</Txt>
          </Card>
        </Section>
      ) : null;
    case 'week-dots':
      return (
        <Section title="This week">
          <Row gap={2.5}>
            {m.week.map((count, i) => (
              <View
                key={i}
                accessibilityLabel={count > 0 ? 'practised' : 'rest day'}
                style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: count > 0 ? theme.colors.accent : theme.colors.border }}
              />
            ))}
            <Txt muted style={{ marginLeft: theme.gap(2) }}>{m.weekCount >= m.goalPerWeek ? `${m.weekCount} this week · goal met` : `${m.weekCount} of ${m.goalPerWeek}`}</Txt>
          </Row>
        </Section>
      );
    case 'classes-list':
      return (
        <Section title="Upcoming classes">
          {/* A glance, not the timetable: the next few, then a way to the rest. */}
          {m.classes.slice(0, 4).map((c) => (
            <Row key={c.id} style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Txt>{c.title}</Txt>
                <Txt muted>{c.coach}</Txt>
              </View>
              <Txt muted>{shortDate(c.startsAt)} · {timeOf(c.startsAt)}</Txt>
            </Row>
          ))}
          {m.classes.length > 4 && spec.screens.classes ? (
            <Pressable onPress={() => nav.go('classes')} accessibilityRole="link" style={{ minHeight: theme.system.size.touch, justifyContent: 'center' }}>
              <Txt color={theme.colors.accent}>All {m.classes.length} classes →</Txt>
            </Pressable>
          ) : null}
        </Section>
      );
    case 'intention':
      return (
        <View style={{ paddingVertical: theme.gap(4), alignItems: 'center' }}>
          <Txt variant="title" style={{ textAlign: 'center', fontStyle: 'italic' }}>{copy.intention}</Txt>
        </View>
      );
    case 'circle-note':
      return m.highlight ? (
        <Section title="From the circle">
          <Card onPress={() => nav.go('community')}>
            <Txt>{m.highlight.body}</Txt>
            <Txt muted>— {m.highlight.author}</Txt>
          </Card>
        </Section>
      ) : null;
    default:
      return <SharedHomeBlock id={id} m={m} />;
  }
};

export const HomeSanctuary = () => {
  const m = useHomeModel(['flow', 'mobility']);
  const blocks = useBlocks('home');
  if (!m.ready) return <Loading />;
  return (
    <Page>
      {blocks.map((id) => (
        <SanctuaryBlock key={id} id={id} m={m} />
      ))}
    </Page>
  );
};
