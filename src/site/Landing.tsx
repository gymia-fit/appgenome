import { useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Dices, Dna, Palette, RefreshCw } from 'lucide-react-native';
import { APPS } from '../apps';
import { Badge, Switch } from '../archetypes/ui/controls';
import { IconTile, ListRow } from '../archetypes/ui/kit';
import { Button, Card, Chip, ProgressLine, Row, Txt } from '../archetypes/ui/primitives';
import { COMPONENTS } from '../engine/components';
import type { AppSpec } from '../engine/spec';
import { withKnobs } from '../library/engine';
import { Themed } from './Themed';
import { useSiteAmbient } from './ambient';
import { ambientise } from '../engine/ambient';
import { siteSpecFor } from './chrome';
import { COMPONENT_DOCS, SETUP } from '../docs/content';
import deps from '../docs/deps.json';
import { Btn, Code, Eyebrow, H, Link, Panel, Section, T, useSiteSheet, type SiteColors } from './chrome';

const EXAMPLES = [
  { id: 'todo', kind: 'Todo app', short: 'todo app', title: 'Your logo, your app', blurb: 'Starts plain grey. Drop your logo and the whole app takes its colours at once; let Claude read it for a sharper brand. Lists, due dates, priorities, tags, steps, Today, Upcoming and stats.' },
  { id: 'shop', kind: 'Shop', short: 'shop', title: 'A store in three brands', blurb: 'Drawn products with galleries, filters, bag, promo code, a demo checkout, orders with tracking and a wishlist. Switch the store brand and everything restyles live.' },
] as const;

/** Opens an example app full screen on this site. */
const openApp = (id: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.search = `?app=${id}`;
};
import type { Theme } from '../runtime/theme';
import { SHOWCASE, Showcase } from './Showcase';
import { Variants } from './Variants';

/** The same small screen in any brand, so only the design differs between previews. */
export const MiniApp = () => {
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState('Strength');
  return (
    <>
      <Card>
        <Txt variant="label">This week</Txt>
        <Txt variant="number">4 of 5</Txt>
        <ProgressLine value={0.8} />
      </Card>
      <Row gap="inline" style={{ flexWrap: 'wrap' }}>
        {['Strength', 'Mobility'].map((x) => <Chip key={x} label={x} active={chip === x} onPress={() => setChip(x)} />)}
      </Row>
      <Card list>
        <ListRow leading={<IconTile icon="classes" />} title="Classes" subtitle="3 this week" onPress={() => undefined} />
        <ListRow leading={<IconTile icon="coach" />} title="Coach" subtitle="1 new message" trailing={<Badge value={1} />} onPress={() => undefined} last />
      </Card>
      <Switch label="Reminders" value={on} onChange={setOn} />
      <Button label="Start workout" onPress={() => undefined} />
    </>
  );
};

/** The colour-swap demo reuses the showcase brands' own colours on one app. */
const SWAP_COLOURS = SHOWCASE.map((id) => APPS[id]!.spec.brand.primary);
/** Preview widths, in body-text lines. */
const PREVIEW_EMS = 22;
const THUMB_EMS = 6;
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

