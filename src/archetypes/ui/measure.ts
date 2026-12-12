import { useCallback, useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useTheme } from '../../runtime/theme';

/** How long to wait for a first layout before assuming there will be none (a few frames). */
const MEASURE_GRACE_MS = 100;

/**
 * The width a component was laid out at, for the few that size their parts
 * from it (Shelf, Calendar, Grid, StatTile). 0 until the first layout. When a
 * layout reports 0 (a DOM without layout, as in tests, or a view not on screen
 * yet) it falls back to the phone column's content width, so the component
 * still renders something sensible instead of nothing. The same fallback is
 * used when no layout arrives at all within a short grace period (a DOM whose
 * ResizeObserver never reports, like happy-dom).
 */
export const useMeasuredWidth = (): [number, (e: LayoutChangeEvent) => void] => {
  const theme = useTheme();
  const fallback = theme.ui.layout.phone - 2 * theme.ui.space.gutter;
  const [width, setWidth] = useState(0);
  const measured = useRef(false);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    measured.current = true;
    const w = e.nativeEvent.layout.width;
    setWidth(w > 0 ? w : fallback);
  }, [fallback]);
  useEffect(() => {
    const id = setTimeout(() => {
      if (!measured.current) setWidth(fallback);
    }, MEASURE_GRACE_MS);
    return () => clearTimeout(id);
  }, [fallback]);
  return [width, onLayout];
};
