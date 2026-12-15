import { Image, Platform, View } from 'react-native';
import { ZoomView } from '../archetypes/ui/zoom';
import { Block, Btn, Bullets, Code, openUrl, PageTitle, T, usePageWidth, useSite } from './chrome';
import { FERN, PENNY } from './ai-test';

/**
 * The AI test on the site: one prompt, the same logo and fonts, Haiku with
 * appgenome and its skill against Opus with plain React Native. The numbers
 * are in ai-test.ts; the two apps run live under /experiments/ (built from
 * experiments/penny), and their sources are in the repo.
 */

/** A file shipped in public/: resolved against the page, so it works under the Pages sub-path too. */
export const shipped = (path: string): string => (Platform.OS === 'web' && typeof window !== 'undefined' ? new URL(path, window.location.href).toString() : path);

/** A screenshot sheet (five phone screens side by side), fitted and zoomable. */
export const Sheet = ({ file, label, size = PENNY.sheet }: { file: string; label: string; size?: { width: number; height: number } }) => (
  <ZoomView width={size.width} height={size.height} label={label}>
    <Image source={{ uri: shipped(file) }} accessibilityLabel={label} style={{ width: size.width, height: size.height }} resizeMode="contain" />
  </ZoomView>
);

/** One row of the results: the measure, then each run's value. */
const Row = ({ label, haiku, opus, first }: { label: string; haiku: string; opus: string; first?: boolean }) => {
  const { theme, C } = useSite();
  const sp = theme.ui.space;
  const cell = { flex: 1, minWidth: 0 } as const;
  return (
    <View style={{ flexDirection: 'row', gap: sp.stack, paddingVertical: sp.inline, borderTopWidth: first ? 0 : theme.system.border.width, borderTopColor: C.border }}>
      <View style={[cell, { flex: 1.4 }]}><T role="caption" muted={!first} bold={first}>{label}</T></View>
      <View style={cell}><T role="caption" bold={first}>{haiku}</T></View>
      <View style={cell}><T role="caption" bold={first}>{opus}</T></View>
    </View>
  );
};

export const AiTest = () => {
  const { theme, C } = useSite();
  const { measure } = usePageWidth();
  const sp = theme.ui.space;
  // Caption text is smaller, so the same line length needs a narrower column.
  const small = measure * ((theme.type.caption.fontSize ?? 0) / (theme.type.body.fontSize ?? 1));
  return (
    <>
      <PageTitle trail="Proof" title="AI test: one prompt, two models" summary={PENNY.summary} />

      <Block title="The test">
        <Bullets items={PENNY.setup} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.stack, maxWidth: small }}>
          <Image source={{ uri: shipped('experiments/penny/logo.svg') }} accessibilityLabel="The Penny logo, drawn by the engine" style={{ width: theme.ui.brandmark * 2, height: theme.ui.brandmark * 2 }} />
          <T role="caption" muted style={{ flex: 1 }}>{PENNY.brandNote}</T>
        </View>
      </Block>

      <Block title="Try both apps" intro="The real builds from the test, running in your browser. Open them on a phone to see them at the size they were checked at.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.inline }}>
          <Btn label="Open Haiku + appgenome" kind="primary" onPress={() => openUrl(shipped('experiments/penny-haiku/'))} />
          <Btn label="Open Opus, no library" kind="secondary" onPress={() => openUrl(shipped('experiments/penny-opus/'))} />
        </View>
      </Block>

      <Block title="Results" intro="The same design check on both apps: every tab, at phone and desktop size, with the library's rules.">
        <View style={{ maxWidth: measure, backgroundColor: C.panel, borderRadius: theme.shape.surface, borderWidth: theme.system.border.width, borderColor: C.border, paddingHorizontal: sp.inset, paddingVertical: sp.inline }}>
          <Row first label="" haiku="Haiku + appgenome" opus="Opus, no library" />
          {PENNY.results.map((r) => <Row key={r.label} label={r.label} haiku={r.haiku} opus={r.opus} />)}
        </View>
      </Block>

      <Block title="Haiku's app" intro="After it fixed every error the design check reported. Pinch, double-tap or use the buttons to zoom.">
        <Sheet file="experiments/penny/haiku-fixed.png" label="Haiku's Penny after its fixes, five screens" />
      </Block>
      <Block title="Opus's app">
        <Sheet file="experiments/penny/opus.png" label="Opus's Penny, five screens" />
      </Block>

      <Block title="What the check found, and who fixed it" intro="An agent may not finish while the check reports an error. Errors in the app are the agent's to fix; errors that came from the library were fixed in the library.">
        <View style={{ gap: sp.stack, maxWidth: small }}>
          {PENNY.fixes.map((f) => (
            <View key={f.error} style={{ gap: sp.hairline }}>
              <T role="body" bold>{f.error}</T>
              <T role="caption" muted>{`${f.who}: ${f.fix}`}</T>
            </View>
          ))}
        </View>
        <Sheet file="experiments/penny/haiku-first.png" label="Haiku's Penny before the fixes, five screens" />
      </Block>

      <Block title="The prompt" intro="Given to both models word for word, with one note each: use appgenome and its skill, or build the interface with React Native primitives.">
        <Code title="PROMPT.md" code={PENNY.prompt} />
      </Block>

      <Block title="Run it yourself" intro="The sources of both apps, the prompt, the brand files and the comparison script are in experiments/penny.">
        <Code title="Terminal" code={PENNY.reproduce} />
      </Block>
    </>
  );
};

