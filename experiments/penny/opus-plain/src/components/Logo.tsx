import React from 'react';
import Svg, { Defs, Mask, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

// Drawn from assets/brand/logo.svg: a shield cut by four horizontal stripes.
const SHIELD =
  'M7,7.81 L41,7.81 L41,27.81 L40.7,29.41 L40.3,30.95 L39.79,32.44 L39.19,33.88 L38.48,35.26 L37.67,36.58 ' +
  'L36.76,37.85 L35.75,39.06 L34.64,40.22 L33.42,41.33 L32.11,42.38 L30.69,43.38 L29.17,44.32 L27.55,45.2 ' +
  'L25.82,46.04 L24,46.81 L22.18,46.04 L20.45,45.2 L18.83,44.32 L17.31,43.38 L15.89,42.38 L14.58,41.33 ' +
  'L13.36,40.22 L12.25,39.06 L11.24,37.85 L10.33,36.58 L9.52,35.26 L8.81,33.88 L8.21,32.44 L7.7,30.95 L7.3,29.41 Z';

const STRIPES = [13.71, 20.91, 28.11, 35.31];

export function Logo({ size = 32, color = colors.brand }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
      <Defs>
        <Mask id="penny-logo-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
          <Rect width="48" height="48" fill="#fff" />
          {STRIPES.map((y) => (
            <Rect key={y} x="0" y={y} width="48" height="2.6" fill="#000" />
          ))}
        </Mask>
      </Defs>
      <Path d={SHIELD} fill={color} fillRule="evenodd" mask="url(#penny-logo-mask)" />
    </Svg>
  );
}
