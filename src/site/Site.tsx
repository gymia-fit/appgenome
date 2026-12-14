import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Dices } from 'lucide-react-native';
import { Tap } from '../archetypes/ui/primitives';
import { Icon } from '../archetypes/ui/kit';
import { Link, openUrl, PreviewPlatformProvider, SITE_SPEC, SiteProvider, T, usePageWidth, useSite } from './chrome';
import { PLATFORMS, type DesignPlatform } from '../engine/platform';
import { Docs, GUIDES } from './Docs';
import { Sky, SkySweep } from './Sky';
import { SiteLogo } from './Logo';
import { Landing } from './Landing';
import { PageIn, ScrollProgress, ScrollShade, usePageScroll } from './motion';

type Scroller = ComponentRef<typeof Animated.ScrollView>;

/**
 * The website: landing at `/`, docs at `?p=docs/<page>`. The brand used by
 * previews is a seed in the URL (`&seed=`), so a shuffled look can be shared.
 */

const SOURCE_URL = 'https://github.com/gymia-fit/appgenome';
const web = Platform.OS === 'web' && typeof window !== 'undefined';
/**
 * Under this width (in ems of body text) the header is one row: the mark, the two
 * main sections and Remix as a glyph; nothing in it scrolls. Two wrapped rows
 * covered a quarter of a phone screen (rule bar-height).
 */
const ONE_ROW_EMS = 40;

/** The previews start as an iPhone would show them. */
const DEFAULT_OS: DesignPlatform = 'ios';
const isPlatform = (x: string | null): x is DesignPlatform => (PLATFORMS as readonly string[]).includes(x ?? '');

const read = (): Nav => {
  if (!web) return { page: '', seed: 1, os: DEFAULT_OS };
  const q = new URLSearchParams(window.location.search);
  const seed = Number(q.get('seed'));
  const os = q.get('os');
  return { page: q.get('p') ?? '', seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1, os: isPlatform(os) ? os : DEFAULT_OS };
};

/**
 * The site is generated from its own brand JSON (src/site/brand.json), like
 * the apps it shows. "Shuffle the brand" redraws the whole site from the seed;
 * the platform switch redraws every preview for iOS, Android or the web.
 */
