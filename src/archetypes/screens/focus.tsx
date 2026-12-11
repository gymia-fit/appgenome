import { SharedHomeBlock } from './home-shared';
import { Pressable, View } from 'react-native';
import { useHomeModel } from '../../domain/fitness/models';
import { useApp, useBlocks } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Page, Txt, shortDate } from '../ui/primitives';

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
  if (!m.ready) return <Page><Txt muted>Loading…</Txt></Page>;
  const size = 220;
  return (
    <Page>
      <View style={{ alignItems: 'center', gap: theme.gap(6), paddingTop: theme.gap(10) }}>
        {blocks.map((id) => {
          switch (id) {
            case 'big-start':
              return m.suggested ? (
                <View key={id} style={{ alignItems: 'center', gap: theme.gap(4) }}>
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
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    })}
                  >
                    <Txt variant="display" color={theme.colors.onAccent} style={{ textAlign: 'center', fontSize: 28, lineHeight: 34, paddingHorizontal: theme.gap(6) }}>{copy.start}</Txt>
                  </Pressable>
                  <Txt variant="title">{m.suggested.title}</Txt>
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
