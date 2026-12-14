import { SharedHomeBlock } from './home-shared';
import { useFitnessApp } from '../../domain/fitness/copy';
import { Pressable, View } from 'react-native';
import { useHomeModel } from '../../domain/fitness/models';
import { useBlocks } from '../../runtime/app-context';
import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Page, Txt, shortDate } from '../ui/primitives';
import { Icon, ScreenTitle, Skeleton, todayLine } from '../ui/kit';
import { pressedStyle } from '../ui/motion';

/**
 * home.focus: the simplest possible home. One huge button that starts the
 * right workout, and at most two quiet lines under it. Nothing to read first.
 */
export const HomeFocus = () => {
  const m = useHomeModel();
  const blocks = useBlocks('home');
  const nav = useNavActions();
  const theme = useTheme();
  const { copy } = useFitnessApp();
  if (!m.ready) return <Skeleton blocks={['hero', 'row']} />;
  const orb = theme.ui.orb;
  return (
    <Page>
      <ScreenTitle overline={todayLine()} title={copy.greeting(m.member.name)} />
      <View style={{ alignItems: 'center', gap: theme.ui.space.section, paddingTop: theme.ui.space.section }}>
        {blocks.map((id) => {
          switch (id) {
            case 'big-start':
              return m.suggested ? (
                <View key={id} style={{ alignItems: 'center', gap: theme.ui.space.stack }}>
                  {/* Halo rings: the one thing to do, framed, no extra words. */}
                  <View style={{ width: orb.halo, height: orb.halo, borderRadius: orb.halo / 2, backgroundColor: theme.colors.brandContainer, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: orb.ring, height: orb.ring, borderRadius: orb.ring / 2, backgroundColor: theme.ui.accentRing, alignItems: 'center', justifyContent: 'center' }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${copy.start}: ${m.suggested.title}`}
                    onPress={() => { m.start(m.suggested!.id); nav.go('session'); }}
                    style={({ pressed }) => ({
                      width: orb.core,
                      height: orb.core,
                      borderRadius: orb.core / 2,
                      backgroundColor: theme.colors.brand,
                      alignItems: 'center',
                      justifyContent: 'center',
                      ...(pressed ? pressedStyle(theme) : null),
                      gap: theme.ui.space.inline,
                      ...theme.lift('glow'),
                    })}
                  >
                    <Icon name="session" size="xl" color={theme.colors.onBrand} />
                    <Txt variant="headline" color={theme.colors.onBrand} style={{ textAlign: 'center', fontWeight: theme.ui.weight.heavy }}>{copy.start}</Txt>
                  </Pressable>
                  </View>
                  </View>
                  <Txt variant="title" style={{ marginTop: theme.ui.space.inline }}>{m.suggested.title}</Txt>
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
