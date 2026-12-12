import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { APPS } from '../apps';
import { ComponentPreview } from '../archetypes/previews';
import { COMPONENTS, completeGenome } from '../engine/components';
import { COMPONENT_DOCS, SETUP } from '../docs/content';
import api from '../docs/api.json';
import deps from '../docs/deps.json';
import { BRAND_PROMPT, SKELETON_JSON } from '../library/brand-json';
import { Themed } from './Themed';
import { RULEBOOK } from '../rules/registry';
import { CATEGORY_LABEL, CATEGORY_ORDER } from '../rules/types';
import { useSiteAmbient } from './ambient';
import { ambientise } from '../engine/ambient';
import { siteSpecFor } from './chrome';
import { Code, Eyebrow, H, Link, openUrl, Panel, Pill, T, usePageWidth, useSiteSheet, type SiteColors } from './chrome';
import type { Theme } from '../runtime/theme';
import { SHOWCASE } from './Showcase';

type PropDoc = { name: string; type: string; required: boolean; default?: string; description?: string };
type Api = Record<string, { kind: string; props: PropDoc[]; description?: string; source: string }>;
const API = api as Api;

export const GUIDES = [
  { id: 'introduction', label: 'Introduction' },
  { id: 'installation', label: 'Installation' },
  { id: 'generate', label: 'Generate with AI' },
  { id: 'provider', label: 'Provider' },
  { id: 'theming', label: 'Theming and tokens' },
  { id: 'rules', label: 'Design rules' },
] as const;

const SOURCE = 'https://github.com/gymia-fit/appgenome/blob/main/';

export const Docs = ({ page, go, seed }: { page: string; go: (to: string) => void; seed: number }) => {
  const { theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const { width } = useWindowDimensions();
  const em = theme.type.body.fontSize ?? 0;
  const wide = width >= em * WIDE_EMS;
  const order = [...GUIDES.map((g) => g.id), ...COMPONENTS.map((c) => c.id)];
  const i = Math.max(0, order.indexOf(page));
  const prev = order[i - 1];
  const next = order[i + 1];
  const title = (id: string) => GUIDES.find((g) => g.id === id)?.label ?? COMPONENTS.find((c) => c.id === id)?.label ?? id;

  const nav = (
    <View style={[s.side, wide && { width: em * SIDE_EMS }]}>
      <Group title="Getting started">
        {GUIDES.map((g) => <Link key={g.id} label={g.label} active={page === g.id} onPress={() => go(`docs/${g.id}`)} />)}
      </Group>
      {(['atom', 'molecule', 'organism'] as const).map((level) => (
        <Group key={level} title={`${level}s`}>
          {COMPONENTS.filter((c) => c.level === level).map((c) => <Link key={c.id} label={c.label} active={page === c.id} onPress={() => go(`docs/${c.id}`)} />)}
        </Group>
      ))}
    </View>
  );

  return (
    <View style={[s.wrap, wide && { flexDirection: 'row' }]}>
      {wide ? <View style={{ width: em * SIDE_EMS, flexGrow: 0, flexShrink: 0 }}>{nav}</View> : null}
      <View style={{ flex: 1, gap: sp.section, minWidth: 0, maxWidth: em * MEASURE_EMS }}>
        {page === 'introduction' ? <Introduction go={go} /> : null}
        {page === 'installation' ? <Installation /> : null}
        {page === 'generate' ? <Generate go={go} /> : null}
        {page === 'provider' ? <Provider /> : null}
        {page === 'theming' ? <Theming /> : null}
        {page === 'rules' ? <Rules /> : null}
        {COMPONENT_DOCS[page] ? <ComponentPage id={page} seed={seed} /> : null}
        <View style={s.pager}>
          {prev ? <Link label={`← ${title(prev)}`} onPress={() => go(`docs/${prev}`)} /> : <View />}
          {next ? <Link label={`${title(next)} →`} onPress={() => go(`docs/${next}`)} /> : <View />}
        </View>
        {!wide ? nav : null}
      </View>
    </View>
  );
};

const Group = ({ title, children }: { title: string; children: ReactNode }) => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  return (
  <View style={{ gap: sp.inline }}>
    <Eyebrow>{title}</Eyebrow>
    {/* Each link is a full touch target already: no extra gap between them. */}
    <View>{children}</View>
  </View>
  );
};

