import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Dices, Dna, Palette, RefreshCw } from 'lucide-react-native';
import { APPS } from '../apps';
import { Badge, Switch } from '../archetypes/ui/controls';
import { IconTile, ListRow } from '../archetypes/ui/kit';
import { Button, Card, Chip, ProgressLine, Row, Txt } from '../archetypes/ui/primitives';
import { COMPONENTS } from '../engine/components';
import type { AppSpec } from '../engine/spec';
import { shuffleLibrary, withKnobs } from '../library/engine';
import { Themed } from './Themed';
import { COMPONENT_DOCS, SETUP } from '../docs/content';
import deps from '../docs/deps.json';
import { Btn, C, Code, Eyebrow, H, Link, Panel, Section, T } from './chrome';
import { SHOWCASE, Showcase } from './Showcase';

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

const SWAP_COLOURS = ['#e4572e', '#2563eb', '#16a34a'] as const;
const PREVIEW_W = 300;

type Mark = 'yes' | 'no' | 'some';
const COMPARE: { row: string; swap: Mark; ai: Mark; dna: Mark }[] = [
  { row: 'Same input gives the same app, every time', swap: 'yes', ai: 'no', dna: 'yes' },
  { row: 'Looks like the brand, not only its colour', swap: 'no', ai: 'some', dna: 'yes' },
  { row: 'Each customer gets a different app', swap: 'no', ai: 'yes', dna: 'yes' },
  { row: 'Contrast, touch targets and consistency guaranteed', swap: 'yes', ai: 'no', dna: 'yes' },
  { row: 'Change one thing without redoing the rest', swap: 'yes', ai: 'no', dna: 'yes' },
  { row: 'Thousands of apps, no designer per app', swap: 'yes', ai: 'some', dna: 'yes' },
];
const MARK: Readonly<Record<Mark, { text: string; color: string }>> = { yes: { text: 'Yes', color: C.ok }, no: { text: 'No', color: C.bad }, some: { text: 'Partly', color: C.warn } };

