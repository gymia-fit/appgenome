import type { ReactNode } from 'react';
import { View } from 'react-native';

/**
 * The app's reading direction from the brand's locale: right to left lays every
 * row out mirrored (Yoga and CSS both follow `direction`). Left to right adds
 * nothing to the tree.
 */
export const DirectionRoot = ({ direction, children }: { direction: 'ltr' | 'rtl'; children: ReactNode }) =>
  direction === 'rtl' ? <View style={{ flex: 1, direction: 'rtl' }}>{children}</View> : <>{children}</>;
