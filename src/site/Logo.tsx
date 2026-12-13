import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { NATIVE_DRIVER } from '../archetypes/ui/motion';
import { Txt } from '../archetypes/ui/primitives';
import { useReduceMotion } from '../runtime/a11y';
import { useApp } from '../runtime/app-context';
import { useTheme } from '../runtime/theme';
import { LogoMark } from '../archetypes/ui/logo-mark';

/**
 * A logo grown from the brand (LogoMark: a recipe fit to the brand's style,
 * held to the logo rules), the wordmark in the display face. Shuffle the site
 * and a new brand gets a new logo; the same brand always gets the same one.
 */

export const SiteLogo = ({ name }: { name: string }) => {
  const theme = useTheme();
  const { spec } = useApp();
  const reduce = useReduceMotion();
  const size = theme.ui.brandmark;
  const pop = useRef(new Animated.Value(1)).current;
  const shown = useRef(spec.fingerprint);
  // A new brand: the old mark spins out of the way and the new one pops in.
  useEffect(() => {
    if (shown.current === spec.fingerprint) return;
    shown.current = spec.fingerprint;
    if (reduce) return;
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: theme.ui.motion.roles.enter.duration * 3, easing: Easing.out(Easing.back(1.6)), useNativeDriver: NATIVE_DRIVER }).start();
  }, [spec.fingerprint, reduce, pop, theme]);
  const rotate = pop.interpolate({ inputRange: [0, 1], outputRange: ['-120deg', '0deg'] });
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline }} accessible accessibilityRole="image" accessibilityLabel={`${name} logo`}>
      <Animated.View style={{ width: size, height: size, opacity: pop, transform: [{ rotate }, { scale }] }}>
        <LogoMark size={size} />
      </Animated.View>
      <Txt variant="headline" style={{ fontFamily: theme.type.title.fontFamily, fontWeight: theme.type.title.fontWeight, textTransform: theme.type.title.textTransform }}>
        {name}
      </Txt>
    </View>
  );
};
