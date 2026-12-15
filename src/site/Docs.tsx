import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ComponentPreview } from '../archetypes/previews';
import { COMPONENTS, GENE_GROUPS } from '../engine/components';
import { AiTest, FernTest } from './AiTest';
import { Concepts } from './Concepts';
import { GuidanceBlock } from './Guidance';
import { openReason, PLATFORM_CONVENTIONS, PLATFORM_LABEL, PLATFORM_OPEN, PLATFORM_RULES, PLATFORMS, platformOptions, platformRuleFor, type DesignPlatform } from '../engine/platform';
import { genomeFor, specFor } from '../engine/platform-spec';
import { COMPONENT_DOCS, SETUP } from '../docs/content';
import api from '../docs/api.json';
import deps from '../docs/deps.json';
import { DESIGN_BRAND_PROMPT, SKELETON_DESIGN } from '../library/brand-json';
import { Themed } from './Themed';
import { PageIndex, type PageSection } from '../archetypes/ui/page-index';
import { DataTable, type TableColumn } from '../archetypes/ui/extras';
import { RULEBOOK } from '../rules/registry';
import { CATEGORY_LABEL, CATEGORY_ORDER } from '../rules/types';
import { usePageSpec } from './chrome';
import { SectionsContext } from './chrome';
import { PageIn } from './motion';
import { Block, Bullets, Code, Eyebrow, Link, openUrl, PageTitle, Panel, Pill, PlatformRail, Steps, T, usePageWidth, usePreviewPlatform, useSiteSheet, type SiteColors } from './chrome';
import type { Theme } from '../runtime/theme';
import { EXAMPLES, exampleSpec } from './examples';
import { Variants } from './Variants';

type PropDoc = { name: string; type: string; required: boolean; default?: string; description?: string };
type Api = Record<string, { kind: string; props: PropDoc[]; description?: string; source: string }>;
const API = api as Api;

/** The guide pages, in reading order, in two groups: getting it running, then how the design is made. */
export const GUIDES = [
  { id: 'introduction', label: 'Introduction', group: 'start' },
  { id: 'installation', label: 'Installation', group: 'start' },
  { id: 'generate', label: 'Your brand file', group: 'start' },
  { id: 'provider', label: 'Use it in your app', group: 'start' },
  { id: 'concepts', label: 'Design concepts', group: 'design' },
  { id: 'variants', label: 'Variants', group: 'design' },
  { id: 'theming', label: 'Tokens', group: 'design' },
  { id: 'rules', label: 'Design rules', group: 'design' },
  { id: 'ai-test', label: 'AI test', group: 'proof' },
  { id: 'ai-test-fern', label: 'AI test 2: platforms', group: 'proof' },
] as const;

const GROUP_LABEL = { start: 'Start here', design: 'How the design works', proof: 'Proof' } as const;
const LEVEL_LABEL = { atom: 'Basic components', molecule: 'Combined components', organism: 'Big components' } as const;

const SOURCE = 'https://github.com/gymia-fit/appgenome/blob/main/';

