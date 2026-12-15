import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Modal, PanResponder, Platform, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { useStrings } from '../../runtime/strings';
import { useTheme } from '../../runtime/theme';
import { useReduceMotion } from '../../runtime/a11y';
import { IconButton } from './kit';

/** One button press or wheel notch zooms by this factor; a double tap zooms this far from fit. */
const STEP = 1.5;
const DOUBLE_TAP_ZOOM = 2.5;
/** Two taps closer than this many expand durations are a double tap. */
const DOUBLE_TAP_WINDOWS = 1.5;
/** A scale this close to fit counts as fit. */
const AT_FIT = 0.01;

/**
 * ZoomView: content larger than the screen (a graph, a map, a plan, a wide
 * table drawn as a picture), shown whole and zoomed the way phones do it.
 *
 * - It opens fitted to its width, so nothing is cut off and the page around it
 *   still scrolls with one finger.
 * - Two fingers pinch to zoom around the point between them (trackpad pinch
 *   and Ctrl + wheel on the web); a double tap zooms in there, or back to fit.
 * - Once zoomed in, one finger pans; the content never leaves the frame.
 * - Zoom in and zoom out buttons do the same with one pointer, for people
 *   who cannot pinch (WCAG 2.5.1, pointer gestures).
 * - The middle button opens it full screen, fitted whole to the screen, with
 *   the same gestures and buttons; it (or Close, or Escape / Back) closes it.
 *
 * Taps reach the content (buttons inside keep working). Transform only (the
 * native driver eases the button steps); with reduced motion they jump.
 */
