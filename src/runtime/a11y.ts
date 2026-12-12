import { useEffect, useState } from 'react';
import { AccessibilityInfo, type AccessibilityChangeEventName } from 'react-native';

const useSystemFlag = (read: () => Promise<boolean>, event: AccessibilityChangeEventName): boolean => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    void read().then((v) => alive && setOn(v));
    const sub = AccessibilityInfo.addEventListener(event, setOn);
    return () => {
      alive = false;
      sub.remove();
    };
  }, [read, event]);
  return on;
};

const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readScreenReader = () => AccessibilityInfo.isScreenReaderEnabled();

/** The system's reduce-motion setting, live. */
export const useReduceMotion = (): boolean => useSystemFlag(readReduceMotion, 'reduceMotionChanged');

/** Whether VoiceOver or TalkBack is on, live. */
export const useScreenReader = (): boolean => useSystemFlag(readScreenReader, 'screenReaderChanged');

/** Say something now (iOS needs this; Android also has live regions). */
export const announce = (message: string): void => AccessibilityInfo.announceForAccessibility(message);