export const Docs = ({ page, go, seed }: { page: string; go: (to: string) => void; seed: number }) => {
  const { s, theme } = useSiteSheet(sheet);
  const order = [...GUIDES.map((g) => g.id as string), ...COMPONENTS.map((c) => c.id)];
  const i = Math.max(0, order.indexOf(page));
  const prev = order[i - 1];
  const next = order[i + 1];
  const title = (id: string) => GUIDES.find((g) => g.id === id)?.label ?? COMPONENTS.find((c) => c.id === id)?.label ?? id;

  // The pages, their sections and the pager are the library's PageIndex, so the site's brand decides
  // how they look and how they fold on a phone (a menu sheet, chips or the index after the page).
  const [sections, setSections] = useState<{ page: string; list: PageSection[] }>({ page, list: [] });
  const report = useCallback(
    (section: PageSection) =>
      setSections((cur) => {
        const list = cur.page === page ? cur.list : [];
        return list.some((x) => x.id === section.id) ? (cur.page === page ? cur : { page, list }) : { page, list: [...list, section] };
      }),
    [page],
  );
  const groups = [
    ...(['start', 'design', 'proof'] as const).map((group) => ({ title: GROUP_LABEL[group], items: GUIDES.filter((g) => g.group === group).map((g) => ({ id: g.id, label: g.label })) })),
    ...(['atom', 'molecule', 'organism'] as const).map((level) => ({ title: LEVEL_LABEL[level], items: COMPONENTS.filter((c) => c.level === level).map((c) => ({ id: c.id, label: c.label })) })),
  ];

  return (
    <View style={s.wrap}>
      <SectionsContext.Provider value={report}>
        <PageIndex
          label="Documentation"
          value={page}
          onChange={(id) => go(`docs/${id}`)}
          groups={groups}
          sections={sections.page === page ? sections.list : []}
          onSection={jumpTo}
          {...(prev ? { prev: { id: prev, label: title(prev) } } : {})}
          {...(next ? { next: { id: next, label: title(next) } } : {})}
        >
          {/* Only the page changes when the index does: it fades in, the columns beside it stay. */}
          <PageIn key={page} gap={theme.ui.space.section}>
          {page === 'introduction' ? <Introduction /> : null}
          {page === 'installation' ? <Installation /> : null}
          {page === 'generate' ? <Generate go={go} /> : null}
          {page === 'provider' ? <Provider /> : null}
          {page === 'concepts' ? <Concepts seed={seed} /> : null}
          {page === 'variants' ? <VariantsGuide seed={seed} /> : null}
          {page === 'theming' ? <Theming /> : null}
          {page === 'rules' ? <Rules /> : null}
          {page === 'ai-test' ? <AiTest /> : null}
          {page === 'ai-test-fern' ? <FernTest /> : null}
          {COMPONENT_DOCS[page] ? <ComponentPage id={page} seed={seed} go={go} /> : null}
          </PageIn>
        </PageIndex>
      </SectionsContext.Provider>
    </View>
  );
};

/** Scrolls the page to a section (its anchor on the web; native has no docs site). */
const jumpTo = (id: string) => {
  if (typeof document === 'undefined') return;
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/* ------------------------------ Start here ------------------------------ */

const Introduction = () => (
  <>
    <PageTitle trail="Start here" title="Introduction" summary="App Genome designs a whole React Native app from a brand. You write the features; it decides how they look." />
    <Block title="How it works">
      <Steps
        steps={[
          { title: 'Describe the brand', body: 'A colour, and ideally how the brand feels, read from its logo.' },
          { title: 'The engine designs', body: 'Colours, type, spacing, shapes, motion, and which version of each component to use.' },
          { title: 'Rules check it', body: 'Contrast, touch sizes and consistency are checked, so a new design is never a broken one.' },
        ]}
      />
    </Block>
    <Block title="What you get">
      <Bullets
        items={[
          `${COMPONENTS.length} components for Expo and the web.`,
          'createBrand(): turns a brand into a design.',
          'AppgenomeProvider: applies it to your app.',
          'useTheme(): every token, for your own components.',
        ]}
      />
    </Block>
    <Block title="Two promises">
      <Bullets items={['Same brand, same design, every time.', 'Change one thing and only what depends on it moves.']} />
    </Block>
  </>
);

const Installation = () => {
  return (
    <>
      <PageTitle trail="Start here" title="Installation" summary="Three steps. The library is not on npm yet, so you copy its source into your project." />
      <Block title="Steps">
        <Steps
          stacked
          steps={[
            { title: 'Copy the code and install what it uses', body: 'The package list is generated from the code, so it is exactly what it needs.', children: <Code title="Terminal" code={SETUP.install(deps)} /> },
            { title: 'Add an alias', body: "So components import from 'appgenome'. Expo reads this for Metro too.", children: <Code title="tsconfig.json" code={SETUP.tsconfig} /> },
            { title: 'Wrap your app', body: 'Create a brand and give it to the provider.', children: <Code title="App.tsx" code={SETUP.provider} /> },
          ]}
        />
      </Block>
      <Block title="Packages it uses">
        <Panel>
          {Object.entries(deps as Record<string, string>).map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T role="caption" mono>{k}</T>
              <T role="caption" mono faint>{v}</T>
            </View>
          ))}
        </Panel>
      </Block>
    </>
  );
};

