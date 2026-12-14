import type { ReactNode } from 'react';
import { useFitnessApp } from '../../domain/fitness/copy';
import { View } from 'react-native';
import { useCore, useHomeModel } from '../../domain/fitness/models';
import { useBlocks } from '../../runtime/app-context';
import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { SharedHomeBlock } from './home-shared';
import { Bars, Card, Page, Row, Txt, timeOf, weekdayLabels } from '../ui/primitives';
import { DateTile, Icon, IconTile, ListRow, PhotoHero, ScreenTitle, SectionHeader, Skeleton, todayLine } from '../ui/kit';
import { Avatar } from '../ui/controls';
import { Shelf, StatTile } from '../ui/blocks';

type HomeModel = Extract<ReturnType<typeof useHomeModel>, { ready: true }>;

const Loading = () => <Skeleton />;

/* ---------- home.dashboard: numbers first, dense, everything at a glance ---------- */

const DashboardBlock = ({ id, m }: { id: string; m: HomeModel }) => {
  const theme = useTheme();
  const nav = useNavActions();
  const { copy, photo, spec } = useFitnessApp();
  const core = useCore();
  const start = (workoutId: string) => {
    m.start(workoutId);
    nav.go('session');
  };
  switch (id) {
    case 'start-cta':
      return m.suggested ? (
        <PhotoHero
          photo={photo}
          eyebrow={`Today · ${m.suggested.minutes} min`}
          title={m.suggested.title}
          meta={m.suggested.focus}
          cta={copy.start}
          onPress={() => start(m.suggested!.id)}
        />
      ) : null;
    case 'streak':
      return (
        <Card>
          <Row>
            <IconTile icon="streak" />
            <Txt variant="stat" color={theme.colors.brandText}>{m.streak}</Txt>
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
          <Bars values={m.week} labels={weekdayLabels(core.now())} />
        </Card>
      );
    case 'stats-row':
      return (
        <Row gap="inline">
          <StatTile label="Streak" value={m.streak} unit="d" />
          <StatTile label="This week" value={`${m.weekCount}/${m.goalPerWeek}`} series={m.week} />
          <StatTile label="Last" value={m.lastSession ? m.lastSession.minutes : '–'} unit={m.lastSession ? 'min' : undefined} />
        </Row>
      );
    case 'next-class':
      return m.nextClass ? (
        <View style={{ gap: theme.ui.space.inline }}>
          <SectionHeader title="Next class" action="Timetable" onAction={() => nav.go('classes')} />
          <Card list>
            <ListRow
              leading={<DateTile iso={m.nextClass.startsAt} />}
              title={m.nextClass.title}
              subtitle={`${timeOf(m.nextClass.startsAt)} · ${m.nextClass.coach} · ${m.nextClass.spotsLeft} spots left`}
              onPress={spec.screens.class ? () => nav.go('class', { id: m.nextClass!.id }) : undefined}
              last
            />
          </Card>
        </View>
      ) : null;
    case 'top-post':
      return m.highlight ? (
        <Card onPress={() => nav.go('community')}>
          <Row gap="stack">
            <Avatar name={m.highlight.author} />
            <View style={{ flex: 1 }}>
              <Txt variant="headline">{m.highlight.author}</Txt>
              <Txt variant="caption">Top of the board · {m.highlight.cheers} {copy.cheer.toLowerCase()}</Txt>
            </View>
          </Row>
          <Txt>{m.highlight.body}</Txt>
        </Card>
      ) : null;
    case 'programs-strip':
      return (
        <Shelf
          title="Programs"
          action="See all"
          onAction={() => nav.go('train')}
          items={m.programs}
          keyOf={(p) => p.id}
          render={(p, size) => (
            <Card tone="alt" style={{ minHeight: size.height, justifyContent: 'space-between' }} onPress={() => nav.go('program', { id: p.id })} accessibilityLabel={`${p.title}, ${p.weeks} weeks`}>
              <IconTile icon="program" />
              <View style={{ gap: theme.ui.space.hairline }}>
                <Txt variant="headline" numberOfLines={2}>{p.title}</Txt>
                <Txt variant="caption" numberOfLines={2}>{p.weeks} weeks · {p.blurb}</Txt>
              </View>
            </Card>
          )}
        />
      );
    default:
      return <SharedHomeBlock id={id} m={m} />;
  }
};

