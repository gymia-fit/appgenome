import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { SCREEN_RENDERERS } from '../registry';

/**
 * Renders whatever archetype the spec chose for the current intent, with a
 * transition by depth: a pushed screen slides in from the side, a tab switch
 * cross-fades, going back fades (M3 transition patterns). Durations come from
 * the brand's motion; still brands, and members who ask the system for less
 * motion, get a cut.
 */
export const CurrentScreen = () => {
  const { spec } = useApp();
  const { route, depth } = useNav();
  const theme = useTheme();
  const screen = spec.screens[route.intent];
  const Renderer = screen ? SCREEN_RENDERERS[screen.archetype] : undefined;
  const key = `${route.intent}:${route.params?.id ?? ''}:${depth}`;
  const progress = useRef(new Animated.Value(1)).current;
  const lastDepth = useRef(depth);
  const kind = useRef<'push' | 'fade'>('fade');
  useEffect(() => {
    kind.current = depth > lastDepth.current ? 'push' : 'fade';
    lastDepth.current = depth;
    const t = theme.ui.transition;
    const ms = kind.current === 'push' ? t.push : t.fade;
    if (ms === 0) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [key, depth, progress, theme.ui.transition]);
  if (!Renderer) return <Txt>Missing renderer for “{screen?.archetype ?? route.intent}”</Txt>;
  const slide = kind.current === 'push' ? progress.interpolate({ inputRange: [0, 1], outputRange: [theme.ui.transition.distance, 0] }) : 0;
  return (
    <Animated.View style={{ flex: 1, opacity: progress, transform: [{ translateX: slide }] }}>
      <Renderer key={key} />
    </Animated.View>
  );
};