const Generate = ({ go }: { go: (to: string) => void }) => (
  <>
    <PageTitle trail="Start here" title="Your brand file" summary="One small JSON file describes the brand. An AI model writes it from a logo." />
    <Block title="What is in it" intro="Name, colour, light or dark, eight numbers for how the brand feels. An app with a domain (see defineDomain) adds the kind of business and its features. Nothing else about the app is written by hand." />
    <Block title="Make one">
      <Steps
        stacked
        steps={[
          { title: 'Ask a model', body: 'Attach the logo, paste this prompt. It answers with the JSON only.', children: <Code title="Prompt" code={DESIGN_BRAND_PROMPT} /> },
          { title: 'Save it as brand.json', body: 'Or run this script: it sends the logo, checks the answer and writes the file.', children: <Code title="brand.ts" code={SETUP.aiScript} /> },
          { title: 'Use it', body: 'Pass the file to the provider.', children: <Code title="App.tsx" code={SETUP.fromJson} /> },
        ]}
      />
    </Block>
    <Block title="No brand yet?" intro="Leave it out and you get the skeleton: plain grey, middle values. It looks unfinished on purpose; the structure is already real.">
      <Code title="skeleton brand.json" code={JSON.stringify(SKELETON_DESIGN, null, 2)} />
      <Link label="Try a brand file on the home page →" onPress={() => go('#try')} />
    </Block>
  </>
);

const Provider = () => (
  <>
    <PageTitle trail="Start here" title="Use it in your app" summary="createBrand() makes the design. AppgenomeProvider applies it. Every component inside follows it." />
    <Block title="Wrap your app" intro="Fonts the brand uses load before the first paint.">
      <Code title="App.tsx" code={SETUP.provider} />
    </Block>
    <Block title="Choose some parts yourself" intro="Pin any variant; the engine designs the rest around it. Each component page lists its parts and options.">
      <Code title="App.tsx" code={SETUP.pin} />
    </Block>
    <Block title="Options">
      <PropsTable name="AppgenomeProvider" />
      <PropsTable name="createBrand" />
    </Block>
  </>
);

/* ------------------------- How the design works ------------------------- */

/** A component with several parts, to explain variants on a real example. */
const EXAMPLE_COMPONENT = 'step-indicator';

const VariantsGuide = ({ seed }: { seed: number }) => {
  const site = usePageSpec(seed);
  return (
    <>
      <PageTitle trail="How the design works" title="Variants" summary="Every component comes in several versions. The engine picks one for each brand. You can pin any of them." />
      <Block title="Parts and options" intro="A component is split into parts. Each part has a few options. Here is the step indicator (a pager):">
        <GeneTable id={EXAMPLE_COMPONENT} seed={seed} />
      </Block>
      <Block title="How the engine picks">
        <Steps
          steps={[
            { title: 'The brand points', body: 'A round, calm brand leans to dots that grow; a sharp, busy one to dashes.' },
            { title: 'Rules remove bad mixes', body: 'No round dots on sharp brands. Tabs, the tab bar and the pager mark the selected item the same way.' },
            { title: 'One option per part', body: 'What is left is drawn. Same brand, same pick, every time.' },
          ]}
        />
      </Block>
      <Block title="Pin a variant" intro="Name the component, the part and the option. The rest of the design is chosen again around it, so it still agrees.">
        <Code title="App.tsx" code={SETUP.pin} />
      </Block>
      <PlatformsGuide />
      <Block title="See it" intro="One form, four brands. Only the controls and the motion differ.">
        <Variants site={site} seed={seed} />
      </Block>
    </>
  );
};