export const Site = () => {
  const [{ page, seed, os }, setState] = useState(read);
  const scroller = useRef<Scroller>(null);

  useEffect(() => {
    if (!web) return;
    const onPop = () => setState(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const push = useCallback((next: Nav, replace = false) => {
    setState(next);
    if (!web) return;
    const q = new URLSearchParams();
    if (next.page) q.set('p', next.page);
    if (next.seed !== 1) q.set('seed', String(next.seed));
    if (next.os !== DEFAULT_OS) q.set('os', next.os);
    const url = `${window.location.pathname}${q.toString() ? `?${q}` : ''}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  }, []);

  const go = useCallback(
    (to: string) => {
      if (to.startsWith('#')) {
        const jump = () => web && document.getElementById(to.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (page !== '') {
          push({ page: '', seed, os });
          setTimeout(jump, 300);
        } else jump();
        return;
      }
      push({ page: to, seed, os });
      scroller.current?.scrollTo({ y: 0, animated: false });
    },
    [page, push, seed, os],
  );

  return (
    <SiteProvider seed={seed}>
      <PreviewPlatformProvider value={{ os, setOs: (next) => push({ page, seed, os: next }, true) }}>
        <SiteBody page={page} seed={seed} os={os} go={go} push={push} scroller={scroller} />
      </PreviewPlatformProvider>
    </SiteProvider>
  );
};

type Nav = { page: string; seed: number; os: DesignPlatform };

const GUIDE_IDS: readonly string[] = GUIDES.map((g) => g.id);

const SiteBody = ({ page, seed, os, go, push, scroller }: { page: string; seed: number; os: DesignPlatform; go: (to: string) => void; push: (next: Nav, replace?: boolean) => void; scroller: RefObject<Scroller | null> }) => {
  const { theme, C } = useSite();
  const { page: pageWidth } = usePageWidth();
  const docs = page.startsWith('docs/') ? page.slice(5) : null;

  const line = theme.system.border.width;
  const bar = { width: '100%', maxWidth: pageWidth, alignSelf: 'center', paddingHorizontal: theme.ui.space.gutter, paddingVertical: theme.ui.space.inset, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: theme.ui.space.stack } as const;
  const guide = docs !== null && GUIDE_IDS.includes(docs);
  const { y, progress, onScroll } = usePageScroll();
  const { width } = useWindowDimensions();
  const narrow = width < (theme.type.body.fontSize ?? 0) * ONE_ROW_EMS;
  const home = (
    <Pressable onPress={() => go('')} accessibilityRole="link" accessibilityLabel={`${SITE_SPEC.brand.name}, home`} style={{ minHeight: theme.ui.hit, minWidth: theme.ui.hit, justifyContent: 'center', alignItems: 'center' }}>
      <SiteLogo name={SITE_SPEC.brand.name} markOnly={narrow} />
    </Pressable>
  );
  const remix = <RemixChip seed={seed} compact={narrow} onPress={() => push({ page, seed: seed + 1, os }, true)} />;
  // On a phone the bar keeps the two sections people move between; "Try it" is the hero's
  // first button and GitHub is in the footer, so the row fits without scrolling (rule bar-scroll).
  const links = (
    <>
      {narrow ? null : <Link label="Try it" onPress={() => go('#try')} />}
      <Link label="Docs" active={guide} onPress={() => go('docs/introduction')} />
      <Link label="Components" active={docs !== null && !guide} onPress={() => go('docs/button')} />
      {narrow ? null : <Link label="GitHub ↗" onPress={() => openUrl(SOURCE_URL)} />}
    </>
  );

  return (
    <Animated.ScrollView ref={scroller} onScroll={onScroll} scrollEventThrottle={16} style={{ flex: 1, backgroundColor: C.bg }} stickyHeaderIndices={[0]}>
      {/* Stays on top as the page scrolls; on the web the page shows through, blurred (glass). */}
      <View role="banner" style={[{ borderBottomWidth: line, borderBottomColor: C.border, backgroundColor: web ? `${C.bg}d9` : C.bg, zIndex: 10 }, web ? ({ backdropFilter: 'saturate(1.4) blur(14px)', WebkitBackdropFilter: 'saturate(1.4) blur(14px)' } as object) : null]}>
        <ScrollShade y={y} shadow={theme.lift(2)} />
        <SkySweep />
        <ScrollProgress progress={progress} color={C.accent} height={Math.max(2, line * 2)} />
        {narrow ? (
          // One row on a phone, never scrolling sideways: the mark, the main sections, Remix as a glyph.
          <View style={[bar, { flexWrap: 'nowrap', paddingVertical: theme.ui.space.tight, gap: theme.ui.space.inline }]}>
            {home}
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', columnGap: theme.ui.space.inset }}>{links}</View>
            {remix}
          </View>
        ) : (
          <View style={bar}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.ui.space.inset, flexShrink: 1, maxWidth: '100%' }}>
              {home}
              {remix}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.ui.space.inset, alignItems: 'center', flexShrink: 1, maxWidth: '100%' }}>{links}</View>
          </View>
        )}
      </View>
      {/* Keyed by area, not by page: moving between docs pages keeps the index and its scroll; Docs fades the page itself. */}
      <PageIn key={docs !== null ? 'docs' : 'home'}>{docs !== null ? <Docs page={docs} go={go} seed={seed} /> : <Landing go={go} seed={seed} />}</PageIn>
      <View style={{ borderTopWidth: line, borderTopColor: C.border, marginTop: theme.ui.space.section }}>
        <View style={bar}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.ui.space.inset, flexShrink: 1, minWidth: 0 }}>
            <T role="caption" faint>MIT licensed · an open-source experiment</T>
            {/* The site's colours follow the visitor's hour and weather; this says which. */}
            <Sky />
          </View>
          <Link role="caption" label="Source on GitHub" onPress={() => openUrl(SOURCE_URL)} />
        </View>
      </View>
    </Animated.ScrollView>
  );
};

/**
 * Remix: the whole site redrawn by the engine from a new seed, next to the
 * weather chip so it is reachable from every page. Same seed, same look.
 */
const RemixChip = ({ seed, onPress, compact }: { seed: number; onPress: () => void; compact?: boolean }) => {
  const { theme, C } = useSite();
  const sp = theme.ui.space;
  const look = seed === 1 ? 'original look' : `look ${seed}`;
  // In a one-row bar: a plain glyph at the hit size (a top bar holds glyphs, rule bar-filled-action).
  if (compact)
    return (
      <Tap label={`Remix the site design, now the ${look}`} onPress={onPress}>
        <View style={{ width: theme.ui.hit, height: theme.ui.hit, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={Dices} size="lg" color={C.accent} />
        </View>
      </Tap>
    );
  return (
    <Tap label={`Remix the site design, now the ${look}`} onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.inline, minHeight: theme.system.size.chip, paddingHorizontal: sp.inline, borderRadius: theme.shape.chip, borderWidth: theme.system.border.width, borderColor: C.border, backgroundColor: C.panel }}>
        <Icon name={Dices} size="lg" color={C.accent} />
        <View>
          <T role="caption" bold>Remix</T>
          <T role="micro" faint>{look}</T>
        </View>
      </View>
    </Tap>
  );
};
