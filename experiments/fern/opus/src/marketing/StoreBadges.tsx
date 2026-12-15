import { Linking, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../theme/theme';
import { focusRing, interaction } from '../ui/controls';
import { T } from '../ui/T';

export const STORE_URLS = {
  appStore: 'https://apps.apple.com/app/fern-plant-care',
  googlePlay: 'https://play.google.com/store/apps/details?id=app.fern.plants',
};

function AppleGlyph({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M12 7.2c-1.4-.9-3.8-1-5.3.4C5 9.1 4.5 12 5.3 15.2 6.1 18.3 8 21.2 9.6 21.2c1 0 1.5-.6 2.4-.6s1.3.6 2.4.6c1.6 0 3.5-2.8 4.3-5.4-1.6-.8-2.6-2.3-2.6-4.1 0-1.6.9-3 2.1-3.7-1-1.3-2.5-1.9-3.8-1.8-1.2.1-2 .8-2.4.9z" />
      <Path fill={color} d="M12.3 6.3c-.1-1.9 1.4-3.6 3.3-3.9.2 2-1.4 3.8-3.3 3.9z" />
    </Svg>
  );
}

function PlayGlyph({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill="#00d7fe" d="M3.6 2.2v19.6l10.2-9.8z" />
      <Path fill="#00f076" d="M3.6 2.2 13.8 12l3.4-3.3L5.1 1.9c-.6-.3-1.1-.2-1.5.3z" />
      <Path fill="#ff3a44" d="M3.6 21.8 13.8 12l3.4 3.3-12.1 6.8c-.6.3-1.1.2-1.5-.3z" />
      <Path fill="#ffd400" d="m17.2 8.7-3.4 3.3 3.4 3.3 3.6-2c1-.6 1-2 0-2.6z" />
    </Svg>
  );
}

type BadgeProps = { store: 'appStore' | 'googlePlay'; size?: 'md' | 'lg'; tone?: 'dark' | 'light' };

/** "Download on the App Store" / "Get it on Google Play" buttons. */
export function StoreBadge({ store, size = 'md', tone = 'dark' }: BadgeProps) {
  const h = size === 'lg' ? 56 : 48;
  const isApple = store === 'appStore';
  const fg = tone === 'dark' ? colors.white : colors.ink;
  const bg = tone === 'dark' ? colors.ink : colors.white;
  const label = isApple ? 'Download Fern on the App Store' : 'Get Fern on Google Play';
  return (
    <Pressable
      onPress={() => Linking.openURL(STORE_URLS[store])}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={(s) => {
        const st = interaction(s);
        return [
          {
            height: h,
            minWidth: size === 'lg' ? 180 : 160,
            borderRadius: 12,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: bg,
            borderWidth: 1,
            borderColor: tone === 'dark' ? '#3b423e' : colors.outline,
            opacity: st.pressed ? 0.85 : 1,
            transform: st.hovered ? [{ translateY: -1 }] : undefined,
          },
          focusRing(st.focused, 12),
        ];
      }}
    >
      {isApple ? <AppleGlyph size={h * 0.5} color={fg} /> : <PlayGlyph size={h * 0.46} />}
      <View>
        <T style={{ fontFamily: fonts.medium, fontSize: h * 0.2, lineHeight: h * 0.25, color: fg, letterSpacing: 0.2 }}>
          {isApple ? 'Download on the' : 'GET IT ON'}
        </T>
        <T style={{ fontFamily: fonts.semibold, fontSize: h * 0.36, lineHeight: h * 0.42, color: fg, letterSpacing: -0.3 }}>
          {isApple ? 'App Store' : 'Google Play'}
        </T>
      </View>
    </Pressable>
  );
}

export function StoreBadges({ size, tone, center }: { size?: 'md' | 'lg'; tone?: 'dark' | 'light'; center?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: center ? 'center' : 'flex-start' }}>
      <StoreBadge store="appStore" size={size} tone={tone} />
      <StoreBadge store="googlePlay" size={size} tone={tone} />
    </View>
  );
}