const Theming = () => (
  <>
    <PageTitle trail="How the design works" title="Tokens" summary="There is no theme file. Every colour, size and duration is worked out from a few inputs." />
    <Block title="The inputs">
      <Bullets
        items={[
          'Brand colour, and light or dark.',
          'How the brand feels: eight numbers from 0 to 1 (energy, calm, warmth, …).',
          'Optional: type, density, shape, depth, motion, spacing.',
        ]}
      />
    </Block>
    <Block title="Read them in your own components" intro="useTheme() gives colours, type, spacing, corners, shadows and a motion for every kind of movement.">
      <Code title="theme.tsx" code={SETUP.theming} />
    </Block>
  </>
);

const RULES_FILE = `// appgenome.rules.ts
import { defineRules } from 'appgenome';

export default defineRules({
  extends: 'recommended', // or 'strict', 'relaxed'
  rules: {
    'one-primary': { level: 'error', lock: true }, // no screen may switch it off
    'line-length': ['warn', { maxChars: 80 }],
    // An accessibility rule loosened needs a reason:
    contrast: { level: 'warn', reason: 'Brand guide signed off, tracked in DS-12' },
  },
});

// App.tsx
<AppgenomeProvider brand={brand} rules={rules}>…</AppgenomeProvider>

// One part of a screen:
<RuleScope rules={{ 'font-sizes': 'off' }} reason="Type specimen">…</RuleScope>`;

const LEVEL_NAME = { error: 'error', warn: 'warning', info: 'advice' } as const;
const PLACE_NAME = { dom: 'on screen', tree: 'components', genome: 'when generated', static: 'in the source' } as const;

/** Every rule in the rulebook, by category, with why it exists (the overlay links here by id). */
/** About 70 characters of caption text a line (rule line-length). */
const CAPTION_MEASURE_EMS = 34;

const Rules = () => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const { measure } = usePageWidth();
  const groups = CATEGORY_ORDER.map((c) => ({ c, ids: Object.keys(RULEBOOK).filter((id) => RULEBOOK[id]!.category === c) })).filter((g) => g.ids.length);
  return (
    <>
      <PageTitle trail="How the design works" title="Design rules" summary={`${Object.keys(RULEBOOK).length} rules check every design, so a new one is never a broken one.`} />
      <Block title="Where they run">
        <Bullets items={['When a brand is generated.', 'On the screen, while you develop: a pill shows what broke and how to fix it.', 'On your source code.']} />
      </Block>
      <Block title="Change a rule" intro="Your app has the last word. Loosening an accessibility rule needs a reason.">
        <Code title="appgenome.rules.ts" code={RULES_FILE} />
      </Block>
      <Block title="Check a build">
        <Bullets items={['npm run design-check: rendered screens.', 'npm run design-lint: source code.', 'Both fail on errors. Add --strict to fail on warnings too.']} />
      </Block>
      <Block title="All rules">
        {groups.map(({ c, ids }) => (
          <View key={c} style={{ gap: sp.stack }}>
            <Eyebrow>{CATEGORY_LABEL[c]}</Eyebrow>
            {ids.map((id) => {
              const r = RULEBOOK[id]!;
              return (
                <View key={id} nativeID={id} style={{ gap: sp.tight, maxWidth: measure }}>
                  <T bold>{r.title}</T>
                  <T role="caption" faint mono>{`${id} · ${LEVEL_NAME[r.severity]} · ${r.where.map((w) => PLACE_NAME[w]).join(', ')}${r.protected ? ' · needs a reason to loosen' : ''}`}</T>
                  {/* Its own measure at caption size: the body-text one fits about 88 caption characters a line. */}
                  <T role="caption" muted style={{ maxWidth: (theme.type.caption.fontSize ?? 0) * CAPTION_MEASURE_EMS }}>{r.why}</T>
                </View>
              );
            })}
          </View>
        ))}
      </Block>
    </>
  );
};

/* ------------------------------ Components ------------------------------ */

