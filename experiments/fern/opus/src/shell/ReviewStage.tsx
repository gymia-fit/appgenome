import { Pressable, View, useWindowDimensions } from 'react-native';
import { colors, fonts } from '../theme/theme';
import { focusRing, interaction } from '../ui/controls';
import { Logo } from '../ui/Logo';
import { T } from '../ui/T';
import { DEVICES, DeviceFrame, Scaled, type DeviceVariant } from './DeviceFrame';
import { AppShell } from './Shell';

const LINKS = [
  { label: 'iOS', search: '?os=ios' },
  { label: 'Android', search: '?os=android' },
  { label: 'Web', search: '?os=web' },
  { label: 'Landing page', search: '?page=landing' },
  { label: 'Promo images', search: '?promo' },
];

/** Browser review of the iOS or Android version: the app inside a phone frame, scaled to fit. */
export function ReviewStage({ variant }: { variant: DeviceVariant }) {
  const { width, height } = useWindowDimensions();
  const d = DEVICES[variant];
  const frameW = d.width + d.bezel * 2;
  const frameH = d.height + d.bezel * 2;
  const scale = Math.min(1, (height - 96) / frameH, (width - 32) / frameW);
  const current = `?os=${variant}`;
  return (
    <View style={{ flex: 1, backgroundColor: '#e4eee8', alignItems: 'center' }}>
      <View role="navigation" accessibilityLabel="Preview versions" style={{ height: 64, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, flexWrap: 'wrap' }}>
        <Logo size={22} />
        <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
          {LINKS.map((l) => {
            const selected = l.search === current;
            return (
              <Pressable
                key={l.label}
                accessibilityRole="link"
                accessibilityLabel={`Show ${l.label}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  window.location.search = l.search;
                }}
                style={(s) => {
                  const st = interaction(s);
                  return [{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 8, backgroundColor: selected ? colors.brand : st.hovered ? colors.surface : 'transparent' }, focusRing(st.focused, 8)];
                }}
              >
                <T type="label" color={selected ? colors.onBrand : colors.onSurface} style={{ fontFamily: fonts.semibold }}>
                  {l.label}
                </T>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 16 }}>
        <Scaled width={frameW} height={frameH} scale={scale}>
          <DeviceFrame variant={variant}>
            <AppShell variant={variant} width={d.width} height={d.height} insets={d.insets} />
          </DeviceFrame>
        </Scaled>
      </View>
    </View>
  );
}
