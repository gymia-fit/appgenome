import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'home'
  | 'list'
  | 'budget'
  | 'wallet'
  | 'settings'
  | 'plus'
  | 'search'
  | 'back'
  | 'chevron'
  | 'close'
  | 'check'
  | 'alert'
  | 'trash'
  | 'minus';

const PATHS: Record<IconName, string[]> = {
  home: ['M3 11l9-7 9 7', 'M5 10v10h5v-6h4v6h5V10'],
  list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3.5 6h.01', 'M3.5 12h.01', 'M3.5 18h.01'],
  budget: ['M12 3a9 9 0 1 0 9 9h-9z', 'M15 3.5A9 9 0 0 1 20.5 9H15z'],
  wallet: ['M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M3 7l13-3v3', 'M16 13.5h2'],
  settings: ['M4 7h10', 'M18 7h2', 'M4 17h4', 'M12 17h8'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  search: ['M16 16l5 5'],
  back: ['M15 5l-7 7 7 7'],
  chevron: ['M9 5l7 7-7 7'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  alert: ['M12 8v5', 'M12 16.5h.01'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
};

const CIRCLES: Partial<Record<IconName, { cx: number; cy: number; r: number }[]>> = {
  settings: [
    { cx: 16, cy: 7, r: 2.2 },
    { cx: 10, cy: 17, r: 2.2 },
  ],
  search: [{ cx: 10.5, cy: 10.5, r: 6.5 }],
  alert: [{ cx: 12, cy: 12, r: 9 }],
};

export function Icon({
  name,
  size = 24,
  color = colors.text,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {(CIRCLES[name] ?? []).map((c) => (
        <Circle key={`${c.cx}-${c.cy}`} {...c} stroke={color} strokeWidth={strokeWidth} />
      ))}
    </Svg>
  );
}
