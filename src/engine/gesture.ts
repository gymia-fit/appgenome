import type { DesignPlatform } from './platform';
import type { MotionSystem } from './motion';

/**
 * How touch is read, per platform (docs/architecture/engine-layers.md L4b):
 * when a finger move becomes a drag, how far or fast a swipe must go to count,
 * how long a press must hold to become a long press, and how a dismissed item
 * leaves. Platform values: Android's ViewConfiguration (8 dp touch slop,
 * 400 ms long press), iOS UIKit (10 pt before a pan begins, 500 ms long press).
 * The web reads a mouse and keeps the browser's numbers.
 */
export type Gestures = {
  /** Movement (px) before a touch counts as a drag and not a tap. */
  slop: number;
  /** Distance (px) a released swipe must reach to commit. */
  commit: number;
  /** Release speed (px/ms) that commits a swipe however short it was. */
  fling: number;
  /** Hold (ms) before a press is a long press. */
  longPress: number;
  /** How a dismissed item leaves after the finger lets go: quick, it already moved. */
  leave: { duration: number; distance: number };
};

const PLATFORM: Readonly<Record<DesignPlatform, Pick<Gestures, 'slop' | 'longPress'>>> = {
  ios: { slop: 10, longPress: 500 },
  android: { slop: 8, longPress: 400 },
  web: { slop: 6, longPress: 500 },
};

/** A swipe commits past this share of the thumb's reach (about 72 px), or on a flick. */
const COMMIT_PX = 72;
const FLING_PX_PER_MS = 0.6;
/** How far a dismissed item travels out (a phone's width and then some). */
const LEAVE_PX = 420;

export const gestures = (platform: DesignPlatform | undefined, m: MotionSystem): Gestures => ({
  ...PLATFORM[platform ?? 'web'],
  commit: COMMIT_PX,
  fling: FLING_PX_PER_MS,
  leave: { duration: m.roles.overlayOut.duration, distance: LEAVE_PX },
});

export const GESTURE_RULES: readonly { id: string; title: string; source: string; check: (g: Gestures) => string | null }[] = [
  {
    id: 'slop-under-commit',
    title: 'A swipe commits well past the point it starts to drag',
    source: 'https://developer.android.com/reference/android/view/ViewConfiguration#getScaledTouchSlop()',
    check: (g) => (g.commit < g.slop * 4 ? `commit ${g.commit} px, slop ${g.slop} px` : null),
  },
  {
    id: 'long-press-time',
    title: 'A long press holds between 300 and 800 ms',
    source: 'https://developer.apple.com/documentation/uikit/uilongpressgesturerecognizer/minimumpressduration',
    check: (g) => (g.longPress < 300 || g.longPress > 800 ? `${g.longPress} ms` : null),
  },
];
