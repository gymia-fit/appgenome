import { useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Badge, Switch } from '../archetypes/ui/controls';
import { IconTile, ListRow } from '../archetypes/ui/kit';
import { Button, Card, Chip, ProgressLine, Row, Txt } from '../archetypes/ui/primitives';
import { COMPONENTS } from '../engine/components';
import { Themed } from './Themed';
import { usePageSpec } from './chrome';
import { SETUP } from '../docs/content';
import deps from '../docs/deps.json';
import { Btn, Code, Eyebrow, H, Panel, Section, Steps, T, usePageWidth, useSiteSheet, type SiteColors } from './chrome';

const EXAMPLES = [
  { id: 'todo', kind: 'Todo app', short: 'todo app', title: 'Your logo, your app', blurb: 'Starts plain grey. Drop your logo and the whole app takes its colours at once; let Claude read it for a sharper brand. Lists, due dates, priorities, tags, steps, Today, Upcoming and stats.' },
  { id: 'shop', kind: 'Shop', short: 'shop', title: 'A store in three brands', blurb: 'Drawn products with galleries, filters, bag, promo code, a demo checkout, orders with tracking and a wishlist. Switch the store brand and everything restyles live.' },
] as const;

/** Opens an example app full screen on this site. */
const openApp = (id: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.search = `?app=${id}`;
};
import type { Theme } from '../runtime/theme';
import { Showcase } from './Showcase';
import { FixIt } from './FixIt';

/** The same small screen in any brand, so only the design differs between previews. */
export const MiniApp = () => {
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState('Work');
  return (
    <>
      <Card>
        <Txt variant="label">Today</Txt>
        <Txt variant="number">4 of 5 done</Txt>
        <ProgressLine value={0.8} />
      </Card>
      <Row gap="inline" style={{ flexWrap: 'wrap' }}>
        {['Work', 'Home'].map((x) => <Chip key={x} label={x} active={chip === x} onPress={() => setChip(x)} />)}
      </Row>
      <Card list>
        <ListRow leading={<IconTile icon="inbox" />} title="Inbox" subtitle="3 tasks" onPress={() => undefined} />
        <ListRow leading={<IconTile icon="cart" />} title="Groceries" subtitle="1 due today" trailing={<Badge value={1} />} onPress={() => undefined} last />
      </Card>
      <Switch label="Reminders" value={on} onChange={setOn} />
      <Button label="Add a task" onPress={() => undefined} />
    </>
  );
};

/** Preview widths, in body-text lines. */
const PREVIEW_EMS = 22;
/** An example card's narrowest width. */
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
  const { measure } = usePageWidth();
  // The preview shows the site's own design: the same seed and sky as the page around it.
  const hero = usePageSpec(seed);

  return (
    <View>
      {/* 1. What it is, in one sentence, with one thing to do. */}
      <Section>
        <View style={[{ gap: sp.section }, wide && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1, gap: sp.gutter }}>
            <Eyebrow>Open source · React Native and Expo</Eyebrow>
            <H level={1}>Your logo in.{'\n'}Your app design out.</H>
            <T role="body" muted style={{ maxWidth: measure }}>
              Give App Genome a brand. It designs the whole app for it: colours, type, layout and the look of every component. Same brand, same app, every time.
            </T>
            <View style={{ flexDirection: 'row', gap: sp.stack, flexWrap: 'wrap' }}>
              <Btn kind="primary" label="Try it" onPress={() => go('#try')} />
              <Btn label="Read the docs" onPress={() => go('docs/introduction')} />
            </View>
          </View>
          <View style={{ alignItems: 'center', gap: sp.inline }}>
            <Themed spec={hero} width={em * PREVIEW_EMS}>
              <MiniApp />
            </Themed>
            <T role="micro" faint>This site is designed by it too. Press Remix at the top.</T>
          </View>
        </View>
      </Section>

      {/* 2. Before and after: a broken screen, one press, the network repairs it. */}
      <Section eyebrow="Before and after" title="One press, a clean app" intro="This screen was made by hand and breaks seven design rules. Press Fix it: each rule moves its tokens, the tokens reach the components that read them, and the screen is drawn again.">
        <FixIt spec={hero} />
      </Section>

      {/* 2. How it works: three steps. */}
      <Section eyebrow="How it works" title="Three steps">
        <Steps
          steps={[
            { title: 'Your brand', body: 'Your logo. An AI model turns it into a small brand file: name, colour and how the brand feels.' },
            { title: 'The engine decides', body: `Layout, colours, type, motion, and which version of each of the ${COMPONENTS.length} components fits. Design rules block anything a designer would reject.` },
            { title: 'Your app', body: 'Same features for every business, each with its own look. Change the brand and the app is designed again.' },
          ]}
        />
      </Section>

      {/* 3. Try it. */}
      <Section eyebrow="Try it" title="Pick a brand, see its app" intro="One todo app, three brands and one empty brand. The phone is the real app, generated in your browser.">
        <View nativeID="try" />
        <Showcase onOpenDocs={go} />
      </Section>

      {/* 4. Why: one table. */}
      <Section eyebrow="Why" title="Not a theme, not a random AI design">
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
      </Section>

      {/* 5. Example apps. */}
      <Section eyebrow="Examples" title="Two full apps built with it">
        <View nativeID="examples" />
        <Row gap="stack" style={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
          {EXAMPLES.map((x) => (
            <Panel key={x.id} style={{ flex: 1, minWidth: em * CARD_EMS }}>
              <Eyebrow>{x.kind}</Eyebrow>
              <H level={3}>{x.title}</H>
              <T muted>{x.blurb}</T>
              <Btn label={`Open the ${x.short}`} onPress={() => openApp(x.id)} />
            </Panel>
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