/** The second test: one new brand on iOS, Android, the web, its landing page, store listing and social images. */
export const FernTest = () => {
  const { theme, C } = useSite();
  const { measure } = usePageWidth();
  const sp = theme.ui.space;
  const small = measure * ((theme.type.caption.fontSize ?? 0) / (theme.type.body.fontSize ?? 1));
  return (
    <>
      <PageTitle trail="Proof" title="AI test 2: every platform" summary={FERN.summary} />

      <Block title="The test">
        <Bullets items={FERN.setup} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.stack, maxWidth: small }}>
          <Image source={{ uri: shipped('experiments/fern/logo.svg') }} accessibilityLabel="The Fern logo, drawn by the engine" style={{ width: theme.ui.brandmark * 2, height: theme.ui.brandmark * 2 }} />
          <T role="caption" muted style={{ flex: 1 }}>{FERN.brandNote}</T>
        </View>
      </Block>

      <Block title="Try both apps" intro="The real builds. Add ?os=ios or ?os=android to see each platform, ?page=landing for the landing page and ?promo for the images.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.inline }}>
          <Btn label="Open Haiku + appgenome" kind="primary" onPress={() => openUrl(shipped('experiments/fern-haiku/'))} />
          <Btn label="Open Opus, no library" kind="secondary" onPress={() => openUrl(shipped('experiments/fern-opus/'))} />
        </View>
      </Block>

      <Block title="Results" intro="The same design check on both: every tab as iOS, Android and web, the web on a desktop, the landing page and the promo page.">
        <View style={{ maxWidth: measure, backgroundColor: C.panel, borderRadius: theme.shape.surface, borderWidth: theme.system.border.width, borderColor: C.border, paddingHorizontal: sp.inset, paddingVertical: sp.inline }}>
          <Row first label="" haiku="Haiku + appgenome" opus="Opus, no library" />
          {FERN.results.map((r) => <Row key={r.label} label={r.label} haiku={r.haiku} opus={r.opus} />)}
        </View>
      </Block>

      <Block title="The app on each platform" intro="Today and Plants as iOS, Android and web, left to right.">
        <T role="caption" muted>Haiku + appgenome</T>
        <Sheet file="experiments/fern/haiku-platforms.png" label="Haiku's Fern on iOS, Android and the web" size={FERN.platforms} />
        <T role="caption" muted>Opus, no library</T>
        <Sheet file="experiments/fern/opus-platforms.png" label="Opus's Fern on iOS, Android and the web" size={FERN.platforms} />
      </Block>

      <Block title="Store and social images" intro="All twelve, scaled down. Red marks what TikTok and Instagram stories cover with their own buttons and captions.">
        <T role="caption" muted>Haiku + appgenome</T>
        <Sheet file="experiments/fern/haiku-promo.png" label="Haiku's twelve store and social images" size={FERN.promo} />
        <T role="caption" muted>Opus, no library</T>
        <Sheet file="experiments/fern/opus-promo.png" label="Opus's twelve store and social images" size={FERN.promo} />
      </Block>

      <Block title="What we learned" intro="What the check found, what it missed, and where the library is behind.">
        <View style={{ gap: sp.stack, maxWidth: small }}>
          {FERN.findings.map((f) => (
            <View key={f.error} style={{ gap: sp.hairline }}>
              <T role="body" bold>{f.error}</T>
              <T role="caption" muted>{`${f.who}: ${f.fix}`}</T>
            </View>
          ))}
        </View>
      </Block>

      <Block title="The prompt" intro="Given to both models word for word, with one note each: use appgenome and its skill, or build with React Native primitives.">
        <Code title="PROMPT.md" code={FERN.prompt} />
      </Block>
    </>
  );
};
