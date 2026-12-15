import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Modal, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../runtime/theme';
import { DesignScope } from '../../runtime/design-registry';
import { useStrings } from '../../runtime/strings';
import { framesOf, framesStyle, useMotion } from './motion';
import { Portal, PORTALS, useOverlayFocus } from './portal';

/**
 * Where sheets, dialogs and menus appear. AppgenomeProvider's `frame` puts an
 * overlay host at the root of the app's frame; on the web, overlays portal into
 * it, so on a wide window they cover the phone column, not the whole browser.
 * Without a host (no frame, or native) they use React Native's Modal.
 */

/** The frame's overlay host (a DOM node on the web), or null: use Modal. */
export const OverlayHostContext = createContext<unknown>(null);

/** True inside a Sheet: a Select there lists its options in place instead of opening a sheet over the sheet. */
export const SheetContext = createContext(false);
export const useInSheet = (): boolean => useContext(SheetContext);

export type Frame = 'phone' | 'full';

/**
 * The app's frame. `phone`: on a window wider than `ui.layout.phone` the app
 * sits in a phone-width column, full height, on a quieter tone of the brand's
 * background, with a hairline edge and a soft lift; narrower, it fills the
 * window. Either way overlays stay inside it.
 */
/** `scope`: marks the frame as a scrollbar scope, so a phone inside a page keeps its own scrollbars. */
export const AppFrame = ({ children, scope }: { children: ReactNode; scope?: Record<string, unknown> }) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [host, setHost] = useState<unknown>(null);
  const phone = theme.ui.layout.phone;
  const wide = width > phone;
  return (
    <View {...scope} style={{ flex: 1, alignItems: 'center', backgroundColor: wide ? theme.colors.surfaceSunken : theme.colors.bg }}>
      <View
        style={[
          { flex: 1, width: '100%', maxWidth: phone, backgroundColor: theme.colors.bg, overflow: 'hidden' },
          wide ? { borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outline, ...theme.lift(2) } : null,
        ]}
      >
        <OverlayHostContext.Provider value={host}>{children}</OverlayHostContext.Provider>
        <View ref={PORTALS ? (n) => setHost(n) : undefined} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: theme.ui.z.sheet }]} />
      </View>
    </View>
  );
};

type OverlayProps = {
  visible: boolean;
  onClose: () => void;
  /** A sheet rises from the bottom edge; a dialog appears in the middle. */
  kind: 'sheet' | 'dialog';
  /** The overlay's accessible name (its title). */
  label: string;
  /** `alert` for a decision that blocks the task (Dialog). */
  alert?: boolean;
  /** The panel's own look. */
  style: StyleProp<ViewStyle>;
  children: ReactNode;
};

const Scrim = ({ onPress }: { onPress: () => void }) => {
  const theme = useTheme();
  const strings = useStrings();
  return <Pressable accessibilityLabel={strings.close} onPress={onPress} style={[StyleSheet.absoluteFill, { backgroundColor: theme.ui.overlay }]} />;
};

/** A modal layer: scrim (tap to close) and a panel, in the frame's host when there is one. */
export const Overlay = (p: OverlayProps) => {
  const host = useContext(OverlayHostContext);
  // An overlay is its own screen for the design check (one main button per sheet).
  const [scope] = useState(() => ({}));
  return <DesignScope.Provider value={scope}>{PORTALS && host ? <HostedOverlay {...p} host={host} /> : <ModalOverlay {...p} />}</DesignScope.Provider>;
};

const panelA11y = (p: OverlayProps) => ({
  accessibilityViewIsModal: true,
  'aria-modal': true,
  role: p.alert ? ('alertdialog' as const) : ('dialog' as const),
  accessibilityRole: p.alert ? ('alert' as const) : undefined,
  accessibilityLabel: p.label,
});

const ModalOverlay = (p: OverlayProps) => {
  const theme = useTheme();
  return (
    <Modal visible={p.visible} transparent animationType={theme.motion === 'still' ? 'none' : p.kind === 'sheet' ? 'slide' : 'fade'} onRequestClose={p.onClose}>
      <View style={{ flex: 1, justifyContent: p.kind === 'sheet' ? 'flex-end' : 'center' }}>
        <Scrim onPress={p.onClose} />
        <View {...panelA11y(p)} style={p.style}>
          {p.children}
        </View>
      </View>
    </Modal>
  );
};

const HostedOverlay = (p: OverlayProps & { host: unknown }) => {
  const theme = useTheme();
  const shown = useMotion('overlayIn', p.visible, 'overlayOut');
  // Stays mounted while it leaves, then goes.
  const [mounted, setMounted] = useState(p.visible);
  const leaving = theme.ui.motion.roles.overlayOut.duration;
  useEffect(() => {
    if (p.visible) {
      setMounted(true);
      return undefined;
    }
    const id = setTimeout(() => setMounted(false), leaving);
    return () => clearTimeout(id);
  }, [p.visible, leaving]);
  const panel = useRef<View>(null);
  useOverlayFocus(p.visible && mounted, p.onClose, panel);
  if (!mounted && !p.visible) return null;
  const distance = theme.ui.motion.roles.overlayIn.distance;
  const frames = p.kind === 'sheet' ? { translateY: [distance, 0] as const } : framesOf(theme, 'overlay', distance);
  return (
    <Portal host={p.host}>
      <View pointerEvents={p.visible ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { justifyContent: p.kind === 'sheet' ? 'flex-end' : 'center' }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]}>
          <Scrim onPress={p.onClose} />
        </Animated.View>
        <Animated.View ref={panel} tabIndex={-1} {...panelA11y(p)} style={[p.style, framesStyle(shown, frames), { outlineStyle: 'none' } as object]}>
          {p.children}
        </Animated.View>
      </View>
    </Portal>
  );
};