export const ZoomView = ({
  width,
  height,
  label,
  maxScale = 3,
  maxHeight,
  screen,
  children,
}: {
  /** The content's own size. */
  width: number;
  height: number;
  /** What the content is, read out with the zoom buttons. */
  label: string;
  /** The largest zoom, relative to the content's own size. */
  maxScale?: number;
  /** The frame's tallest; defaults to the content's height at fit. */
  maxHeight?: number;
  /** Internal: drawn full screen, the frame this tall and the content fitted whole. */
  screen?: { height: number; onClose: () => void };
  children: ReactNode;
}) => {
  const theme = useTheme();
  const strings = useStrings();
  const still = useReduceMotion();
  const [frame, setFrame] = useState(0);
  const [full, setFull] = useState(false);
  // In the page: fitted to the width. Full screen: fitted whole into the screen.
  const fit = frame > 0 ? Math.min(1, frame / width, screen ? screen.height / height : 1) : 1;
  const frameH = screen ? screen.height : Math.min(height * fit, maxHeight ?? Infinity);

  // The live transform, and the numbers it was last set to (gestures read them back).
  const anim = useRef({ scale: new Animated.Value(1), x: new Animated.Value(0), y: new Animated.Value(0) }).current;
  const now = useRef({ scale: 1, x: 0, y: 0 });
  const { scale, x, y } = useMemo(
    () => ({
      scale: { get value() { return now.current.scale; } },
      x: { get value() { return now.current.x; } },
      y: { get value() { return now.current.y; } },
    }),
    [],
  );
  const fitRef = useRef(fit);
  fitRef.current = fit;
  const size = useRef({ frame, frameH });
  size.current = { frame, frameH };
  const duration = still ? 0 : theme.ui.motion.roles.expand.duration;

  /** Keep the content covering the frame: no empty band past its edges. */
  const clamp = useCallback(
    (s: number, tx: number, ty: number) => {
      const { frame: fw, frameH: fh } = size.current;
      const k = Math.min(Math.max(s, fitRef.current), maxScale);
      // Larger than the frame: it may move but never leave an empty band. Smaller: centred.
      const along = (room: number, size: number, t: number) => (room >= size ? (room - size) / 2 : Math.min(0, Math.max(room - size, t)));
      return { k, tx: along(fw, width * k, tx), ty: along(fh, height * k, ty) };
    },
    [width, height, maxScale],
  );

  const set = useCallback(
    (s: number, tx: number, ty: number, animate: boolean) => {
      const c = clamp(s, tx, ty);
      now.current = { scale: c.k, x: c.tx, y: c.ty };
      const to: [Animated.Value, number][] = [[anim.scale, c.k], [anim.x, c.tx], [anim.y, c.ty]];
      if (animate && duration > 0) Animated.parallel(to.map(([v, value]) => Animated.timing(v, { toValue: value, duration, useNativeDriver: Platform.OS !== 'web' }))).start();
      else for (const [v, value] of to) v.setValue(value);
    },
    [anim, clamp, duration],
  );

  // The content changed size (a parent measured itself after the first draw): fit and centre it again,
  // unless the reader has zoomed in, whose zoom is kept (clamped to the new size).
  const drawn = useRef({ width, height, fit });
  useEffect(() => {
    const before = drawn.current;
    if (before.width === width && before.height === height) {
      // Same content, new frame (onLayout refitted it): remember the fit it is drawn at now.
      drawn.current = { ...before, fit };
      return;
    }
    const wasFit = now.current.scale <= before.fit + AT_FIT;
    drawn.current = { width, height, fit };
    if (frame <= 0) return;
    if (wasFit) set(fit, 0, 0, false);
    else set(now.current.scale, now.current.x, now.current.y, false);
  }, [width, height, frame, fit, set]);

  /** Zoom to `next` keeping the point (px, py) of the frame still. */
  const zoomAt = useCallback(
    (next: number, px: number, py: number, animate = true) => {
      const k = scale.value;
      const r = Math.min(Math.max(next, fitRef.current), maxScale) / k;
      set(k * r, px - (px - x.value) * r, py - (py - y.value) * r, animate);
    },
    [maxScale, scale, set, x, y],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (Math.abs(w - frame) < 1) return;
    setFrame(w);
    const f = Math.min(1, w / width, screen ? screen.height / height : 1);
    const x0 = Math.max(0, (w - width * f) / 2);
    const y0 = screen ? Math.max(0, (screen.height - height * f) / 2) : 0;
    now.current = { scale: f, x: x0, y: y0 };
    anim.scale.setValue(f);
    anim.x.setValue(x0);
    anim.y.setValue(y0);
  };

  // Gestures: pinch with two fingers; pan with one only when zoomed past fit; double tap.
  const gesture = useRef({ dist: 0, k: 1, cx: 0, cy: 0, tx: 0, ty: 0, lastTap: 0 });
  const touches = (e: GestureResponderEvent) => e.nativeEvent.touches;
  const zoomed = () => scale.value > fitRef.current + AT_FIT;
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (e, g) => touches(e).length >= 2 || (zoomed() && Math.hypot(g.dx, g.dy) > theme.ui.space.tight),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const t = touches(e);
          const s = gesture.current;
          s.k = scale.value;
          s.tx = x.value;
          s.ty = y.value;
          if (t.length >= 2) {
            s.dist = Math.hypot(t[0]!.locationX - t[1]!.locationX, t[0]!.locationY - t[1]!.locationY);
            s.cx = (t[0]!.locationX + t[1]!.locationX) / 2;
            s.cy = (t[0]!.locationY + t[1]!.locationY) / 2;
          } else s.dist = 0;
        },
        onPanResponderMove: (e, g) => {
          const t = touches(e);
          const s = gesture.current;
          if (t.length >= 2) {
            const d = Math.hypot(t[0]!.locationX - t[1]!.locationX, t[0]!.locationY - t[1]!.locationY);
            if (s.dist === 0) {
              s.dist = d;
              s.k = scale.value;
              s.tx = x.value;
              s.ty = y.value;
              s.cx = (t[0]!.locationX + t[1]!.locationX) / 2;
              s.cy = (t[0]!.locationY + t[1]!.locationY) / 2;
              return;
            }
            const r = Math.min(Math.max((s.k * d) / s.dist, fitRef.current), maxScale) / s.k;
            set(s.k * r, s.cx - (s.cx - s.tx) * r + g.dx, s.cy - (s.cy - s.ty) * r + g.dy, false);
          } else set(scale.value, s.tx + g.dx, s.ty + g.dy, false);
        },
      }),
    [maxScale, scale, set, theme.ui.space.tight, x, y],
  );

  const onDoubleTap = (e: GestureResponderEvent) => {
    const now = e.nativeEvent.timestamp;
    const s = gesture.current;
    if (now - s.lastTap < theme.ui.motion.roles.expand.duration * DOUBLE_TAP_WINDOWS) {
      const { locationX, locationY } = e.nativeEvent;
      if (zoomed()) set(fitRef.current, 0, 0, true);
      else zoomAt(Math.min(maxScale, fitRef.current * DOUBLE_TAP_ZOOM), locationX, locationY);
      s.lastTap = 0;
    } else s.lastTap = now;
  };

  // The web: trackpad pinch and Ctrl + wheel zoom; the browser's own page zoom stays outside.
  const web =
    Platform.OS === 'web'
      ? ({
          onWheel: (e: WheelEvent & { nativeEvent?: WheelEvent; currentTarget: HTMLElement }) => {
            if (!e.ctrlKey) return;
            e.preventDefault();
            const box = e.currentTarget.getBoundingClientRect();
            zoomAt(scale.value * Math.exp(-e.deltaY / (theme.ui.hit * 4)), e.clientX - box.left, e.clientY - box.top, false);
          },
        } as object)
      : null;

  const content = { transform: [{ translateX: anim.x }, { translateY: anim.y }, { scale: anim.scale }] };
  // At fit the page keeps one-finger scrolling; zoomed in, the frame takes the finger.
  const [touchAction, setTouchAction] = useState<'pan-y' | 'none'>('pan-y');
  const step = (dir: 1 | -1) => {
    zoomAt(scale.value * (dir > 0 ? STEP : 1 / STEP), size.current.frame / 2, size.current.frameH / 2);
    setTouchAction(dir > 0 || scale.value / STEP > fitRef.current + AT_FIT ? 'none' : 'pan-y');
  };

  return (
    <View style={{ gap: theme.ui.space.inline }}>
      <View
        onLayout={onLayout}
        // Marks the frame for the design check: it clips on purpose (rules clipped, pan-zoom).
        {...({ dataSet: { agZoom: 'frame' } } as object)}
        {...responder.panHandlers}
        onTouchEnd={(e) => {
          onDoubleTap(e);
          setTouchAction(zoomed() ? 'none' : 'pan-y');
        }}
        {...web}
        style={[
          { height: frameH, overflow: 'hidden', borderRadius: theme.shape.surface, borderWidth: theme.system.border.width, borderColor: theme.colors.outline, backgroundColor: theme.colors.surface },
          Platform.OS === 'web' ? ({ touchAction } as object) : null,
        ]}
      >
        <Animated.View style={[{ width, height, transformOrigin: '0 0' } as object, content]}>{children}</Animated.View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: screen ? 'center' : 'flex-end', gap: theme.ui.space.tight }} role="toolbar" aria-label={label}>
        <IconButton icon="minus" label={strings.zoomOut(label)} onPress={() => step(-1)} />
        {screen ? (
          <IconButton icon="shrink" label={strings.exitFullScreen(label)} onPress={screen.onClose} />
        ) : (
          <IconButton icon="fit" label={strings.fullScreen(label)} onPress={() => setFull(true)} />
        )}
        <IconButton icon="plus" label={strings.zoomIn(label)} onPress={() => step(1)} />
      </View>
      {screen ? null : (
        <FullScreen visible={full} label={label} onClose={() => setFull(false)}>
          {(h) => (
            <ZoomView width={width} height={height} label={label} maxScale={maxScale} screen={{ height: h, onClose: () => setFull(false) }}>
              {children}
            </ZoomView>
          )}
        </FullScreen>
      )}
    </View>
  );
};

/**
 * The full-screen view: the page's background edge to edge, the drawing's name
 * and Close at the top, and the drawing below in every pixel left. Escape on
 * the web and Back on Android close it.
 */
const FullScreen = ({ visible, label, onClose, children }: { visible: boolean; label: string; onClose: () => void; children: (height: number) => ReactNode }) => {
  const theme = useTheme();
  const strings = useStrings();
  const [room, setRoom] = useState(0);
  const sp = theme.ui.space;
  // The zoom buttons' row under the frame: a hit-size control and the gap above it.
  const controls = theme.ui.hit + sp.inline;
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} presentationStyle="fullScreen" statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: theme.colors.bg, paddingHorizontal: sp.gutter, paddingVertical: sp.stack, gap: sp.inline }} aria-modal role="dialog" aria-label={label}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
          <IconButton icon="close" label={strings.close} onPress={onClose} />
        </View>
        <View style={{ flex: 1 }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
          {room > controls ? children(room - controls) : null}
        </View>
      </View>
    </Modal>
  );
};
