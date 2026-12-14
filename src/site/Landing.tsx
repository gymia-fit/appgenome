import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Row } from '../archetypes/ui/primitives';
import { COMPONENTS } from '../engine/components';
import { Themed } from './Themed';
import { usePageSpec } from './chrome';
import { SETUP } from '../docs/content';
import deps from '../docs/deps.json';
import { Btn, Code, Eyebrow, H, Panel, Section, Steps, T, usePageWidth, usePreviewPlatform, useSiteSheet, type SiteColors } from './chrome';

const EXAMPLES = [
  { id: 'todo', kind: 'Todo app', short: 'todo app', title: 'Your logo, your app', blurb: 'Starts plain grey. Drop your logo and the whole app takes its colours at once; let Claude read it for a sharper brand. Lists, due dates, priorities, tags, steps, Today, Upcoming and stats.' },
  { id: 'shop', kind: 'Shop', short: 'shop', title: 'A store in three brands', blurb: 'Drawn products with galleries, filters, bag, promo code, a demo checkout, orders with tracking and a wishlist. Switch the store brand and everything restyles live.' },
] as const;

/** Opens an example app full screen on this site. */
/** Opens an example app, designed for the platform the page's previews are showing. */
const openApp = (id: string, os: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.search = `?app=${id}&os=${os}`;
};
import type { Theme } from '../runtime/theme';
import { Showcase } from './Showcase';
import { MiniApp, PREVIEW_EMS } from './MiniApp';
import { FixIt } from './FixIt';
import { Aurora, DeviceFrame, Particles } from './Decor';
import { Enter, Lift, Reveal } from './motion';
import { HowBento, LogoMarquee } from './Story';
import { PENNY } from './ai-test';
import { Sheet, shipped } from './AiTest';
import { openUrl } from './chrome';

/** An example card's narrowest width. */
/** A research number's narrowest, in body-text ems: three in a row on a wide page, stacked on a phone. */
const STAT_EMS = 14;
const CARD_EMS = 18;
const WIDE_EMS = 64;

type Mark = 'yes' | 'no' | 'some';
const COMPARE: { row: string; swap: Mark; ai: Mark; dna: Mark }[] = [
  { row: 'Same input gives the same app, every time', swap: 'yes', ai: 'no', dna: 'yes' },
  { row: 'Looks like the brand, not only its colour', swap: 'no', ai: 'some', dna: 'yes' },
  { row: 'Each customer gets a different app', swap: 'no', ai: 'yes', dna: 'yes' },
  { row: 'Contrast, touch targets and consistency guaranteed', swap: 'yes', ai: 'no', dna: 'yes' },
  { row: 'Change one thing without redoing the rest', swap: 'yes', ai: 'no', dna: 'yes' },
  { row: 'Thousands of apps, no designer per app', swap: 'yes', ai: 'some', dna: 'yes' },
];
const MARK: Readonly<Record<Mark, { text: string; color: (C: SiteColors) => string }>> = { yes: { text: 'Yes', color: (C) => C.ok }, no: { text: 'No', color: (C) => C.bad }, some: { text: 'Partly', color: (C) => C.muted } };