/** Body copy, at a readable line length (rule line-length). */
const Prose = ({ children }: { children: ReactNode }) => {
  const { measure } = usePageWidth();
  return (
    <T size={16} muted style={{ maxWidth: measure }}>
      {children}
    </T>
  );
};

const Introduction = ({ go }: { go: (to: string) => void }) => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const { measure } = usePageWidth();
  // The same number of characters a line at the caption size.
  const small = (theme.type.caption.fontSize ?? 1) / (theme.type.body.fontSize ?? 1);
  return (
  <>
    <H>Introduction</H>
    <Prose>appgenome UI is a set of React Native components (Expo and web through react-native-web) that take their whole design from a brand. You give it a colour, and ideally a style measured from a logo and photo; it derives the palette, type scale, spacing, shapes, which variant of each component to use, and how everything moves.</Prose>
    <Prose>Two things make it different from a theme: every value is derived from the brand inside published design rules (contrast, touch targets, proportions, motion), so a design can be new without being broken; and it is deterministic, so the same brand always gets the same design, and a change to one input moves everything related to it, nothing else.</Prose>
    <Panel>
      <T bold>What you get</T>
      <T size={14} muted style={{ maxWidth: measure * small }}>{`${COMPONENTS.length} components (atoms, molecules, organisms) · createBrand() to derive a design · AppgenomeProvider to apply it · useTheme() to read every token in your own components.`}</T>
    </Panel>
    <View style={{ flexDirection: 'row', gap: sp.inset }}>
      <Link label="Installation →" onPress={() => go('docs/installation')} />
    </View>
  </>
  );
};

const Installation = () => (
  <>
    <H>Installation</H>
    <Prose>The library is not on npm yet. Copy its source into your project (like shadcn/ui or gluestack), then install the packages it imports. The list below is generated from the library’s import graph, so it is exactly what it needs.</Prose>
    <Code title="Terminal" code={SETUP.install(deps)} />
    <Prose>Add an import alias so components import from 'appgenome'. Expo reads tsconfig paths for Metro too, so this one file is enough.</Prose>
    <Code title="tsconfig.json" code={SETUP.tsconfig} />
    <Panel>
      <T bold>Packages it uses</T>
      {Object.entries(deps as Record<string, string>).map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T size={13} mono>{k}</T>
          <T size={13} mono faint>{v}</T>
        </View>
      ))}
    </Panel>
  </>
);

const Generate = ({ go }: { go: (to: string) => void }) => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  return (
  <>
    <H>Generate with AI</H>
    <Prose>A brand is one small JSON object: name, colour, light or dark, eight style numbers, the kind of gym and which features it offers. Nothing else about the app is written by hand. The engine reads the JSON and decides navigation, screens, type, tokens, component variants and motion; the business logic (members, workouts, classes, bookings) is shared and never changes per brand.</Prose>
    <H level={3}>1 · Ask a model for the JSON</H>
    <Prose>Attach the business's logo and one photo of the place to any model that reads images (Claude, or another), then paste this prompt. It answers with the JSON only.</Prose>
    <Code title="Prompt" code={BRAND_PROMPT} />
    <Prose>Or run it as a script: it sends both images with the prompt, checks the answer against the schema and writes brand.json.</Prose>
    <Code title="brand.ts" code={SETUP.aiScript} />
    <H level={3}>2 · Paste it</H>
    <Prose>To try it: paste the JSON into the editor on the home page; the app is generated in your browser and a bad field is named under the editor. In your project: save it as brand.json and pass it to the provider.</Prose>
    <Code title="App.tsx" code={SETUP.fromJson} />
    <H level={3}>No brand yet: the skeleton</H>
    <Prose>Leave the brand out (or the editor empty) and you get the skeleton: neutral grey, middle values on every style number, every feature on. It is meant to look unfinished, so nobody mistakes it for a design, while the structure and logic are already real.</Prose>
    <Code title="skeleton brand.json" code={`${JSON.stringify(SKELETON_JSON, null, 2)}`} />
    <View style={{ flexDirection: 'row', gap: sp.inset }}>
      <Link label="Try it on the home page →" onPress={() => go('')} />
      <Link label="Provider →" onPress={() => go('docs/provider')} />
    </View>
  </>
  );
};

const Provider = () => (
  <>
    <H>Provider</H>
    <Prose>createBrand() turns a brand into a design. Wrap your app in AppgenomeProvider with it; every component below reads from it. Fonts the brand uses load before the first paint (with a timeout, after which fallbacks render and swap in).</Prose>
    <Code title="App.tsx" code={SETUP.provider} />
    <PropsTable name="AppgenomeProvider" />
    <PropsTable name="createBrand" />
  </>
);

