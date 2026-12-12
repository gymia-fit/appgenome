import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { Dices } from 'lucide-react-native';
import { Tap } from '../archetypes/ui/primitives';
import { Icon } from '../archetypes/ui/kit';
import { Link, openUrl, SITE_SPEC, SiteProvider, T, usePageWidth, useSite } from './chrome';
import { Docs, GUIDES } from './Docs';
import { Sky, SkySweep } from './Sky';
import { SiteLogo } from './Logo';
import { Landing } from './Landing';

/**
 * The website: landing at `/`, docs at `?p=docs/<page>`. The brand used by
 * previews is a seed in the URL (`&seed=`), so a shuffled look can be shared.
 */

const SOURCE_URL = 'https://github.com/gymia-fit/appgenome';
const web = Platform.OS === 'web' && typeof window !== 'undefined';

const read = () => {
  if (!web) return { page: '', seed: 1 };
  const q = new URLSearchParams(window.location.search);
  const seed = Number(q.get('seed'));
  return { page: q.get('p') ?? '', seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1 };
};

/**
 * The site is generated from its own brand JSON (src/site/brand.json), like
 * the apps it shows. "Shuffle the brand" redraws the whole site from the seed.
 */
export const Site = () => {
  const [{ page, seed }, setState] = useState(read);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!web) return;
    const onPop = () => setState(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const push = useCallback((next: { page: string; seed: number }, replace = false) => {
    setState(next);
    if (!web) return;
    const q = new URLSearchParams();
    if (next.page) q.set('p', next.page);
    if (next.seed !== 1) q.set('seed', String(next.seed));
    const url = `${window.location.pathname}${q.toString() ? `?${q}` : ''}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  }, []);

  const go = useCallback(
    (to: string) => {
      if (to.startsWith('#')) {
        const jump = () => web && document.getElementById(to.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (page !== '') {
          push({ page: '', seed });
          setTimeout(jump, 300);
        } else jump();
        return;
      }
      push({ page: to, seed });
      scroller.current?.scrollTo({ y: 0, animated: false });
    },
    [page, push, seed],
  );

  return (
    <SiteProvider seed={seed}>
      <SiteBody page={page} seed={seed} go={go} push={push} scroller={scroller} />
    </SiteProvider>
  );
};

const GUIDE_IDS: readonly string[] = GUIDES.map((g) => g.id);

type Nav = { page: string; seed: number };

const SiteBody = ({ page, seed, go, push, scroller }: { page: string; seed: number; go: (to: string) => void; push: (next: Nav, replace?: boolean) => void; scroller: RefObject<ComponentRef<typeof ScrollView> | null> }) => {
  const { theme, C } = useSite();
  const { page: pageWidth } = usePageWidth();
  const docs = page.startsWith('docs/') ? page.slice(5) : null;

  const line = theme.system.border.width;
  const bar = { width: '100%', maxWidth: pageWidth, alignSelf: 'center', paddingHorizontal: theme.ui.space.gutter, paddingVertical: theme.ui.space.inset, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: theme.ui.space.stack } as const;
  const guide = docs !== null && GUIDE_IDS.includes(docs);

  return (
    <ScrollView ref={scroller} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ borderBottomWidth: line, borderBottomColor: C.border, backgroundColor: C.bg, zIndex: 10 }}>
        <SkySweep />
        <View style={bar}>
          {/* Wraps on a phone, so the chips never run past the screen edge. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.ui.space.inset, flexShrink: 1, maxWidth: '100%' }}>
            <Pressable onPress={() => go('')} accessibilityRole="link" accessibilityLabel={`${SITE_SPEC.brand.name}, home`} style={{ minHeight: theme.ui.hit, justifyContent: 'center' }}>
              <SiteLogo name={SITE_SPEC.brand.name} />
            </Pressable>
            <Sky />
            <RemixChip seed={seed} onPress={() => push({ page, seed: seed + 1 }, true)} />
          </View>
          {/* Wraps on a phone, so the last link keeps the gutter instead of touching the edge. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.ui.space.inset, alignItems: 'center', flexShrink: 1, maxWidth: '100%' }}>
            <Link label="Docs" active={guide} onPress={() => go('docs/introduction')} />
            <Link label="Components" active={docs !== null && !guide} onPress={() => go('docs/button')} />
            <Link label="Showcase" onPress={() => go('#showcase')} />
            <Link label="Examples" onPress={() => go('#examples')} />
            <Link label="GitHub ↗" onPress={() => openUrl(SOURCE_URL)} />
          </View>
        </View>
      </View>
      {docs !== null ? <Docs page={docs} go={go} seed={seed} /> : <Landing go={go} seed={seed} />}
      <View style={{ borderTopWidth: line, borderTopColor: C.border, marginTop: theme.ui.space.section }}>
        <View style={bar}>
          <T size={13} faint>MIT licensed · an open-source experiment</T>
          <Link size={13} label="Source on GitHub" onPress={() => openUrl(SOURCE_URL)} />
        </View>
      </View>
    </ScrollView>
  );
};

/**
 * Remix: the whole site redrawn by the engine from a new seed, next to the
 * weather chip so it is reachable from every page. Same seed, same look.
 */
const RemixChip = ({ seed, onPress }: { seed: number; onPress: () => void }) => {
  const { theme, C } = useSite();
  const sp = theme.ui.space;
  const look = seed === 1 ? 'original look' : `look ${seed}`;
  return (
    <Tap label={`Remix the site design, now the ${look}`} onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.inline, minHeight: theme.system.size.chip, paddingHorizontal: sp.inline, borderRadius: theme.shape.chip, borderWidth: theme.system.border.width, borderColor: C.border, backgroundColor: C.panel }}>
        <Icon name={Dices} size="lg" color={C.accent} />
        <View>
          <T size={13} bold>Remix</T>
          <T size={11} faint>{look}</T>
        </View>
      </View>
    </Tap>
  );
};