export const Landing = ({ go, seed }: { go: (to: string) => void; seed: number }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const em = theme.type.body.fontSize ?? 0;
  const { width } = useWindowDimensions();
  const wide = width >= em * WIDE_EMS;
  const sp = theme.ui.space;
  const os = usePreviewPlatform();
  const { measure } = usePageWidth();
  // The preview shows the site's own design: the same seed and sky as the page around it.
  const hero = usePageSpec(seed);

  return (
    <View>
      {/* 1. What it is, in one sentence, with one thing to do; the brand's light and the token network behind it. */}
      <View style={{ position: 'relative', overflow: 'hidden' }}>
        <Aurora />
        <Particles />
        <Section>
          <View style={[{ gap: sp.section }, wide && { flexDirection: 'row', alignItems: 'center' }]}>
            {/* Each line arrives a beat after the one above it (Reanimated FadeInDown). */}
            <View style={{ flex: 1, gap: sp.gutter }}>
              <Enter step={0}>
                <Eyebrow>Open source · React Native and Expo</Eyebrow>
              </Enter>
              <Enter step={1}>
                <H level={1}>Your logo in.{'\n'}Your app design out.</H>
              </Enter>
              <Enter step={2}>
                <T role="body" muted style={{ maxWidth: measure }}>
                  Give App Genome a brand. It designs the whole app for it: colours, type, layout and the look of every component. Same brand, same app, every time.
                </T>
              </Enter>
              <Enter step={3} style={{ flexDirection: 'row', gap: sp.stack, flexWrap: 'wrap' }}>
                <Btn kind="primary" label="Try it" onPress={() => go('#try')} />
                <Btn label="Read the docs" onPress={() => go('docs/introduction')} />
              </Enter>
            </View>
            <Enter step={2} style={{ alignItems: 'center', gap: sp.stack }}>
              <DeviceFrame>
                <Themed spec={hero} width={em * PREVIEW_EMS}>
                  <MiniApp />
                </Themed>
              </DeviceFrame>
              <T role="micro" faint>This site is designed by it too. Press Remix at the top.</T>
            </Enter>
          </View>
        </Section>
      </View>

      {/* Every brand gets a mark: logos the engine drew, sliding past. */}
      <Section eyebrow="Logos" title="Every brand gets its own mark" intro="No logo yet? The engine draws one from the brand: a recipe that fits its style, held to the rules logo designers use. A few shapes, three colours at most, readable at 16 px, balanced on its centre.">
        <Reveal>
          <LogoMarquee />
        </Reveal>
      </Section>

      {/* 2. Before and after: a broken screen, one press, the network repairs it. */}
      <Section eyebrow="Before and after" title="One press, a clean app" intro="The screen from the top of the page, with its design broken: it fails seven rules. Press Fix it: each rule moves its tokens, the tokens reach the components that read them, and the screen ends up exactly like the one above.">
        <Reveal>
          <FixIt spec={hero} />
        </Reveal>
      </Section>

      {/* 2. How it works: three steps. */}
      <Section eyebrow="How it works" title="Three steps">
        <HowBento components={COMPONENTS.length} />
      </Section>

      {/* 3. Try it. */}
      <Section eyebrow="Try it" title="Pick a brand, see its app" intro="One todo app, three brands and one empty brand. The phone is the real app, generated in your browser.">
        <View nativeID="try" />
        <Showcase onOpenDocs={go} />
      </Section>

      {/* 4. Why: one table. */}
      <Section eyebrow="Why" title="Not a theme, not a random AI design">
        <Reveal>
          <Panel style={{ padding: 0, gap: 0 }}>
            <View style={[s.tr, { borderTopWidth: 0 }]}>
              <T role="caption" faint bold style={s.th}> </T>
              {['Colour swap', 'AI generated', 'App Genome'].map((h) => <T key={h} role="caption" bold style={s.td}>{h}</T>)}
            </View>
            {COMPARE.map((r) => (
              <View key={r.row} style={s.tr}>
                <T role="caption" muted style={s.th}>{r.row}</T>
                {([r.swap, r.ai, r.dna] as Mark[]).map((m, i) => <T key={i} role="caption" bold color={MARK[m].color(C)} style={s.td}>{MARK[m].text}</T>)}
              </View>
            ))}
          </Panel>
        </Reveal>
      </Section>

      {/* 4b. Research: the AI test, in three numbers. */}
      <Section eyebrow="Research" title="One prompt, two models" intro="Haiku built a money app with App Genome and its skill; Opus 5.5 built the same app from the same prompt, logo and fonts without it. The same design check judged both.">
        <Row gap="stack" style={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
          {PENNY.highlights.map((h, i) => (
            <Reveal key={h.label} delay={i * 90} style={{ flex: 1, minWidth: em * STAT_EMS }}>
              <Panel style={{ flex: 1 }}>
                <H level={1}>{h.value}</H>
                <T bold>{h.label}</T>
                <T role="caption" muted>{h.detail}</T>
              </Panel>
            </Reveal>
          ))}
        </Row>
        <Reveal>
          <Sheet file="experiments/penny/haiku-fixed.png" label="Haiku's money app built with App Genome, five screens" />
        </Reveal>
        <Row gap="inline" style={{ flexWrap: 'wrap' }}>
          <Btn label="Read the research" kind="primary" onPress={() => go('docs/ai-test')} />
          <Btn label="Try both apps" onPress={() => openUrl(shipped('experiments/penny-haiku/'))} />
        </Row>
      </Section>

      {/* 5. Example apps. */}
      <Section eyebrow="Examples" title="Two full apps built with it">
        <View nativeID="examples" />
        <Row gap="stack" style={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
          {EXAMPLES.map((x, i) => (
            <Reveal key={x.id} delay={i * 90} style={{ flex: 1, minWidth: em * CARD_EMS }}>
              <Lift style={{ flex: 1 }}>
                <Panel style={{ flex: 1 }}>
                  <Eyebrow>{x.kind}</Eyebrow>
                  <H level={3}>{x.title}</H>
                  <T muted>{x.blurb}</T>
                  <Btn label={`Open the ${x.short}`} kind="ghost" onPress={() => openApp(x.id, os)} />
                </Panel>
              </Lift>
            </Reveal>
          ))}
        </Row>
      </Section>

      {/* 6. Get started: the same three steps as the docs. */}
      <Section eyebrow="Get started" title="Add it to your Expo app">
        <Steps
          stacked
          steps={[
            { title: 'Copy the code', body: 'Not on npm yet: copy the source and install what it uses.', children: <Code title="Terminal" code={SETUP.install(deps)} /> },
            { title: 'Add an alias', body: "So components import from 'appgenome'.", children: <Code title="tsconfig.json" code={SETUP.tsconfig} /> },
            { title: 'Wrap your app', body: 'Give the provider your brand. Every component follows it.', children: <Code title="App.tsx" code={SETUP.provider} /> },
          ]}
        />
        <View style={{ flexDirection: 'row' }}>
          <Btn label="Full guide" onPress={() => go('docs/installation')} />
        </View>
      </Section>
    </View>
  );
};

/** The comparison table: the question column is this many times an answer column. */
const QUESTION_SPAN = 2.2;

const sheet = (C: SiteColors, t: Theme) => {
  const line = t.system.border.width;
  const sp = t.ui.space;
  return StyleSheet.create({
    tr: { flexDirection: 'row', borderTopWidth: line, borderTopColor: C.border, paddingHorizontal: sp.gutter, paddingVertical: sp.stack, alignItems: 'center' },
    th: { flex: QUESTION_SPAN },
    td: { flex: 1, textAlign: 'center' },
  });
};