export const HomeDashboard = () => {
  const m = useHomeModel(['strength', 'conditioning']);
  const blocks = useBlocks('home');
  const { copy } = useFitnessApp();
  if (!m.ready) return <Loading />;
  return (
    <Page>
      <ScreenTitle overline={todayLine()} title={copy.greeting(m.member.name)} />
      {blocks.map((id) => (
        <DashboardBlock key={id} id={id} m={m} />
      ))}
    </Page>
  );
};

/* ---------- home.sanctuary: photo-led, one thing at a time, lots of air ---------- */

const Section = ({ title, children, action, onAction }: { title: string; children: ReactNode; action?: string; onAction?: () => void }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.ui.space.stack }}>
      <SectionHeader title={title} action={action} onAction={onAction} />
      {children}
    </View>
  );
};

const SanctuaryBlock = ({ id, m }: { id: string; m: HomeModel }) => {
  const theme = useTheme();
  const nav = useNavActions();
  const { copy, photo, spec } = useFitnessApp();
  switch (id) {
    case 'greeting-hero':
      return (
        <PhotoHero photo={photo} eyebrow={todayLine()} title={copy.greeting(m.member.name)} meta={spec.brand.tagline} />
      );
    case 'practice-card':
      return m.suggested ? (
        <Section title={copy.today}>
          <Card tone="soft" onPress={() => { m.start(m.suggested!.id); nav.go('session'); }} accessibilityLabel={`${copy.start}: ${m.suggested.title}`}>
            <Row gap="inset">
              <View style={{ flex: 1, gap: theme.ui.space.tight }}>
                <Txt variant="title">{m.suggested.title}</Txt>
                <Row gap="inline">
                  <Icon name="clock" size="sm" color={theme.colors.onSurfaceMuted} />
                  <Txt variant="caption">{m.suggested.minutes} min · {m.suggested.focus}</Txt>
                </Row>
              </View>
              <View accessibilityLabel={copy.start} style={{ width: theme.ui.fab, height: theme.ui.fab, borderRadius: theme.shape.button === theme.system.size.button / 2 ? theme.ui.fab / 2 : theme.shape.button, backgroundColor: theme.colors.brand, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="session" size="lg" color={theme.colors.onBrand} />
              </View>
            </Row>
          </Card>
        </Section>
      ) : null;
    case 'week-dots':
      return (
        <Section title="This week">
          <Row gap="stack">
            {m.week.map((count, i) => (
              <View
                key={i}
                accessibilityLabel={count > 0 ? 'practised' : 'rest day'}
                style={{ width: theme.ui.icon.xs, height: theme.ui.icon.xs, borderRadius: theme.ui.icon.xs / 2, backgroundColor: count > 0 ? theme.colors.brand : theme.colors.outline }}
              />
            ))}
            <Txt muted style={{ marginLeft: theme.ui.space.inline }}>{m.weekCount >= m.goalPerWeek ? `${m.weekCount} this week · goal met` : `${m.weekCount} of ${m.goalPerWeek}`}</Txt>
          </Row>
        </Section>
      );
    case 'classes-list':
      return (
        <Section title="Upcoming classes" action={m.classes.length > 4 && spec.screens.classes ? 'See all' : undefined} onAction={() => nav.go('classes')}>
          {/* A glance, not the timetable: the next few, then a way to the rest. */}
          <Card list>
            {m.classes.slice(0, 4).map((c, i, all) => (
              <ListRow key={c.id} leading={<DateTile iso={c.startsAt} />} title={c.title} subtitle={`${timeOf(c.startsAt)} · ${c.coach}`} onPress={spec.screens.class ? () => nav.go('class', { id: c.id }) : undefined} last={i === all.length - 1} />
            ))}
          </Card>
        </Section>
      );
    case 'intention':
      return (
        <View style={{ paddingVertical: theme.ui.space.inset, alignItems: 'center' }}>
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
