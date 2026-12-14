import { useEffect, useMemo, useState } from 'react';
import { Platform, type PressableProps, type ViewStyle } from 'react-native';
import { useTheme } from '../../runtime/theme';

/**
 * What a press looks like beyond the brand's press motion, per platform
 * (engine/platform.ts PLATFORM_CONVENTIONS): a ripple from the finger on
 * Android (motion.press `ripple`), and on the web a pointer cursor, a light
 * shade on hover and a focus ring when the keyboard moved there. Every
 * pressable in the kit spreads `props` on its Pressable and adds `style`.
 */

/** Whether the last thing the person did was a key press (so focus is shown) or a pointer (so it is not). */
let keyboard = false;
let listening = false;
const listen = () => {
  if (listening || Platform.OS !== 'web' || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('keydown', () => (keyboard = true), true);
  window.addEventListener('pointerdown', () => (keyboard = false), true);
};

export type PressFeedback = {
  /** Spread on the Pressable. */
  props: Pick<PressableProps, 'android_ripple' | 'onHoverIn' | 'onHoverOut' | 'onFocus' | 'onBlur'>;
  /** Added to the Pressable's own style. */
  style: ViewStyle | undefined;
  hovered: boolean;
};

export const usePressFeedback = (): PressFeedback => {
  const theme = useTheme();
  const web = theme.platform === 'web';
  const ripple = theme.genes.motion?.press === 'ripple';
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (web) listen();
  }, [web]);
  const props = useMemo<PressFeedback['props']>(
    () => ({
      ...(ripple ? { android_ripple: { color: theme.colors.brandContainer, foreground: true } } : {}),
      ...(web
        ? {
            onHoverIn: () => setHovered(true),
            onHoverOut: () => setHovered(false),
            onFocus: () => setFocused(keyboard),
            onBlur: () => setFocused(false),
          }
        : {}),
    }),
    [ripple, web, theme.colors.brandContainer],
  );
  const style = useMemo<ViewStyle | undefined>(() => {
    if (!web) return undefined;
    // Hover shades by half a press: visible, and never mistaken for pressed.
    const hover = 1 - (1 - theme.ui.motion.pressDim) / 2;
    return {
      cursor: 'pointer',
      ...(hovered ? { opacity: hover } : {}),
      ...(focused ? { outlineWidth: theme.ui.track.line, outlineStyle: 'solid', outlineColor: theme.colors.brand, outlineOffset: theme.ui.space.hairline } : {}),
    };
  }, [web, hovered, focused, theme]);
  return { props, style, hovered };
};