export const Landing = ({ go, seed, onShuffle }: { go: (to: string) => void; seed: number; onShuffle: () => void }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const em = theme.type.body.fontSize ?? 0;
  const { width } = useWindowDimensions();
  const wide = width >= em * WIDE_EMS;
  const sp = theme.ui.space;
  const { ambient } = useSiteAmbient();
  // The preview shows the site's own design: the same seed and sky as the page around it.
  const hero = useMemo(() => ambientise(siteSpecFor(seed), ambient), [seed, ambient]);
  const base = APPS['corner-gym']!.spec;
  const swaps = useMemo(() => SWAP_COLOURS.map((primary) => ({ ...withKnobs(base, { primary }), components: base.components })), [base]);
  const dna: AppSpec[] = SHOWCASE.map((id) => APPS[id]!.spec);

  return (
    <View>
      {/* Hero */}
      <Section>
        <View style={[{ gap: sp.section }, wide && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1, gap: sp.gutter }}>
            <Eyebrow>React Native UI library · open source · MIT</Eyebrow>
            <H level={1}>Your brand in.{'\n'}A whole app design out.</H>
            <T size={19} muted>
              {`${COMPONENTS.length} components for React Native and Expo whose tokens, variants and motion are derived from a brand, not picked from a theme. Same brand, same design, every time. Different brands get genuinely different apps.`}
            </T>
            <View style={{ flexDirection: 'row', gap: sp.stack, flexWrap: 'wrap' }}>
              <Btn kind="primary" label="Get started" onPress={() => go('docs/introduction')} />
              <Btn label="See three generated apps" onPress={() => go('#showcase')} />
            </View>
            <Code title="Terminal" code="npx degit gymia-fit/appgenome/src src/appgenome" />
          </View>
          <View style={{ alignItems: 'center', gap: sp.stack }}>
            <Themed spec={hero} width={em * PREVIEW_EMS}>
              <MiniApp />
            </Themed>
            <View style={{ flexDirection: 'row', gap: sp.stack, alignItems: 'center' }}>
              <Btn kind="ghost" label="Shuffle the site design" onPress={onShuffle} />
              <T size={12} faint mono>{`seed ${seed}`}</T>
            </View>
          </View>
        </View>
      </Section>

      {/* Three ways */}
      <Section eyebrow="The problem" title="Three ways to give every customer their own app" intro="A gym chain, a franchise or a platform with thousands of tenants wants each one to feel like its own brand. Today there are two ways to do it, and both fail in a different direction.">
        <View style={[{ gap: sp.inset }, wide && { flexDirection: 'row', alignItems: 'stretch' }]}>
          <Way icon={<Palette color={C.muted} size={theme.ui.icon.md} />} title="Swap the colour" body="White label: one app, the logo and accent changed per customer. Predictable and safe, but every customer gets the same app: same layout, same components, same feel.">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {swaps.map((sw, i) => (
                <Themed key={i} spec={sw} width={em * THUMB_EMS}>
                  <Button label="Start" onPress={() => undefined} />
                  <ProgressLine value={0.6} />
                </Themed>
              ))}
            </View>
            <T size={13} faint>The same app three times. Only the accent moved.</T>
          </Way>
          <Way icon={<Dices color={C.muted} size={theme.ui.icon.md} />} title="Generate it with AI" body="Ask a model for a design. Every run gives something new, so you retry until one looks right, and nothing in it is tied to the brand: run it again next month and the app drifts.">
            <View style={{ gap: sp.inline }}>
              {['Run 1: close, but the font is off-brand', 'Run 2: new layout, contrast fails', 'Run 3: different again'].map((x, i) => (
                <View key={x} style={s.attempt}>
                  <RefreshCw color={C.faint} size={theme.ui.icon.sm} />
                  <T size={13} muted style={{ flex: 1 }}>{x}</T>
                  <T size={12} faint mono>{`#${i + 1}`}</T>
                </View>
              ))}
            </View>
            <T size={13} faint>Uncertain by design: the result is a sample, not the brand.</T>
          </Way>
          <Way highlight icon={<Dna color={C.accent} size={theme.ui.icon.md} />} title="Grow it from brand DNA" body="App Genome measures the brand (colour, style from logo and photo) and derives every token, component variant, motion and the app structure from it, inside rules that cannot be broken. Deterministic, and different per brand.">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {dna.map((sp) => (
                <Themed key={sp.brand.id} spec={sp} width={em * THUMB_EMS} logo={APPS[sp.brand.id]?.logo} photo={APPS[sp.brand.id]?.photo}>
                  <Button label="Start" onPress={() => undefined} />
                  <ProgressLine value={0.6} />
                </Themed>
              ))}
            </View>
            <T size={13} faint>Three brands, three designs. Same input always gives the same one.</T>
          </Way>
        </View>
        <Panel style={{ padding: 0, gap: 0 }}>
          <View style={[s.tr, { borderTopWidth: 0 }]}>
            <T size={13} faint bold style={s.th}> </T>
            {['Colour swap', 'AI generated', 'App Genome'].map((h) => <T key={h} size={13} bold style={s.td}>{h}</T>)}
          </View>
          {COMPARE.map((r) => (
            <View key={r.row} style={s.tr}>
              <T size={14} muted style={s.th}>{r.row}</T>
              {([r.swap, r.ai, r.dna] as Mark[]).map((m, i) => <T key={i} size={14} bold color={MARK[m].color(C)} style={s.td}>{MARK[m].text}</T>)}
            </View>
          ))}
        </Panel>
      </Section>

      {/* Showcase */}
      <Section eyebrow="Showcase" title="Brand JSON in, app out" intro="Each brand is one JSON object an AI model wrote from a logo and a photo. The engine turns it into the app in your browser: edit the JSON and the app is decided again. Empty JSON gives the grey skeleton. The business logic underneath is the same for all of them.">
        <View nativeID="showcase" />
        <Showcase onOpenDocs={go} />
      </Section>

      {/* Example apps built on the public API */}
      <Section eyebrow="Examples" title="Two full apps on the library" intro="Built only on the public API, to find where it falls short. Open one and give it your own logo.">
        <View nativeID="examples" />
        <Row gap="stack" style={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
          {EXAMPLES.map((x) => (
            <Panel key={x.id} style={{ flex: 1, minWidth: 280 }}>
              <Eyebrow>{x.kind}</Eyebrow>
              <H level={3}>{x.title}</H>
              <T muted>{x.blurb}</T>
              <Btn label={`Open the ${x.short}`} onPress={() => openApp(x.id)} />
            </Panel>
          ))}
        </Row>
      </Section>

      {/* Generated controls and motion */}
      <Section
        eyebrow="Controls and motion"
        title="Same question, different control"
        intro="Apps ask business questions, not for a switch. Each brand's genome picks how it asks (switch, checkbox or chip; segments, radio rows, chips or a menu; stepper or slider) and how everything moves (rise, drop, scale, fade or unfold; shrink, dim or sink; settle, pop, lift). Rules rule out the wrong ones: a setting that acts at once is never a checkbox, eight options are never segments, sharp brands never bounce."
      >
        <Variants site={hero} seed={seed} />
      </Section>

      {/* Components index */}
      <Section eyebrow="Components" title={`${COMPONENTS.length} components, one brand`} intro="Atoms, molecules and organisms, each documented with live previews, usage and generated prop tables.">
        {(['atom', 'molecule', 'organism'] as const).map((level) => (
          <View key={level} style={{ gap: sp.stack }}>
            <Eyebrow>{`${level}s`}</Eyebrow>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.inline }}>
              {COMPONENTS.filter((c) => c.level === level).map((c) => (
                <View key={c.id} style={s.index}>
                  <Link label={c.label} onPress={() => go(`docs/${c.id}`)} />
                  <T size={12} faint mono>{COMPONENT_DOCS[c.id]?.exports.join(', ')}</T>
                </View>
              ))}
            </View>
          </View>
        ))}
      </Section>

      {/* Quick start */}
      <Section eyebrow="Quick start" title="In your Expo app in two minutes" intro="No npm package yet: copy the source into your project, install what it uses, point an import alias at it.">
        <View style={[{ gap: sp.inset }, wide && { flexDirection: 'row' }]}>
          <View style={{ flex: 1, gap: sp.stack }}>
            <Code title="Terminal" code={SETUP.install(deps)} />
            <Code title="tsconfig.json (Expo reads it for Metro too)" code={SETUP.tsconfig} />
          </View>
          <View style={{ flex: 1 }}>
            <Code title="App.tsx" code={SETUP.provider} />
          </View>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Btn label="Read the docs" onPress={() => go('docs/installation')} />
        </View>
      </Section>
    </View>
  );
};

