import { View } from 'react-native';
import Svg, { Defs, Mask, Path, Rect } from 'react-native-svg';
import { brandInfo, colors, fonts } from '../theme/theme';
import { T } from './T';

/** The Fern mark, ported from assets/brand/logo.svg. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
      <Defs>
        <Mask id="fern-m0" maskUnits="userSpaceOnUse" x={0} y={0} width={48} height={48}>
          <Rect width={48} height={48} fill="#fff" />
          <Path
            fill="#000"
            fillRule="evenodd"
            d="M34.4,28.53 L33.05,29.57 L31.57,30.42 L30,31.07 L28.36,31.51 L26.67,31.73 L24.97,31.73 L23.29,31.5 L21.65,31.06 L20.08,30.41 L18.6,29.56 L17.25,28.53 L16.05,27.32 L15.02,25.97 L14.17,24.5 L13.52,22.93 L13.08,21.29 L12.86,19.6 L12.86,17.9 L13.08,16.21 L13.52,14.57 L14.17,13 L15.02,11.53 L16.06,10.18 L17.26,8.98 L23.06,15.6 L22.67,15.98 L22.34,16.42 L22.06,16.9 L21.85,17.4 L21.71,17.93 L21.64,18.48 L21.64,19.03 L21.71,19.57 L21.85,20.1 L22.06,20.61 L22.34,21.09 L22.67,21.52 L23.06,21.91 L23.5,22.25 L23.97,22.52 L24.48,22.73 L25.01,22.87 L25.55,22.95 L26.1,22.95 L26.65,22.87 L27.18,22.73 L27.69,22.52 L28.16,22.25 L28.6,21.91 Z"
          />
        </Mask>
        <Mask id="fern-m1" maskUnits="userSpaceOnUse" x={0} y={0} width={48} height={48}>
          <Rect width={48} height={48} fill="#fff" />
          <Path
            fill="#000"
            fillRule="evenodd"
            d="M14.97,30.8 L14.75,29.11 L14.75,27.41 L14.97,25.73 L15.41,24.08 L16.06,22.51 L16.91,21.04 L17.95,19.69 L19.15,18.49 L20.5,17.46 L21.97,16.61 L23.54,15.96 L25.19,15.52 L26.87,15.3 L28.57,15.3 L30.26,15.52 L31.9,15.96 L33.47,16.61 L34.95,17.46 L36.29,18.5 L37.5,19.7 L38.53,21.05 L39.38,22.52 L40.03,24.1 L40.47,25.74 L31.84,27.45 L31.7,26.92 L31.49,26.41 L31.21,25.94 L30.88,25.5 L30.49,25.11 L30.05,24.78 L29.58,24.5 L29.07,24.29 L28.54,24.15 L27.99,24.08 L27.45,24.08 L26.9,24.15 L26.37,24.29 L25.86,24.5 L25.39,24.78 L24.95,25.11 L24.56,25.5 L24.23,25.93 L23.95,26.41 L23.74,26.92 L23.6,27.45 L23.53,27.99 L23.53,28.54 L23.6,29.09 Z"
          />
        </Mask>
        <Mask id="fern-m2" maskUnits="userSpaceOnUse" x={0} y={0} width={48} height={48}>
          <Rect width={48} height={48} fill="#fff" />
          <Path
            fill="#000"
            fillRule="evenodd"
            d="M22.72,12.84 L24.29,13.49 L25.76,14.34 L27.11,15.38 L28.31,16.58 L29.35,17.93 L30.2,19.4 L30.85,20.97 L31.29,22.62 L31.51,24.3 L31.51,26 L31.28,27.69 L30.84,29.33 L30.19,30.9 L29.34,32.37 L28.31,33.72 L27.1,34.92 L25.75,35.96 L24.28,36.81 L22.71,37.46 L21.07,37.9 L19.38,38.12 L17.68,38.12 L15.99,37.9 L14.35,37.46 L17.18,29.12 L17.71,29.27 L18.26,29.34 L18.81,29.34 L19.35,29.27 L19.88,29.12 L20.39,28.91 L20.87,28.64 L21.3,28.31 L21.69,27.92 L22.03,27.48 L22.3,27.01 L22.51,26.5 L22.65,25.97 L22.73,25.42 L22.73,24.87 L22.65,24.33 L22.51,23.8 L22.3,23.29 L22.03,22.82 L21.69,22.38 L21.31,21.99 L20.87,21.66 L20.39,21.38 L19.89,21.17 Z"
          />
        </Mask>
      </Defs>
      <Path
        d="M8.13,25.15 a10.4,10.4 0 1,0 20.8,0 a10.4,10.4 0 1,0 -20.8,0 Z M11.73,25.15 a6.8,6.8 0 1,0 13.6,0 a6.8,6.8 0 1,0 -13.6,0 Z"
        fill={colors.logoPrimary}
        fillRule="evenodd"
        mask="url(#fern-m0)"
      />
      <Path
        d="M15.43,18.75 a10.4,10.4 0 1,0 20.8,0 a10.4,10.4 0 1,0 -20.8,0 Z M19.03,18.75 a6.8,6.8 0 1,0 13.6,0 a6.8,6.8 0 1,0 -13.6,0 Z"
        fill={colors.logoSecond}
        fillRule="evenodd"
        mask="url(#fern-m1)"
      />
      <Path
        d="M17.32,28.27 a10.4,10.4 0 1,0 20.8,0 a10.4,10.4 0 1,0 -20.8,0 Z M20.92,28.27 a6.8,6.8 0 1,0 13.6,0 a6.8,6.8 0 1,0 -13.6,0 Z"
        fill={colors.logoDark}
        fillRule="evenodd"
        mask="url(#fern-m2)"
      />
    </Svg>
  );
}

/** Mark plus "Fern" wordmark set in Fraunces. Labelled as one image. On dark backgrounds the mark sits on a light tile so all three tones stay visible. */
export function Logo({ size = 32, color = colors.onSurface, onDark = false }: { size?: number; color?: string; onDark?: boolean }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={brandInfo.name}
      style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.18 }}
    >
      {onDark ? (
        <View style={{ backgroundColor: colors.white, borderRadius: size * 0.4, padding: size * 0.08 }}>
          <LogoMark size={size * 1.2} />
        </View>
      ) : (
        <LogoMark size={size * 1.25} />
      )}
      <T style={{ fontFamily: fonts.displaySemi, fontSize: size * 0.85, lineHeight: size * 1.1, color, letterSpacing: -0.5 }}>
        {brandInfo.name}
      </T>
    </View>
  );
}
