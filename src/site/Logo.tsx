import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Txt } from '../archetypes/ui/primitives';
import { useReduceMotion } from '../runtime/a11y';
import { useApp } from '../runtime/app-context';
import { useTheme } from '../runtime/theme';
import { LogoMark } from '../archetypes/ui/logo-mark';
import { usePop } from './motion';

/**
 * A logo grown from the brand (LogoMark: a recipe fit to the brand's style,
 * held to the logo rules), the wordmark in the display face. Shuffle the site
 * and a new brand gets a new logo; the same brand always gets the same one.
 */

/** The site's mark and name; `markOnly` keeps just the mark, for a one-row bar on a phone. */
export const SiteLogo = ({ name, markOnly }: { name: string; markOnly?: boolean }) => {
  const theme = useTheme();
  const { spec } = useApp();
  const reduce = useReduceMotion();
  const size = theme.ui.brandmark;
  // A new brand: the new mark spins and pops in (UI thread, Reanimated).
  const pop = usePop(spec.fingerprint, !reduce, theme.ui.motion.roles.enter.duration * 3);
  const spin = useAnimatedStyle(() => ({ opacity: Math.min(1, pop.value), transform: [{ rotate: `${-120 * (1 - pop.value)}deg` }, { scale: 0.4 + 0.6 * pop.value }] }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline }} accessible accessibilityRole="image" accessibilityLabel={`${name} logo`}>
      <Animated.View style={[{ width: size, height: size }, spin]}>
        <LogoMark size={size} />
      </Animated.View>
      {markOnly ? null : (
        <Txt variant="headline" style={{ fontFamily: theme.type.title.fontFamily, fontWeight: theme.type.title.fontWeight, textTransform: theme.type.title.textTransform }}>
          {name}
        </Txt>
      )}
    </View>
  );
};