const Way = ({ icon, title, body, children, highlight }: { icon: ReactNode; title: string; body: string; children: ReactNode; highlight?: boolean }) => {
  const { C, theme } = useSiteSheet(sheet);
  return (
  <Panel style={[{ flex: 1, gap: theme.ui.space.stack }, highlight && { borderColor: C.accent, borderWidth: theme.system.border.width }]}>
    <View style={{ flexDirection: 'row', gap: theme.ui.space.stack, alignItems: 'center' }}>
      {icon}
      <T size={19} bold>{title}</T>
    </View>
    <T size={14} muted>{body}</T>
    <View style={{ flex: 1 }} />
    {children}
  </Panel>
  );
};

/** The comparison table: the question column is this many times an answer column. */
const QUESTION_SPAN = 2.2;

const sheet = (C: SiteColors, t: Theme) => {
  const line = t.system.border.width;
  const sp = t.ui.space;
  return StyleSheet.create({
    attempt: { flexDirection: 'row', alignItems: 'center', gap: sp.inline, borderWidth: line, borderColor: C.border, borderStyle: 'dashed', borderRadius: t.shape.field, padding: sp.inline },
    tr: { flexDirection: 'row', borderTopWidth: line, borderTopColor: C.border, paddingHorizontal: sp.gutter, paddingVertical: sp.stack, alignItems: 'center' },
    th: { flex: QUESTION_SPAN },
    td: { flex: 1, textAlign: 'center' },
    index: { backgroundColor: C.panel, borderWidth: line, borderColor: C.border, borderRadius: t.shape.field, paddingHorizontal: sp.stack, paddingVertical: sp.inline, gap: sp.hairline },
  });
};