const Theming = () => {
  return (
  <>
    <H>Theming and tokens</H>
    <Prose>There is no theme file to edit. A design comes from a few inputs: brand colour, light or dark, a style vector (measured from a logo and photo with the genome tool), and optional overrides for type pairing, density, shape, depth, type scale, motion and spacing scale. Every token is derived from those, and so is which variant each component uses.</Prose>
    <Code title="theme.tsx" code={SETUP.theming} />
    <Prose>Use useTheme() to build your own components from the same tokens: colors, type roles, the spacing ladder, radii, elevation, and a motion role for every kind of movement (press, enter, expand, overlay…) whose duration follows how far it travels.</Prose>
  </>
  );
};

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
const Rules = () => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const { measure } = usePageWidth();
  // The same number of characters a line at the smaller size.
  const small = (theme.type.caption.fontSize ?? 1) / (theme.type.body.fontSize ?? 1);
  const groups = CATEGORY_ORDER.map((c) => ({ c, ids: Object.keys(RULEBOOK).filter((id) => RULEBOOK[id]!.category === c) })).filter((g) => g.ids.length);
  return (
  <>
    <H>Design rules</H>
    <Prose>{`Every design decision is checked against ${Object.keys(RULEBOOK).length} rules. Some run when a brand is generated, some on the rendered screen, some on your source. In development a pill shows what a screen breaks, with the fix.`}</Prose>
    <Prose>Rules apply in layers: the library, a preset, the brand JSON (it can only tighten), then your app. Your app is final. A RuleScope or data-design-ignore can loosen only what the app leaves unlocked.</Prose>
    <Code title="appgenome.rules.ts" code={RULES_FILE} />
    <Prose>Check a build with npm run design-check (rendered screens) and npm run design-lint (source). Both fail on errors; add --strict to fail on warnings too.</Prose>
    {groups.map(({ c, ids }) => (
      <View key={c} style={{ gap: sp.stack }}>
        <Eyebrow>{CATEGORY_LABEL[c]}</Eyebrow>
        {ids.map((id) => {
          const r = RULEBOOK[id]!;
          return (
            <View key={id} nativeID={id} style={{ gap: sp.tight, maxWidth: measure }}>
              <T bold>{r.title}</T>
              <T size={13} faint mono>{`${id} · ${LEVEL_NAME[r.severity]} · ${r.where.map((w) => PLACE_NAME[w]).join(', ')}${r.protected ? ' · needs a reason to loosen' : ''}`}</T>
              <T size={14} muted style={{ maxWidth: measure * small }}>{r.why}</T>
            </View>
          );
        })}
      </View>
    ))}
  </>
  );
};

