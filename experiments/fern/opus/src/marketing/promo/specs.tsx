import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { brandInfo, colors, fonts } from '../../theme/theme';
import { Logo, LogoMark } from '../../ui/Logo';
import { T } from '../../ui/T';
import { PhoneShot } from '../PhoneShot';

/**
 * Each image is laid out at a logical size and captured at a device pixel ratio,
 * so logical × dpr is exactly the required pixel size.
 */
export type PromoSpec = {
  id: string;
  file: string;
  group: string;
  title: string;
  width: number;
  height: number;
  dpr: number;
  /** Areas the platform covers with its own UI, in logical px: keep text and logo out. */
  safe: { top: number; right: number; bottom: number; left: number };
  render: () => ReactNode;
};

type Tone = 'brand' | 'light' | 'deep' | 'warm';
const TONES: Record<Tone, { from: string; to: string; ink: string; sub: string }> = {
  brand: { from: '#3a7d5a', to: '#24583e', ink: colors.white, sub: colors.brandContainer },
  light: { from: '#f6fbf8', to: '#dcebe2', ink: colors.onSurface, sub: colors.onSurfaceMuted },
  deep: { from: '#0d4a30', to: '#022a19', ink: colors.white, sub: '#b6e8cb' },
  warm: { from: '#fdeee3', to: '#f6d6c0', ink: colors.onAccentContainer, sub: '#6b3a17' },
};

function Canvas({ w, h, tone, children }: { w: number; h: number; tone: Tone; children: ReactNode }) {
  const t = TONES[tone];
  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Svg width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id={`bg-${tone}`} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={t.from} />
            <Stop offset="1" stopColor={t.to} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={w} height={h} fill={`url(#bg-${tone})`} />
      </Svg>
      {children}
    </View>
  );
}

function Headline({ tone, title, sub, size, align = 'center', width }: { tone: Tone; title: string; sub?: string; size: number; align?: 'center' | 'left'; width?: number }) {
  const t = TONES[tone];
  return (
    <View style={{ gap: size * 0.32, alignItems: align === 'center' ? 'center' : 'flex-start', width }}>
      <T style={{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.08, letterSpacing: -size * 0.025, color: t.ink, textAlign: align }}>{title}</T>
      {sub && <T style={{ fontFamily: fonts.medium, fontSize: size * 0.42, lineHeight: size * 0.58, color: t.sub, textAlign: align }}>{sub}</T>}
    </View>
  );
}

/** Decorative oversized mark in a corner. */
function Watermark({ size, right, top, opacity = 0.12 }: { size: number; right: number; top: number; opacity?: number }) {
  return (
    <View style={{ position: 'absolute', right, top, opacity }}>
      <LogoMark size={size} />
    </View>
  );
}

const ZERO = { top: 0, right: 0, bottom: 0, left: 0 };

// ---------- App Store: 1320 × 2868 (440 × 956 @3x), iOS screens ----------
function appStore(tone: Tone, title: string, sub: string, initial: Parameters<typeof PhoneShot>[0]['initial']) {
  return () => (
    <Canvas w={440} h={956} tone={tone}>
      <Watermark size={300} right={-110} top={-90} opacity={tone === 'light' ? 0.1 : 0.14} />
      <View style={{ position: 'absolute', top: 70, left: 32, right: 32 }}>
        <Headline tone={tone} title={title} sub={sub} size={40} />
      </View>
      <View style={{ position: 'absolute', top: 252, left: (440 - 326) / 2 }}>
        <PhoneShot variant="ios" width={326} initial={initial} />
      </View>
    </Canvas>
  );
}

// ---------- Google Play phone: 1080 × 1920 (432 × 768 @2.5x), Android screens ----------
function play(tone: Tone, title: string, sub: string, initial: Parameters<typeof PhoneShot>[0]['initial']) {
  return () => (
    <Canvas w={432} h={768} tone={tone}>
      <Watermark size={240} right={-90} top={-70} opacity={tone === 'light' ? 0.1 : 0.14} />
      <View style={{ position: 'absolute', top: 40, left: 28, right: 28 }}>
        <Headline tone={tone} title={title} sub={sub} size={30} />
      </View>
      <View style={{ position: 'absolute', top: 160, left: (432 - 276) / 2 }}>
        <PhoneShot variant="android" width={276} initial={initial} />
      </View>
    </Canvas>
  );
}

