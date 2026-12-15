import type { ReactNode } from 'react';
import { View } from 'react-native';
import { AppgenomeProvider, Brandmark, PromoDevice, PromoFrame, PromoTitle, type DesignPlatform, type PromoFormat, type PromoTone } from 'appgenome';
import { fernDesign, fernLogo } from '../brand';
import { Shell, type Tab } from '../Shell';

type Shot = {
  format: PromoFormat;
  platform: DesignPlatform;
  label: string;
  title: string;
  sub?: string;
  tone?: PromoTone;
  /** The real screen inside the phone (omitted for a text-only image). */
  screen?: { tab: Tab; plantId?: string };
  /** The phone's share of the image width, for tall and square formats. */
  share?: number;
  logo?: boolean;
};

/** Every promo image: the iOS version on App Store images, Android on Google Play, iOS on social. */
const SHOTS: Shot[] = [
  { format: 'app-store', platform: 'ios', label: 'Today screen: plants to water and feed', title: 'Water on time, every time', sub: 'Today shows what needs care', screen: { tab: 'today' }, tone: 'brand' },
  { format: 'app-store', platform: 'ios', label: 'Plants list, searchable and filtered by room', title: 'Every plant, in its room', sub: 'Search and filter your collection', screen: { tab: 'plants' } },
  { format: 'app-store', platform: 'ios', label: 'A plant with its schedule and care history', title: 'The next watering, at a glance', sub: 'Schedules and care history per plant', screen: { tab: 'plants', plantId: 'monstera' } },
  { format: 'play-store', platform: 'android', label: 'Today screen on Android: plants to water and feed', title: 'Never miss a watering', sub: 'Reminders for every plant', screen: { tab: 'today' }, tone: 'brand' },
  { format: 'play-store', platform: 'android', label: 'Week view: what is due on each day', title: 'The week ahead', sub: 'What is due on each of seven days', screen: { tab: 'week' } },
  { format: 'play-store', platform: 'android', label: 'Care history of a plant, in millilitres or fluid ounces', title: 'Your care, logged', sub: 'Every watering and feed, in ml or fl oz', screen: { tab: 'plants', plantId: 'lily' } },
  { format: 'play-feature', platform: 'android', label: 'Fern logo with the promise: every plant, on time', title: 'Every plant, on time.', sub: 'Houseplant care, on schedule', logo: true, tone: 'brand' },
  { format: 'instagram-post', platform: 'ios', label: 'Today screen on a plant feed day', title: 'Your plants, on schedule', sub: 'Today: what to water and feed', screen: { tab: 'today' }, share: 0.42 },
  { format: 'instagram-post', platform: 'ios', label: 'A plant with its feed logged', title: 'Feed day, logged', sub: 'Every feed kept with its date', screen: { tab: 'plants', plantId: 'monstera' }, share: 0.42, tone: 'brand' },
  { format: 'instagram-story', platform: 'ios', label: 'Week view in a story', title: 'Water on time', sub: 'Fern tells you what is due today', screen: { tab: 'week' }, share: 0.5, tone: 'brand' },
  { format: 'tiktok', platform: 'ios', label: 'Today screen in a TikTok cover', title: 'Stop guessing when to water', sub: 'One app, every watering', screen: { tab: 'today' }, share: 0.4 },
  { format: 'tiktok', platform: 'ios', label: 'Plants list in a TikTok cover', title: 'Twelve plants, four rooms', sub: 'All of them on one schedule', screen: { tab: 'plants' }, share: 0.4, tone: 'brand' },
];

const FrameBody = ({ shot }: { shot: Shot }) => (
    <PromoFrame format={shot.format} label={shot.label} tone={shot.tone}>
      {shot.logo ? <Brandmark /> : null}
      <PromoTitle title={shot.title} sub={shot.sub} />
      {shot.screen ? (
        <PromoDevice share={shot.share}>
          <Shell initialTab={shot.screen.tab} initialPlantId={shot.screen.plantId ?? null} />
        </PromoDevice>
      ) : null}
    </PromoFrame>
);

/** One route draws every promo image; scripts/export-promo.ts saves each frame as a PNG. */
export const PromoSet = (): ReactNode => (
  <View>
    {SHOTS.map((shot) => (
      <AppgenomeProvider key={`${shot.format}-${shot.title}`} brand={fernDesign} logo={fernLogo} platform={shot.platform}>
        <FrameBody shot={shot} />
      </AppgenomeProvider>
    ))}
  </View>
);