const PropsTable = ({ name }: { name: string }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const doc = API[name];
  if (!doc) return null;
  return (
    <View style={{ gap: sp.inline }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T size={18} bold mono>{name}</T>
        <Link size={12} label="Source" onPress={() => openUrl(`${SOURCE}${doc.source}`)} />
      </View>
      {doc.description ? <T size={14} muted>{doc.description}</T> : null}
      {doc.props.length === 0 ? (
        <T size={14} faint>{doc.kind === 'component' ? 'No props.' : 'See the usage above.'}</T>
      ) : (
        <View style={s.table}>
          <View style={[s.tr, { backgroundColor: C.panelAlt }]}>
            {['Prop', 'Type', 'Default', 'Description'].map((h, i) => <T key={h} size={12} faint bold style={COLS[i]}>{h}</T>)}
          </View>
          {doc.props.map((p) => (
            <View key={p.name} style={s.tr}>
              <T size={13} mono style={COLS[0]}>{`${p.name}${p.required ? '' : '?'}`}</T>
              <T size={12} mono color={C.accent} style={COLS[1]}>{p.type}</T>
              <T size={12} mono faint style={COLS[2]}>{p.default ?? '–'}</T>
              <T size={13} muted style={COLS[3]}>{p.description ?? (p.required ? 'Required.' : '')}</T>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
/** Widths in body-text lines: page break point, sidebar, text column, previews. */
const WIDE_EMS = 56;
const PAGE_EMS = 74;
const SIDE_EMS = 14;
const MEASURE_EMS = 54;
const PREVIEW_EMS = 24;
const BRAND_EMS = 19;

const COLS = [{ flex: 1.1 }, { flex: 1.8 }, { flex: 0.8 }, { flex: 2 }] as const;

const ComponentPage = ({ id, seed }: { id: string; seed: number }) => {
  const { theme } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const em = theme.type.body.fontSize ?? 0;
  const def = COMPONENTS.find((c) => c.id === id)!;
  const doc = COMPONENT_DOCS[id]!;
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [replay, setReplay] = useState(0);
  const { ambient } = useSiteAmbient();
  // The preview shows the site's own design: the same seed and sky as the page around it.
  const brand = useMemo(() => ambientise(siteSpecFor(seed), ambient), [seed, ambient]);
  const brands = SHOWCASE.map((x) => APPS[x]!);
  return (
    <>
      <View style={{ gap: sp.inline }}>
        <T size={13} faint>{`Components · ${def.level}`}</T>
        <H>{def.label}</H>
        <T size={17} muted>{doc.summary}</T>
      </View>

      <View style={{ gap: sp.stack }}>
        <View style={{ flexDirection: 'row', gap: sp.inline }}>
          <Pill label="Preview" active={tab === 'preview'} onPress={() => setTab('preview')} />
          <Pill label="Code" active={tab === 'code'} onPress={() => setTab('code')} />
          {tab === 'preview' ? <Pill label="Replay motion" onPress={() => setReplay((r) => r + 1)} /> : null}
        </View>
        {tab === 'preview' ? (
          <Panel style={{ alignItems: 'center', paddingVertical: sp.section }}>
            <Themed spec={brand} width={em * PREVIEW_EMS}>
              <View key={replay} style={{ gap: sp.stack }}>
                <ComponentPreview id={id} />
              </View>
            </Themed>
          </Panel>
        ) : (
          <Code title="Example.tsx" code={doc.usage} />
        )}
      </View>

      <View style={{ gap: sp.stack }}>
        <T size={20} bold>Import</T>
        <Code title="TypeScript" code={`import { ${doc.exports.join(', ')} } from 'appgenome';`} />
      </View>

      {tab === 'preview' ? (
        <View style={{ gap: sp.stack }}>
          <T size={20} bold>Usage</T>
          <Code title="Example.tsx" code={doc.usage} />
        </View>
      ) : null}

      <View style={{ gap: sp.stack }}>
        <T size={20} bold>Across brands</T>
        <T size={14} muted>You don’t pick a variant: the brand does. The same code in three generated brands:</T>
        <ScrollView horizontal contentContainerStyle={{ gap: sp.stack }}>
          {brands.map((b) => {
            const genes = completeGenome(b.spec.components, b.spec.tokens)[id] ?? {};
            return (
              <View key={b.spec.brand.id} style={{ gap: sp.inline }}>
                <Themed spec={b.spec} width={em * BRAND_EMS} logo={b.logo} photo={b.photo}>
                  <ComponentPreview id={id} />
                </Themed>
                <T size={12} faint mono>{`${b.spec.brand.name}: ${Object.entries(genes).map(([g, v]) => `${g} ${v}`).join(' · ') || 'no variants'}`}</T>
              </View>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ gap: sp.inset }}>
        <T size={20} bold>API</T>
        {doc.exports.map((e) => <PropsTable key={e} name={e} />)}
      </View>

      <View style={{ gap: sp.inline }}>
        <T size={20} bold>Accessibility</T>
        <T size={15} muted>{doc.a11y}</T>
      </View>
    </>
  );
};

const sheet = (C: SiteColors, t: Theme) =>
  StyleSheet.create({
  wrap: { width: '100%', maxWidth: (t.type.body.fontSize ?? 0) * PAGE_EMS, alignSelf: 'center', paddingHorizontal: t.ui.space.gutter, paddingVertical: t.ui.space.section, gap: t.ui.space.section },
  side: { gap: t.ui.space.gutter, paddingRight: t.ui.space.stack },
  pager: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: t.system.border.width, borderTopColor: C.border, paddingTop: t.ui.space.inset },
  table: { borderWidth: t.system.border.width, borderColor: C.border, borderRadius: t.shape.field, overflow: 'hidden' },
  tr: { flexDirection: 'row', gap: t.ui.space.stack, paddingHorizontal: t.ui.space.stack, paddingVertical: t.ui.space.inline, borderTopWidth: t.system.border.width, borderTopColor: C.border },
});