/** What one platform allows for a part, in a few plain words. */
const platformNote = (component: string, gene: string, options: readonly string[], platform: DesignPlatform): string => {
  const all = platformOptions(component, gene, options, platform);
  const native = all.filter((o) => o.status === 'native').map((o) => o.option);
  const never = all.filter((o) => o.status === 'never').map((o) => o.option);
  if (never.length > 0 && native.length > 0 && never.length + native.length === options.length) return `only ${native.join(' or ')}`;
  const prefers = native.length > 0 ? `prefers ${native.join(' or ')}` : 'left to the brand';
  return never.length > 0 ? `${prefers}, never ${never.join(', ')}` : prefers;
};

const NOTE_EMS = 36;

/**
 * A component's parts and their options, one row per part. The option this
 * site's brand picks for the platform shown (the switch at the top) is marked,
 * so Remix and the switch show the pick moving. Under each part: what iOS,
 * Android and the web allow, and the platform rule behind it.
 */
const GeneTable = ({ id, seed }: { id: string; seed: number }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const platform = usePreviewPlatform();
  const def = GENE_GROUPS.find((c) => c.id === id);
  const site = usePageSpec(seed);
  const chosen = useMemo(() => genomeFor(specFor(site, platform))[id] ?? {}, [site, id, platform]);
  if (!def || Object.keys(def.genes).length === 0) return <T role="caption" faint>One version only.</T>;
  return (
    <View style={s.table}>
      <View style={[s.tr, { backgroundColor: C.panelAlt, borderTopWidth: 0 }]}>
        <T role="micro" faint bold style={{ flex: 1 }}>Part</T>
        <T role="micro" faint bold style={{ flex: 3 }}>{`Options (marked: this site on ${PLATFORM_LABEL[platform]})`}</T>
      </View>
      {Object.entries(def.genes).map(([gene, options]) => {
        const rule = platformRuleFor(id, gene);
        const never = new Set(platformOptions(id, gene, options, platform).filter((o) => o.status === 'never').map((o) => o.option));
        return (
          <View key={gene} style={s.tr}>
            <T role="caption" mono style={{ flex: 1 }}>{gene}</T>
            <View style={{ flex: 3, gap: sp.inline }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.tight }}>
                {options.map((o) => (
                  <View key={o} style={[s.option, chosen[gene] === o && (theme.genes.chip?.fill === 'outline' ? { borderColor: C.accent } : { borderColor: 'transparent', backgroundColor: theme.colors.brandContainer }), never.has(o) && { borderStyle: 'dashed' }]}>
                    <T role="caption" mono color={chosen[gene] === o ? C.accent : C.muted} style={never.has(o) ? { textDecorationLine: 'line-through' } : undefined}>{chosen[gene] === o ? `✓ ${o}` : o}</T>
                  </View>
                ))}
              </View>
              {/* About 36 ems at this size keeps a note under 75 characters a line. */}
              <View style={{ gap: sp.hairline, maxWidth: (theme.type.micro.fontSize ?? 0) * NOTE_EMS }}>
                {PLATFORMS.map((p) => (
                  <T key={p} role="micro" bold={p === platform} color={p === platform ? C.text : C.muted}>{`${PLATFORM_LABEL[p]}: ${platformNote(id, gene, options, p)}`}</T>
                ))}
                {rule ? <T role="micro" faint>{rule.title}</T> : <T role="micro" faint>{openReason(id, gene) ?? 'Left to the brand on every platform.'}</T>}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

/**
 * The platform rules, for the platform the switch shows: what it asks of each
 * component, and what follows it while the app runs. Rules that forbid
 * options say "stronger than brand fit".
 */
const PlatformsGuide = () => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const { measure } = usePageWidth();
  const platform = usePreviewPlatform();
  const rules = PLATFORM_RULES.filter((r) => r.native[platform]);
  const strong = rules.filter((r) => r.only?.includes(platform));
  const leans = rules.filter((r) => !r.only?.includes(platform));
  const list = (items: typeof rules) =>
    items.map((r) => (
      <View key={r.id} style={{ gap: sp.hairline, maxWidth: measure }}>
        <T role="caption">{r.title}</T>
        <View style={{ flexDirection: 'row', gap: sp.inline, alignItems: 'center' }}>
          <T role="micro" faint mono>{`${r.component} · ${r.gene}`}</T>
          <Link role="micro" label="Source" onPress={() => openUrl(r.source.split(';')[0]!.trim())} />
        </View>
      </View>
    ));
  return (
    <>
      <Block
        title={`On ${PLATFORM_LABEL[platform]}`}
        intro={`The same brand looks native on iOS, Android and the web. Switch the platform at the top to see the rules change. ${strong.length} rules are stronger than the brand: the brand chooses among what is left. ${Object.keys(PLATFORM_OPEN).length} parts have no platform rule at all, so the brand alone decides them.`}
      >
        <Eyebrow>Always</Eyebrow>
        {list(strong)}
        <Eyebrow>Preferred, if the brand allows it</Eyebrow>
        {list(leans)}
      </Block>
      <Block title="While the app runs">
        <Bullets items={PLATFORM_CONVENTIONS.map((c) => `${PLATFORM_LABEL[c.platform]}: ${c.title}.`)} />
      </Block>
    </>
  );
};

/** A caption line's share of the body line's width, so both run about the same number of characters. */
const CAPTION_MEASURE = 0.85;

const PropsTable = ({ name }: { name: string }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  // The readable measure is set in body ems; a caption is smaller, so its line is narrower in px,
  // and a little more again since small text sets more characters to the em (about 65, not 76).
  const { measure } = usePageWidth();
  const captionMeasure = measure * ((theme.type.caption.fontSize ?? 1) / (theme.type.body.fontSize ?? 1)) * CAPTION_MEASURE;
  const doc = API[name];
  if (!doc) return null;
  return (
    <View style={{ gap: sp.inline }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T role="headline" bold mono>{name}</T>
        <Link role="micro" label="Source" onPress={() => openUrl(`${SOURCE}${doc.source}`)} />
      </View>
      {doc.description ? <T role="caption" muted style={{ maxWidth: captionMeasure }}>{doc.description}</T> : null}
      {doc.props.length === 0 ? (
        <T role="caption" faint>{doc.kind === 'component' ? 'No props.' : 'See the usage above.'}</T>
      ) : (
        // The library's own table: on a phone each prop becomes a small card (its `narrow` gene).
        <DataTable
          label={`${name} props`}
          wrap
          rows={doc.props}
          keyOf={(p) => p.name}
          columns={PROP_COLUMNS}
        />
      )}
    </View>
  );
};

/** Widths in body-text lines: page break point, sidebar, text column, previews. */
const WIDE_EMS = 56;
const PAGE_EMS = 74;
const SIDE_EMS = 14;
const MEASURE_EMS = 54;
/** Previews are a phone's width: a calendar's seven touch-sized days (7 x 44) fit inside any brand's frame and card insets. */
const PREVIEW_EMS = 26;
const BRAND_EMS = PREVIEW_EMS;

const PROP_COLUMNS: readonly TableColumn<PropDoc>[] = [
  { key: 'name', label: 'Prop', mono: true, value: (p) => `${p.name}${p.required ? '' : '?'}` },
  { key: 'type', label: 'Type', mono: true, weight: 1.6, value: (p) => p.type },
  { key: 'default', label: 'Default', mono: true, value: (p) => p.default ?? '–' },
  { key: 'description', label: 'Description', weight: 2.4, value: (p) => p.description ?? (p.required ? 'Required.' : '') },
];

/**
 * One component: what it is, what it looks like, its parts (variants), how to
 * use it, its props and how it reads to a screen reader. Same order on every page.
 */
const ComponentPage = ({ id, seed, go }: { id: string; seed: number; go: (to: string) => void }) => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const em = theme.type.body.fontSize ?? 0;
  const def = COMPONENTS.find((c) => c.id === id)!;
  const doc = COMPONENT_DOCS[id]!;
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const { width } = useWindowDimensions();
  const roomy = width >= em * WIDE_EMS;
  const [replay, setReplay] = useState(0);
  // The preview shows the site's own design: the same seed and sky as the page around it.
  const brand = usePageSpec(seed);
  const brands = useMemo(() => EXAMPLES.map((e) => ({ spec: exampleSpec(e), logo: e.logo })), []);
  return (
    <>
      <PageTitle trail={`Components · ${LEVEL_LABEL[def.level]}`} title={def.label} summary={doc.summary} />

      <View style={{ gap: sp.stack }}>
        <View style={{ flexDirection: 'row', gap: sp.inline }}>
          <Pill label="Preview" active={tab === 'preview'} onPress={() => setTab('preview')} />
          <Pill label="Code" active={tab === 'code'} onPress={() => setTab('code')} />
          {tab === 'preview' ? <Pill label="Replay motion" onPress={() => setReplay((r) => r + 1)} /> : null}
        </View>
        {tab === 'preview' ? (
          // On a phone the platform switch sits above the preview, so the component gets the whole width.
          // and the preview bleeds to the screen's edges: a phone screen inside a phone page gets a real phone's width.
          <Panel style={[{ flexDirection: roomy ? 'row' : 'column', alignItems: roomy ? 'flex-start' : 'stretch', gap: sp.stack }, roomy ? null : { marginHorizontal: -sp.gutter, paddingHorizontal: 0, borderRadius: 0, borderLeftWidth: 0, borderRightWidth: 0 }]}>
            <View style={roomy ? null : { paddingHorizontal: sp.gutter }}>
              <PlatformRail row={!roomy} />
            </View>
            <View style={{ flex: roomy ? 1 : undefined, alignItems: 'center', paddingVertical: roomy ? sp.section : 0, minWidth: 0 }}>
            <Themed spec={brand} width={roomy ? em * PREVIEW_EMS : width}>
              <View key={replay} style={{ gap: sp.stack }}>
                <ComponentPreview id={id} />
              </View>
            </Themed>
            </View>
          </Panel>
        ) : (
          <Code title="Example.tsx" code={doc.usage} />
        )}
      </View>

      <Block title="Variants" intro="You don't pick these in code: the brand does. Press Remix at the top to see the pick move, or pin one (Use it in your app).">
        <GeneTable id={id} seed={seed} />
        <T role="caption" bold>In three brands</T>
        <ScrollView horizontal contentContainerStyle={{ gap: sp.stack }}>
          {brands.map((b) => (
            <View key={b.spec.brand.id} style={{ gap: sp.inline }}>
              <Themed spec={b.spec} width={em * BRAND_EMS} logo={b.logo}>
                <ComponentPreview id={id} />
              </Themed>
              <T role="micro" faint>{b.spec.brand.name}</T>
            </View>
          ))}
        </ScrollView>
      </Block>

      <Block title="Use it">
        <Code title="Example.tsx" code={doc.usage} />
      </Block>

      <GuidanceBlock id={id} onOpen={(page) => go(`docs/${page}`)} />

      <Block title="Props">{doc.exports.map((e) => <PropsTable key={e} name={e} />)}</Block>

      <Block title="Accessibility" intro={doc.a11y} />
    </>
  );
};

const sheet = (C: SiteColors, t: Theme) =>
  StyleSheet.create({
    wrap: { width: '100%', maxWidth: (t.type.body.fontSize ?? 0) * PAGE_EMS, alignSelf: 'center', paddingHorizontal: t.ui.space.gutter, paddingVertical: t.ui.space.section, gap: t.ui.space.section },
    pager: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: t.system.border.width, borderTopColor: C.border, paddingTop: t.ui.space.inset },
    table: { borderWidth: t.system.border.width, borderColor: C.border, borderRadius: t.shape.field, overflow: 'hidden' },
    tr: { flexDirection: 'row', gap: t.ui.space.stack, paddingHorizontal: t.ui.space.stack, paddingVertical: t.ui.space.inline, borderTopWidth: t.system.border.width, borderTopColor: C.border },
    option: { borderWidth: t.system.border.width, borderColor: C.border, borderRadius: t.shape.chip, paddingHorizontal: t.ui.space.inline, paddingVertical: t.ui.space.hairline },
  });
