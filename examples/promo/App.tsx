import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { AppgenomeProvider, PROMO_FORMATS, PromoDevice, PromoFrame, PromoTitle, type PromoFormat } from '../../src/ui';
import { storeSpec } from '../shop/brands';
import { NavProvider } from '../shop/nav';
import { HomeScreen } from '../shop/screens/Home';
import { ShopStateProvider } from '../shop/store';
import { ToastProvider } from '../shop/ui';

/**
 * Promo images for the shop example, from the public API: every store and
 * social format, each with a real screen of the app in a phone. The exporter
 * (skills/appgenome/scripts/export-promo.ts --route "/?app=promo") saves each
 * frame as a PNG at the platform's size.
 */

const SHOTS: readonly { format: PromoFormat; platform: 'ios' | 'android'; title: string; sub?: string; device: boolean; tone?: 'brand' | 'soft' | 'plain' }[] = [
  { format: 'app-store', platform: 'ios', title: 'Your home, gathered', sub: 'Pieces made to last', device: true },
  { format: 'play-store', platform: 'android', title: 'Your home, gathered', sub: 'Pieces made to last', device: true },
  { format: 'play-feature', platform: 'android', title: 'Hearth', sub: 'Pieces made to last', device: false, tone: 'brand' },
  { format: 'instagram-post', platform: 'ios', title: 'New: the linen edit', sub: 'In the app today', device: true },
  { format: 'instagram-story', platform: 'ios', title: 'The linen edit is here', device: true },
  { format: 'tiktok', platform: 'android', title: 'Three rooms, one bag', device: true, tone: 'brand' },
];

const Shot = ({ shot }: { shot: (typeof SHOTS)[number] }) => {
  const spec = useMemo(() => storeSpec('hearth'), []);
  // Fitted to a narrow window to look at; drawn at its exported size when the window is wide enough (the exporter's is).
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(PROMO_FORMATS[shot.format].width, windowWidth);
  return (
    <AppgenomeProvider brand={spec} platform={shot.platform} designCheck={false}>
      <PromoFrame format={shot.format} width={width} label={`${shot.title}${shot.sub ? `. ${shot.sub}` : ''}`} tone={shot.tone ?? 'soft'}>
        <PromoTitle title={shot.title} {...(shot.sub ? { sub: shot.sub } : {})} />
        {shot.device ? (
          <PromoDevice>
            <HomeScreen />
          </PromoDevice>
        ) : null}
      </PromoFrame>
    </AppgenomeProvider>
  );
};

export const PromoApp = () => (
  <ShopStateProvider>
    <NavProvider>
      <ToastProvider>
        <View style={{ alignItems: 'flex-start' }}>
          {SHOTS.map((s) => (
            <Shot key={s.format} shot={s} />
          ))}
        </View>
      </ToastProvider>
    </NavProvider>
  </ShopStateProvider>
);
