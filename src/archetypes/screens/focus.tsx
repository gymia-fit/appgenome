import { SharedHomeBlock } from './home-shared';
import { Pressable, View } from 'react-native';
import { useHomeModel } from '../../domain/fitness/models';
import { useApp, useBlocks } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Page, Txt, shortDate } from '../ui/primitives';
import { Icon, ScreenTitle, Skeleton, todayLine } from '../ui/kit';

/**
 * home.focus: the simplest possible home. One huge button that starts the
 * right workout, and at most two quiet lines under it. Nothing to read first.
 */
export const HomeFocus = () => {
  const m = useHomeModel();
  const blocks = useBlocks('home');
  const nav = useNav();
  const theme = useTheme();
  const { copy } = useApp();
  if (!m.ready) return <Skeleton blocks={[260, 88]} />;
  const size = 200;
  return (
    <Page>
      <ScreenTitle overline={todayLine()} title={copy.greeting(m.member.name)} />
      <View style={{ alignItems: 'center', gap: theme.gap(6), paddingTop: theme.gap(6) }}>
        {blocks.map((id) => {
          switch (id) {
            case 'big-start':
              return m.suggested ? (
                <View key={id} style={{ alignItems: 'center', gap: theme.gap(3) }}>
                  {/* Halo rings: the one thing to do, framed, no extra words. */}
                  <View style={{ width: size + 56, height: size + 56, borderRadius: (size + 56) / 2, backgroundColor: theme.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: size + 24, height: size + 24, borderRadius: (size + 24) / 2, backgroundColor: `${theme.colors.accent}33`, alignItems: 'center', justifyContent: 'center' }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${copy.start}: ${m.suggested.title}`}
                    onPress={() => { m.start(m.suggested!.id); nav.go('session'); }}
                    style={({ pressed }) => ({
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: theme.colors.accent,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                      gap: theme.gap(2),
                      shadowColor: theme.colors.accent,
                      shadowOpacity: 0.35,
                      shadowRadius: 24,
                      shadowOffset: { width: 0, height: 10 },
                    })}
                  >
                    <Icon name="session" size={40} color={theme.colors.onAccent} strokeWidth={2.25} />
                    <Txt color={theme.colors.onAccent} style={{ textAlign: 'center', fontSize: 20, lineHeight: 26, fontWeight: '800' }}>{copy.start}</Txt>
                  </Pressable>
                  </View>
                  </View>
                  <Txt variant="title" style={{ marginTop: theme.gap(2) }}>{m.suggested.title}</Txt>
                  <Txt muted>{m.suggested.minutes} min · {m.suggested.focus}</Txt>
                </View>
              ) : null;
            case 'streak-line':
              return <Txt key={id} muted>{copy.streak(m.streak)}</Txt>;
            case 'last-line':
              return m.lastSession ? <Txt key={id} muted>Last: {m.lastSession.workoutTitle}, {shortDate(m.lastSession.finishedAt)}</Txt> : null;
            default:
              return <SharedHomeBlock key={id} id={id} m={m} />;
          }
        })}
      </View>
    </Page>
  );
};
