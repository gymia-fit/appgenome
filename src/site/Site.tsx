import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { C, Link, MAX_W, openUrl, T } from './chrome';
import { Docs } from './Docs';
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

  const docs = page.startsWith('docs/') ? page.slice(5) : null;

  return (
    <ScrollView ref={scroller} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.nav}>
        <View style={s.navInner}>
          <Pressable onPress={() => go('')} accessibilityRole="link">
            <T size={16} bold>appgenome <T size={16} color={C.accent} bold>ui</T></T>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 22, alignItems: 'center' }}>
            <Link label="Docs" active={docs !== null && !['introduction', 'installation', 'provider', 'theming'].includes(docs) ? false : docs !== null} onPress={() => go('docs/introduction')} />
            <Link label="Components" active={docs !== null && !['introduction', 'installation', 'provider', 'theming'].includes(docs)} onPress={() => go('docs/button')} />
            <Link label="Showcase" onPress={() => go('#showcase')} />
            <Link label="GitHub ↗" onPress={() => openUrl(SOURCE_URL)} />
          </View>
        </View>
      </View>
      {docs !== null ? <Docs page={docs} go={go} seed={seed} /> : <Landing go={go} seed={seed} onShuffle={() => push({ page, seed: seed + 1 }, true)} />}
      <View style={s.footer}>
        <View style={s.navInner}>
          <T size={13} faint>MIT licensed · an open-source experiment</T>
          <Link size={13} label="Source on GitHub" onPress={() => openUrl(SOURCE_URL)} />
        </View>
      </View>
    </ScrollView>
  );
};

const s = StyleSheet.create({
  nav: { borderBottomWidth: 1, borderBottomColor: C.border, backgroundColor: C.bg },
  navInner: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  footer: { borderTopWidth: 1, borderTopColor: C.border, marginTop: 40 },
});