export const PROMOS: PromoSpec[] = [
  {
    id: 'appstore-1',
    file: 'appstore-1-today.png',
    group: 'App Store screenshots',
    title: 'Today',
    width: 440,
    height: 956,
    dpr: 3,
    safe: ZERO,
    render: appStore('brand', 'Every plant,\non time.', 'See what needs water or feed today', { tab: 'today' }),
  },
  {
    id: 'appstore-2',
    file: 'appstore-2-week.png',
    group: 'App Store screenshots',
    title: 'Week',
    width: 440,
    height: 956,
    dpr: 3,
    safe: ZERO,
    render: appStore('light', 'Your week,\nplanned.', 'Seven days of care at a glance', { tab: 'week' }),
  },
  {
    id: 'appstore-3',
    file: 'appstore-3-plant.png',
    group: 'App Store screenshots',
    title: 'Plant',
    width: 440,
    height: 956,
    dpr: 3,
    safe: ZERO,
    render: appStore('deep', 'Every plant\nhas a story.', 'Schedule, next dates, care history', { tab: 'plants', plantId: 'p1' }),
  },
  {
    id: 'play-1',
    file: 'play-1-today.png',
    group: 'Google Play screenshots',
    title: 'Today',
    width: 432,
    height: 768,
    dpr: 2.5,
    safe: ZERO,
    render: play('brand', 'Know what needs\nwater today', 'Overdue first, one tap to mark done', { tab: 'today' }),
  },
  {
    id: 'play-2',
    file: 'play-2-plants.png',
    group: 'Google Play screenshots',
    title: 'Plants',
    width: 432,
    height: 768,
    dpr: 2.5,
    safe: ZERO,
    render: play('light', 'Every plant,\nevery room', 'Search and filter your collection', { tab: 'plants' }),
  },
  {
    id: 'play-3',
    file: 'play-3-plant.png',
    group: 'Google Play screenshots',
    title: 'Plant',
    width: 432,
    height: 768,
    dpr: 2.5,
    safe: ZERO,
    render: play('warm', 'Log care in\none tap', 'Waterings, feeds and amounts, remembered', { tab: 'plants', plantId: 'p2' }),
  },
  {
    // Google Play may crop the edges on some surfaces: brand content sits in the centre band.
    id: 'play-feature',
    file: 'play-feature-graphic.png',
    group: 'Google Play feature graphic',
    title: 'Feature graphic',
    width: 512,
    height: 250,
    dpr: 2,
    safe: { top: 24, right: 24, bottom: 24, left: 24 },
    render: () => (
      <Canvas w={512} h={250} tone="brand">
        <Watermark size={260} right={-70} top={-60} opacity={0.12} />
        <View style={{ position: 'absolute', left: 40, top: 0, bottom: 0, justifyContent: 'center', gap: 12, width: 250 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: colors.white, borderRadius: 14, padding: 4 }}>
              <LogoMark size={40} />
            </View>
            <T style={{ fontFamily: fonts.displaySemi, fontSize: 34, lineHeight: 40, color: colors.white }}>{brandInfo.name}</T>
          </View>
          <T style={{ fontFamily: fonts.display, fontSize: 26, lineHeight: 30, color: colors.white, letterSpacing: -0.6 }}>{brandInfo.tagline}</T>
          <T style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.brandContainer }}>Watering and feeding schedules for every houseplant</T>
        </View>
        <View style={{ position: 'absolute', left: 318, top: 26 }}>
          <PhoneShot variant="android" width={150} initial={{ tab: 'today' }} />
        </View>
      </Canvas>
    ),
  },
  {
    // Instagram crops the profile grid to 3:4, trimming ~14 logical px each side.
    id: 'ig-post-1',
    file: 'instagram-post-1.png',
    group: 'Instagram posts',
    title: 'Post: history',
    width: 432,
    height: 540,
    dpr: 2.5,
    safe: { top: 28, right: 32, bottom: 28, left: 32 },
    render: () => (
      <Canvas w={432} h={540} tone="light">
        <View style={{ position: 'absolute', top: 36, left: 36 }}>
          <Logo size={20} />
        </View>
        <View style={{ position: 'absolute', top: 84, left: 36, right: 36 }}>
          <Headline tone="light" title={'“Did I water\nthis already?”'} sub="Fern remembers, so you don't have to." size={34} align="left" />
        </View>
        <View style={{ position: 'absolute', top: 250, left: 172 }}>
          <PhoneShot variant="ios" width={230} initial={{ tab: 'plants', plantId: 'p6' }} />
        </View>
      </Canvas>
    ),
  },
  {
    id: 'ig-post-2',
    file: 'instagram-post-2.png',
    group: 'Instagram posts',
    title: 'Post: today',
    width: 432,
    height: 540,
    dpr: 2.5,
    safe: { top: 28, right: 32, bottom: 28, left: 32 },
    render: () => (
      <Canvas w={432} h={540} tone="brand">
        <Watermark size={220} right={-70} top={300} opacity={0.14} />
        <View style={{ position: 'absolute', top: 36, left: 36 }}>
          <Logo size={20} color={colors.white} onDark />
        </View>
        <View style={{ position: 'absolute', top: 84, left: 36, width: 190 }}>
          <Headline tone="brand" title={'Twelve plants.\nFour rooms.\nOne list.'} size={30} align="left" />
          <T style={{ fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.brandContainer, marginTop: 14 }}>
            Fern shows what needs water or feed today, and what can wait.
          </T>
        </View>
        <View style={{ position: 'absolute', top: 60, left: 222 }}>
          <PhoneShot variant="android" width={196} initial={{ tab: 'today' }} />
        </View>
      </Canvas>
    ),
  },
  {
    // Story: profile bar on top (250px) and reply bar at the bottom (340px) at 1080 wide.
    id: 'ig-story',
    file: 'instagram-story.png',
    group: 'Instagram story',
    title: 'Story',
    width: 432,
    height: 768,
    dpr: 2.5,
    safe: { top: 100, right: 24, bottom: 136, left: 24 },
    render: () => (
      <Canvas w={432} h={768} tone="deep">
        <Watermark size={300} right={-120} top={420} opacity={0.12} />
        <View style={{ position: 'absolute', top: 116, left: 32, right: 32, alignItems: 'center', gap: 14 }}>
          <Logo size={22} color={colors.white} onDark />
          <Headline tone="deep" title={'Your plants,\non schedule.'} sub="Free on iPhone and Android" size={36} />
        </View>
        <View style={{ position: 'absolute', top: 318, left: (432 - 250) / 2 }}>
          <PhoneShot variant="ios" width={250} initial={{ tab: 'week' }} />
        </View>
      </Canvas>
    ),
  },
  {
    // TikTok: tabs on top, action rail on the right, caption at the bottom; profile grid crops to 3:4.
    id: 'tiktok-1',
    file: 'tiktok-cover-1.png',
    group: 'TikTok covers',
    title: 'Cover 1',
    width: 432,
    height: 768,
    dpr: 2.5,
    safe: { top: 112, right: 64, bottom: 192, left: 24 },
    render: () => (
      <Canvas w={432} h={768} tone="warm">
        <View style={{ position: 'absolute', top: 124, left: 28, right: 72, gap: 12 }}>
          <Logo size={20} color={colors.onAccentContainer} />
          <T style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -1.2, color: colors.onAccentContainer }}>
            {'I stopped\nkilling my\nhouseplants'}
          </T>
          <View style={{ alignSelf: 'flex-start', backgroundColor: colors.brand, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}>
            <T style={{ fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.white }}>here's the app</T>
          </View>
        </View>
        <View style={{ position: 'absolute', top: 372, left: 112 }}>
          <PhoneShot variant="ios" width={230} initial={{ tab: 'today' }} />
        </View>
      </Canvas>
    ),
  },
  {
    id: 'tiktok-2',
    file: 'tiktok-cover-2.png',
    group: 'TikTok covers',
    title: 'Cover 2',
    width: 432,
    height: 768,
    dpr: 2.5,
    safe: { top: 112, right: 64, bottom: 192, left: 24 },
    render: () => (
      <Canvas w={432} h={768} tone="brand">
        <Watermark size={280} right={-110} top={430} opacity={0.12} />
        <View style={{ position: 'absolute', top: 124, left: 28, right: 72, gap: 12 }}>
          <Logo size={20} color={colors.white} onDark />
          <T style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -1.2, color: colors.white }}>
            {'My 12-plant\nwatering\nroutine'}
          </T>
          <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accentContainer, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}>
            <T style={{ fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.onAccentContainer }}>planned for the week</T>
          </View>
        </View>
        <View style={{ position: 'absolute', top: 372, left: 112 }}>
          <PhoneShot variant="android" width={226} initial={{ tab: 'week' }} />
        </View>
      </Canvas>
    ),
  },
];
