import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { Insets } from '../platform/variant';
import { colors, fonts } from '../theme/theme';
import { T } from '../ui/T';

export type DeviceVariant = 'ios' | 'android';

/** Logical screen sizes: iPhone 16 Pro and a Pixel-class Android phone. */
export const DEVICES: Record<DeviceVariant, { width: number; height: number; insets: Insets; radius: number; bezel: number }> = {
  ios: { width: 402, height: 874, insets: { top: 62, bottom: 34 }, radius: 55, bezel: 12 },
  android: { width: 412, height: 892, insets: { top: 40, bottom: 20 }, radius: 40, bezel: 10 },
};

/** Status bar drawn on top of the screen so the browser preview reads like the device. */
function StatusBarMock({ variant }: { variant: DeviceVariant }) {
  const ink = colors.onSurface;
  if (variant === 'ios') {
    return (
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 32, paddingTop: 6 }}>
        <T style={{ fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: ink, flex: 1, paddingLeft: 18 }}>9:41</T>
        <View style={{ flex: 1 }} />
        <Svg width={78} height={14} viewBox="0 0 78 14">
          <Rect x={0} y={9} width={3.5} height={4} rx={1} fill={ink} />
          <Rect x={5} y={6.5} width={3.5} height={6.5} rx={1} fill={ink} />
          <Rect x={10} y={4} width={3.5} height={9} rx={1} fill={ink} />
          <Rect x={15} y={1.5} width={3.5} height={11.5} rx={1} fill={ink} />
          <Path d="M31 4.2a10 10 0 0 1 13 0l-1.4 1.5a8 8 0 0 0-10.2 0zM33.5 6.9a6.4 6.4 0 0 1 8 0l-1.5 1.5a4.3 4.3 0 0 0-5 0zM36 9.6a2.6 2.6 0 0 1 3 0l-1.5 1.6z" fill={ink} />
          <Rect x={50} y={1.5} width={24} height={11.5} rx={3.5} stroke={ink} strokeOpacity={0.4} fill="none" />
          <Rect x={52} y={3.5} width={18} height={7.5} rx={2} fill={ink} />
          <Rect x={75.5} y={5} width={1.6} height={4.5} rx={0.8} fill={ink} fillOpacity={0.4} />
        </Svg>
      </View>
    );
  }
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24 }}>
      <T style={{ fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: ink, flex: 1 }}>9:41</T>
      <Svg width={46} height={16} viewBox="0 0 46 16">
        <Path d="M1 6a12 12 0 0 1 16 0l-8 9z" fill={ink} />
        <Path d="M22 14 34 2v12z" fill={ink} />
        <Rect x={38} y={2} width={7} height={12} rx={1.5} fill={ink} />
      </Svg>
    </View>
  );
}

/** Phone bezel with Dynamic Island / punch-hole camera and home indicator; children fill the screen. */
export function DeviceFrame({ variant, children }: { variant: DeviceVariant; children: ReactNode }) {
  const d = DEVICES[variant];
  return (
    <View
      style={{
        width: d.width + d.bezel * 2,
        height: d.height + d.bezel * 2,
        borderRadius: d.radius + d.bezel,
        backgroundColor: '#121915',
        padding: d.bezel,
        shadowColor: '#0b2318',
        shadowOpacity: 0.28,
        shadowRadius: 40,
        shadowOffset: { width: 0, height: 24 },
      }}
    >
      <View style={{ flex: 1, borderRadius: d.radius, overflow: 'hidden', backgroundColor: colors.bg }}>
        {children}
        <StatusBarMock variant={variant} />
        {variant === 'ios' ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 11, alignSelf: 'center', width: 124, height: 36, borderRadius: 18, backgroundColor: '#000' }} />
        ) : (
          <View pointerEvents="none" style={{ position: 'absolute', top: 12, alignSelf: 'center', width: 16, height: 16, borderRadius: 8, backgroundColor: '#000' }} />
        )}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: variant === 'ios' ? 8 : 7,
            alignSelf: 'center',
            width: variant === 'ios' ? 140 : 108,
            height: variant === 'ios' ? 5 : 4,
            borderRadius: 3,
            backgroundColor: colors.onSurface,
          }}
        />
      </View>
    </View>
  );
}

/** Renders `children` at a logical size and scales the result to fit `targetWidth`. */
export function Scaled({ width, height, scale, children }: { width: number; height: number; scale: number; children: ReactNode }) {
  return (
    <View style={{ width: width * scale, height: height * scale }}>
      <View
        style={{
          position: 'absolute',
          width,
          height,
          left: (width * scale - width) / 2,
          top: (height * scale - height) / 2,
          transform: [{ scale }],
        }}
      >
        {children}
      </View>
    </View>
  );
}
