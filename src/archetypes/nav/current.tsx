import { useLayoutEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import { findIntent } from '../../engine/catalog';
import { DESIGN_CATALOG } from '../../engine/design-catalog';
import { CURVES } from '../../engine/motion';
import { screenTransition, type ScreenMove, type ScreenTransition } from '../../engine/transitions';
import { useApp } from '../../runtime/app-context';
import { useNav, type NavMove } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { FirstPaint } from '../ui/motion';
import { Txt } from '../ui/primitives';
import { SCREEN_RENDERERS } from '../registry';

/** Which designed move a navigation is: into or out of a flow, deeper, back, or across sections. */
export const screenMoveOf = (move: NavMove, toFlow: boolean, fromFlow: boolean): ScreenMove => {
  if (toFlow && move !== 'back') return 'flow';
  if (fromFlow && !toFlow) return 'flowClose';
  return move === 'switch' ? 'tab' : move;
};

/**
 * Renders whatever archetype the spec chose for the current intent. The
 * transition is the engine's (engine/transitions.ts), picked by how this screen
 * relates to the last: deeper, back, across sections, into or out of a flow,
 * in the platform's idiom. Still brands and reduce motion get a cut.
 */
export const CurrentScreen = () => {
  const { spec, catalog } = useApp();
  const { route, depth, move } = useNav();
  const theme = useTheme();
  const screen = spec.screens[route.intent];
  const Renderer = screen ? SCREEN_RENDERERS[screen.archetype] : undefined;
  const key = `${route.intent}:${route.params?.id ?? ''}:${depth}`;
  const isFlow = findIntent(catalog ?? DESIGN_CATALOG, route.intent)?.kind === 'flow';
  const progress = useRef(new Animated.Value(1)).current;
  const wasFlow = useRef(isFlow);
  const lastKey = useRef<string | null>(null);
  const current = useRef<ScreenTransition & { move: ScreenMove | 'open' }>({ ...screenTransition('tab', theme.platform, theme.ui.motion), move: 'open' });
  // Pick the move while rendering the new screen, so its first frame already starts where the transition does.
  const opening = lastKey.current === null;
  if (lastKey.current !== key) {
    const next = screenMoveOf(move, isFlow, wasFlow.current);
    current.current = opening ? { ...screenTransition('tab', theme.platform, theme.ui.motion), move: 'open' } : { ...screenTransition(next, theme.platform, theme.ui.motion), move: next };
    wasFlow.current = isFlow;
  }
  // Before paint: the screen the app opens on is simply there; every move after animates.
  useLayoutEffect(() => {
    const first = lastKey.current === null;
    lastKey.current = key;
    const t = current.current;
    if (first || t.duration === 0) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const [a, b, c, d] = CURVES[t.curve];
    const run = Animated.timing(progress, { toValue: 1, duration: t.duration, easing: Easing.bezier(a, b, c, d), useNativeDriver: Platform.OS !== 'web' });
    run.start();
    return () => run.stop();
  }, [key, progress]);
  if (!Renderer) return <Txt>Missing renderer for “{screen?.archetype ?? route.intent}”</Txt>;
  const { from } = current.current;
  const along = (start: number) => (start === 0 ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [start, 0] }));
  const opacity = from.opacity === 1 ? 1 : progress.interpolate({ inputRange: [0, 1], outputRange: [from.opacity, 1] });
  return (
    <Animated.View testID="screen" {...({ dataSet: { transition: current.current.move } } as object)} style={{ flex: 1, opacity, transform: [{ translateX: along(from.x) }, { translateY: along(from.y) }] }}>
      <FirstPaint.Provider value={opening}>
        <Renderer key={key} />
      </FirstPaint.Provider>
    </Animated.View>
  );
};