export const Landing = ({ go, seed, onShuffle }: { go: (to: string) => void; seed: number; onShuffle: () => void }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const hero = useMemo(() => shuffleLibrary(seed), [seed]);
  const base = APPS['corner-gym']!.spec;
  const swaps = useMemo(() => SWAP_COLOURS.map((primary) => ({ ...withKnobs(base, { primary }), components: base.components })), [base]);
  const dna: AppSpec[] = SHOWCASE.map((id) => APPS[id]!.spec);

  return (
    <View>
      {/* Hero */}
      <Section>
        <View style={[{ gap: 40 }, wide && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1, gap: 20 }}>
            <Eyebrow>React Native UI library · open source · MIT</Eyebrow>
            <H level={1}>Your brand in.{'\n'}A whole app design out.</H>
            <T size={19} muted>
              {`${COMPONENTS.length} components for React Native and Expo whose tokens, variants and motion are derived from a brand, not picked from a theme. Same brand, same design, every time. Different brands get genuinely different apps.`}
            </T>
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
              <Btn kind="primary" label="Get started" onPress={() => go('docs/introduction')} />
              <Btn label="See three generated apps" onPress={() => go('#showcase')} />
            </View>
            <Code title="Terminal" code="npx degit gymia-fit/appgenome/src src/appgenome" />
          </View>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <Themed spec={hero} width={PREVIEW_W + 40}>
              <MiniApp />
            </Themed>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Btn kind="ghost" label="Shuffle the brand" onPress={onShuffle} />
              <T size={12} faint mono>{`seed ${seed}`}</T>
            </View>
          </View>
        </View>
      </Section>

      {/* Three ways */}
      <Section eyebrow="The problem" title="Three ways to give every customer their own app" intro="A gym chain, a franchise or a platform with thousands of tenants wants each one to feel like its own brand. Today there are two ways to do it, and both fail in a different direction.">
        <View style={[{ gap: 16 }, wide && { flexDirection: 'row', alignItems: 'stretch' }]}>
          <Way icon={<Palette color={C.muted} size={22} />} title="Swap the colour" body="White label: one app, the logo and accent changed per customer. Predictable and safe, but every customer gets the same app: same layout, same components, same feel.">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {swaps.map((sp, i) => (
                <Themed key={i} spec={sp} width={92}>
                  <Button label="Start" onPress={() => undefined} />
                  <ProgressLine value={0.6} />
                </Themed>
              ))}
            </View>
            <T size={13} faint>The same app three times. Only the accent moved.</T>
          </Way>
          <Way icon={<Dices color={C.muted} size={22} />} title="Generate it with AI" body="Ask a model for a design. Every run gives something new, so you retry until one looks right, and nothing in it is tied to the brand: run it again next month and the app drifts.">
            <View style={{ gap: 6 }}>
              {['Run 1: close, but the font is off-brand', 'Run 2: new layout, contrast fails', 'Run 3: different again'].map((x, i) => (
                <View key={x} style={s.attempt}>
                  <RefreshCw color={C.faint} size={14} />
                  <T size={13} muted style={{ flex: 1 }}>{x}</T>
                  <T size={12} faint mono>{`#${i + 1}`}</T>
                </View>
              ))}
            </View>
            <T size={13} faint>Uncertain by design: the result is a sample, not the brand.</T>
          </Way>
          <Way highlight icon={<Dna color={C.accent} size={22} />} title="Grow it from brand DNA" body="appgenome measures the brand (colour, style from logo and photo) and derives every token, component variant, motion and the app structure from it, inside rules that cannot be broken. Deterministic, and different per brand.">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {dna.map((sp) => (
                <Themed key={sp.brand.id} spec={sp} width={92} logo={APPS[sp.brand.id]?.logo} photo={APPS[sp.brand.id]?.photo}>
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
            {['Colour swap', 'AI generated', 'appgenome'].map((h) => <T key={h} size={13} bold style={s.td}>{h}</T>)}
          </View>
          {COMPARE.map((r) => (
            <View key={r.row} style={s.tr}>
              <T size={14} muted style={s.th}>{r.row}</T>
              {([r.swap, r.ai, r.dna] as Mark[]).map((m, i) => <T key={i} size={14} bold color={MARK[m].color} style={s.td}>{MARK[m].text}</T>)}
            </View>
          ))}
        </Panel>
      </Section>

      {/* Showcase */}
      <Section eyebrow="Showcase" title="Brand JSON in, app out" intro="Each brand is one JSON object an AI model wrote from a logo and a photo. The engine turns it into the app in your browser: edit the JSON and the app is decided again. Empty JSON gives the grey skeleton. The business logic underneath is the same for all of them.">
        <View nativeID="showcase" />
        <Showcase onOpenDocs={go} />
      </Section>

      {/* Components index */}
      <Section eyebrow="Components" title={`${COMPONENTS.length} components, one brand`} intro="Atoms, molecules and organisms, each documented with live previews, usage and generated prop tables.">
        {(['atom', 'molecule', 'organism'] as const).map((level) => (
          <View key={level} style={{ gap: 10 }}>
            <T size={13} faint bold style={{ letterSpacing: 1.2, textTransform: 'uppercase' }}>{`${level}s`}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
        <View style={[{ gap: 16 }, wide && { flexDirection: 'row' }]}>
          <View style={{ flex: 1, gap: 12 }}>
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

const Way = ({ icon, title, body, children, highlight }: { icon: ReactNode; title: string; body: string; children: ReactNode; highlight?: boolean }) => (
  <Panel style={[{ flex: 1, gap: 14 }, highlight && { borderColor: C.accent }]}>
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      {icon}
      <T size={19} bold>{title}</T>
    </View>
    <T size={14} muted>{body}</T>
    <View style={{ flex: 1 }} />
    {children}
  </Panel>
);

const s = StyleSheet.create({
  attempt: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.border, borderStyle: 'dashed', borderRadius: 8, padding: 8 },
  tr: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' },
  th: { flex: 2.2 },
  td: { flex: 1, textAlign: 'center' },
  index: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
});
