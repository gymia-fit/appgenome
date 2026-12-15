/**
 * The appgenome skill for AI coding agents: SKILL.md (how to build with the
 * library) and reference files generated from the code itself, so an agent
 * never reads a stale or invented API. Written by `npm run skill`;
 * tests/skill.test.ts fails when the files are out of date.
 */
import { readFileSync } from 'node:fs';
import api from '../src/docs/api.json';
import { COMPONENT_DOCS } from '../src/docs/content';
import { COMPONENT_GUIDANCE } from '../src/docs/guidance';
import { RECIPES } from '../src/docs/recipes';
import { DESIGN_BRAND_PROMPT } from '../src/library/brand-json';
import { RUNTIME_RULES } from '../src/rules/catalogue';
import { MAX_STEPS, TUNABLE_PREFIXES, TUNE_GRID } from '../src/engine/tuning';

type Prop = { name: string; type: string; required: boolean; default?: string; description?: string };
type Entry = { kind: string; props?: Prop[]; signature?: string; description?: string; source?: string };
const API = api as unknown as Record<string, Entry>;

/** A type declaration copied out of a source file, from its first line to its closing brace. */
const typeBlock = (file: string, head: string): string => {
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf(head);
  if (start < 0) return '';
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') depth++;
    if (text[i] === '}' && --depth === 0) return text.slice(start, i + 2);
  }
  return '';
};

const propsTable = (name: string): string => {
  const e = API[name];
  if (!e) return '';
  if (e.kind !== 'component' || !e.props?.length) return e.signature ? `\`${e.signature}\`\n` : '';
  const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  return [
    `| Prop | Type | Required | Default | Notes |`,
    `| --- | --- | --- | --- | --- |`,
    ...e.props.map((p) => `| ${p.name} | \`${cell(p.type)}\` | ${p.required ? 'yes' : ''} | ${p.default ? `\`${cell(p.default)}\`` : ''} | ${cell(p.description ?? '')} |`),
  ].join('\n');
};

const components = (): string => {
  const documented = new Set(Object.values(COMPONENT_DOCS).flatMap((d) => d.exports));
  const out = [
    '# appgenome components',
    '',
    'Generated from the code (`npm run skill`). Every usage example is compiled against the real API by the tests. Import everything from `appgenome`.',
    '',
  ];
  for (const [id, d] of Object.entries(COMPONENT_DOCS)) {
    out.push(`## ${d.exports.join(', ')} (${id})`, '', d.summary, '', '```tsx', d.usage.trim(), '```', '', `Accessibility: ${d.a11y}`, '');
    for (const name of d.exports) {
      const table = propsTable(name);
      if (table) out.push(`### ${name}`, '', table, '');
    }
  }
  const rest = Object.keys(API).filter((k) => !documented.has(k) && API[k]!.kind === 'component');
  if (rest.length > 0) {
    out.push('## Other components', '');
    for (const name of rest) out.push(`### ${name}`, '', propsTable(name), '');
  }
  return `${out.join('\n').trimEnd()}\n`;
};

/** Props a cheat-sheet line leaves out: every component has them, or they are escape hatches. */
const QUIET_PROPS = new Set(['style', 'accessibilityLabel', 'ref', 'testID', 'children']);
/** Types longer than this are shown by name only in the cheat-sheet (the full one is in components.md). */
const SHORT_TYPE = 44;
/** Props listed per component; the rest (a scroller's or a text input's pass-through props) are counted. */
const MAX_PROPS = 9;
/** Type names an agent otherwise looks up in the source: their unions are written out once. */
const NAMED_TYPES: readonly [string, string][] = [
  ['TxtVariant', 'src/archetypes/ui/primitives.tsx'],
  ['ButtonKind', 'src/archetypes/ui/emphasis.ts'],
  ['ActionTone', 'src/archetypes/ui/emphasis.ts'],
  ['Emphasis', 'src/archetypes/ui/emphasis.ts'],
  ['BadgeTone', 'src/archetypes/ui/controls.tsx'],
  ['IconButtonTone', 'src/archetypes/ui/kit.tsx'],
  ['Space', 'src/archetypes/ui/primitives.tsx'],
  ['AppNavTab', 'src/archetypes/nav/app-nav.tsx'],
  ['MainAction', 'src/archetypes/nav/app-nav.tsx'],
  // Field is one component with four shapes (by `ask`); its line above shows only the first.
  ['FieldProps', 'src/archetypes/ui/field.tsx'],
];
/** `type X = …;` (one statement) as written in its source file, comments dropped and on one line. */
const typeLine = (name: string, file: string): string | null => {
  const m = readFileSync(file, 'utf8').match(new RegExp(`type ${name}(<[^>]*>)? =([\\s\\S]*?);\\r?\\n(?=\\s*\\n|export |const |/\\*\\*)`));
  return m ? `${name}${m[1] ?? ''} =${m[2]!.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').replace(/\s+/g, ' ')}` : null;
};

const shortType = (t: string) => {
  const one = t.replace(/\s+/g, ' ').replace(/ \| undefined$/, '');
  return one.length <= SHORT_TYPE ? one : '…';
};
const firstSentence = (s: string) => (s.match(/^.*?[.:](\s|$)/)?.[0] ?? s).trim().replace(/[.:]$/, '');

/** One line per component: its props with short types inlined, and what it is for. */
const cheatsheet = (): string => {
  const out = [
    '# appgenome cheat-sheet',
    '',
    'Read this and recipes.md; open components.md only at one heading when you need an example or a long type.',
    "Import everything from 'appgenome'. `?` marks an optional prop; `…` a long type (see components.md).",
    '',
    '## Components',
    '',
  ];
  for (const d of Object.values(COMPONENT_DOCS)) {
    for (const [i, name] of d.exports.entries()) {
      const e = API[name];
      if (!e) continue;
      // The page's summary once, on its first export; the others are its parts.
      const what = i === 0 ? `: ${firstSentence(d.summary)}` : '';
      if (e.kind !== 'component') {
        out.push(`- \`${name}\` (${e.kind})${what}`);
        continue;
      }
      const all = (e.props ?? []).filter((p) => !QUIET_PROPS.has(p.name) && !p.name.startsWith('accessibility'));
      const props = all.slice(0, MAX_PROPS).map((p) => `${p.name}${p.required ? '' : '?'}: ${shortType(p.type)}`);
      const more = all.length > MAX_PROPS ? `; +${all.length - MAX_PROPS} more` : '';
      out.push(`- \`${name}\` { ${props.join('; ')}${more} }${what}`);
    }
  }
  // Public components without a page of their own (Field, Page, List...): props only.
  const paged = new Set(Object.values(COMPONENT_DOCS).flatMap((d) => d.exports));
  for (const [name, e] of Object.entries(API)) {
    if (e.kind !== 'component' || paged.has(name)) continue;
    const all = (e.props ?? []).filter((p) => !QUIET_PROPS.has(p.name) && !p.name.startsWith('accessibility'));
    const props = all.slice(0, MAX_PROPS).map((p) => `${p.name}${p.required ? '' : '?'}: ${shortType(p.type)}`);
    out.push(`- \`${name}\` { ${props.join('; ')}${all.length > MAX_PROPS ? `; +${all.length - MAX_PROPS} more` : ''} }${e.description ? `: ${firstSentence(e.description)}` : ''}`);
  }
  out.push('', '## Named types', '', ...NAMED_TYPES.map(([n, f]) => typeLine(n, f)).filter(Boolean).map((l) => `- \`${l}\``));
  out.push('', '## Functions and hooks', '');
  const documented = new Set(Object.values(COMPONENT_DOCS).flatMap((d) => d.exports));
  for (const [name, e] of Object.entries(API)) if (e.kind !== 'component' && !documented.has(name)) out.push(`- \`${name}\` (${e.kind}): ${firstSentence(e.description ?? '') || 'see functions.md'}`);
  out.push('', '## Icon names', '', iconNames().join(', '), '');
  return `${out.join('\n').trimEnd()}\n`;
};

const recipes = (): string => {
  const out = ['# Screen recipes', '', 'Copy the closest one and fill in your data. Each compiles against the real API (tests).', ''];
  for (const r of RECIPES) out.push(`## ${r.title}`, '', r.when, '', '```tsx', r.code.trim(), '```', '');
  return `${out.join('\n').trimEnd()}\n`;
};

const functions = (): string => {
  const out = ['# appgenome functions and hooks', '', 'Generated from the code (`npm run skill`).', ''];
  for (const [name, e] of Object.entries(API)) {
    if (e.kind === 'component') continue;
    out.push(`## ${name} (${e.kind})`, '', ...(e.signature ? ['```ts', e.signature, '```', ''] : []), ...(e.description ? [e.description.replace(/\n/g, ' '), ''] : []), ...(e.source ? [`Source: \`${e.source}\``, ''] : []));
  }
  out.push('## createBrand options', '', '```ts', typeBlock('src/library/brand.ts', 'export type BrandOptions = {'), '```', '');
  return `${out.join('\n').trimEnd()}\n`;
};

const theme = (): string =>
  [
    '# The theme (useTheme())',
    '',
    'Every size, colour, radius, spacing, shadow and duration in a screen comes from here. Never type a number or a hex colour into a style.',
    '',
    '```ts',
    typeBlock('src/runtime/theme.tsx', 'export type Theme = {'),
    '',
    typeBlock('src/engine/design-rules.ts', 'export type UiTokens = {'),
    '```',
    '',
  ].join('\n');

/** The keys of ICONS in kit.tsx, read from the source (importing it would load React Native). */
const iconNames = (): string[] =>
  [...typeBlock('src/archetypes/ui/kit.tsx', 'export const ICONS = {').matchAll(/^\s+'?([a-z][a-z-]*)'?:\s/gm)].map((m) => m[1]!);

const icons = (): string =>
  ['# Icon names', '', 'Pass one to `Icon`, `IconButton`, `IconTile` or a tab. A name not in this list does not compile.', '', ...iconNames().map((k) => `- \`${k}\``), ''].join('\n');

const rules = (): string => {
  const out = ['# Design rules', '', 'Checked on the rendered screen by the design check (`auditDom`, the dev overlay, `npm run design-check`). Errors must be fixed.', ''];
  for (const [id, r] of Object.entries(RUNTIME_RULES) as [string, { title: string; why: string; fix: string; severity: string }][])
    out.push(`## ${id} (${r.severity})`, '', `${r.title}. ${r.why}`, '', `Fix: ${r.fix}`, '');
  return `${out.join('\n').trimEnd()}\n`;
};

const tuning = (): string =>
  [
    '# Tuning',
    '',
    'Changes made by eye on top of what the engine drew: in dev mode (Alt+T in a development build on the web: hover a component, click it, Shuffle or pick options and sizes, Save) or by an AI with `npm run tune`. Both go through the same checks.',
    '',
    '## With npm run tune',
    '',
    '- `npm run tune -- describe --brand <brand.json> --component card,chip` lists, per component, each gene\'s options (with the rules an option breaks), the sizes it reads and what one grid step would break.',
    '- Write the changes below as a JSON array and run `npm run tune -- apply --brand <brand.json> --tuning tuning.json --changes changes.json --write`. A change that breaks a rule on any platform it covers is rejected with the reason; pick another.',
    '- Pass the file to the provider: `<AppgenomeProvider brand={brand} tuning={parseTuning(tuningJson)}>`. In a browser, `window.__APPGENOME_TUNE__` (dev build) has the same `describe`, `apply` and `save`.',
    '',
    '## Changes',
    '',
    '- `{ "op": "setGene", "scope": "all" | "ios" | "android" | "web", "component": "<id>", "gene": "<gene>", "option": "<option>", "note"?: "<why>" }` pins one gene of one component. Component ids and their genes are in reference/components.md and in `npm run tune -- describe`.',
    `- \`{ "op": "tuneToken", "scope": ..., "path": "<token path>", "steps": <-${MAX_STEPS}..${MAX_STEPS}> }\` moves one derived size: one step is ${TUNE_GRID} pt on the grid (four for widths of 160 pt and more). \`steps\` is the total, not a delta: write 2 to sit two steps up, 0 to go back.`,
    '',
    'Sizes that may move (everything else, type sizes, colours, motion, opacity, belongs to the rules):',
    '',
    ...TUNABLE_PREFIXES.map((p) => `- \`${p}${p.endsWith('.') ? '*' : ''}\``),
    '',
    '## Rules',
    '',
    '- A change must keep every rule on every platform its scope covers; `all` means every platform the brand ships on. If an option only fits one platform, scope it to that platform.',
    '- A gene may need a neighbour redrawn to fit (a link rule); the engine does that itself and never touches a pinned gene.',
    '- The last change to a gene or size wins; platform scopes win over `all`; the app\'s tuning wins over the library defaults (`src/library/tuning.defaults.json`).',
    '- A change by an AI is stored `reviewed: false` and drawn only in dev mode until a person approves it (in the dev mode panel, or `npm run tune -- review --tuning <file> --write`).',
    '',
    '## Trends',
    '',
    'A domain can carry trends: for each component gene, the share of reference apps using each option (`npm run tune -- trends <source.json> --out <trends.json>`). Pass them to AppgenomeProvider `trends`: the genome leans toward them while the brand\'s colours, font, intents and every rule hold, and pins still win. A reference written by an AI counts only once reviewed.',
    '',
  ].join('\n');

const brand = (): string => ['# Brand JSON', '', 'The prompt the library ships for turning a logo into brand JSON (the look only, for any kind of app):', '', '```text', DESIGN_BRAND_PROMPT.trim(), '```', ''].join('\n');

export const SKILL_MD = `---
name: appgenome
description: Build React Native / Expo screens and whole apps with the appgenome UI library, where the design (colours, type, spacing, shapes, component variants, motion) comes from one brand. Use whenever code imports from 'appgenome', or the user asks to build an app with their brand, their logo, or this library.
---

# Building with appgenome

appgenome is a React Native library (Expo and the web) whose whole design comes
from one brand. You write the screens and the logic; the brand decides how
every component looks. Your job is to use its components and tokens, never to
design around them.

## Set up

1. The library is not on npm. Copy its \`src\` into the app as \`src/appgenome\`
   and alias it: \`"paths": { "appgenome": ["./src/appgenome/ui.ts"] }\` in
   tsconfig.json (Expo reads it for Metro too), and exclude the web build from
   type checking: \`"exclude": ["node_modules", "dist"]\`. Install what it
   imports (the list is \`src/appgenome/docs/deps.json\`) and, as dev
   dependencies, \`@types/react-dom\`, plus \`playwright\` and \`tsx\` for the design check.
2. Make the brand once, at the root:
   \`\`\`tsx
   import { AppgenomeProvider, createBrand } from 'appgenome';
   const brand = createBrand({ name: 'Ledger', primary: '#0f8b8d' });
   export default function App() {
     return <AppgenomeProvider brand={brand}>{/* screens */}</AppgenomeProvider>;
   }
   \`\`\`
   With a brand JSON (from the logo, see reference/brand.md):
   \`designFromJson(DesignBrandSchema.parse(json))\`. Its \`font\` field pins the
   font pairing; \`accent\` the second colour (\`secondary\`, its old name, is still read).
   An app with its own structure (intents, screens, navigation) defines a
   domain with \`defineDomain\` and builds with \`appFromJson(domain, json)\`.

## Step 1: the palette

Colours come only from the logo (\`primary\`, \`accent\`).
\`npx tsx skills/appgenome/scripts/palette.ts --primary "#…"\` prints them. Screens are 60-30-10: 60% neutral (\`bg\`,
\`surface\`), 30% text, soft fills; 10% \`brand\` (main action). Other hues
fail \`off-palette\`.

## Rules that keep the design right

- **Everything from the library.** Screens are built from its components:
  \`Page\`, \`Txt\`, \`Card\`, \`Row\`, \`Button\`, \`ListGroup\` / \`ListRow\`,
  \`Field\`, \`StatTile\`, \`LineChart\`, \`Sheet\`, \`AppNav\`... (reference/components.md).
  Reach for a plain \`View\` only for layout around library parts.
- **No literal design values** (colours, sizes, paddings, radii, shadows,
  durations). Read them from \`useTheme()\`
  (\`theme.colors.*\`, \`theme.ui.space.*\`, \`theme.shape.*\`, \`theme.type.*\`;
  reference/theme.md). The build and the design check flag literals.
- **Text is \`Txt\` with a variant** (display, title, headline, body, label,
  caption, micro, number, stat). Never set fontSize or fontFamily yourself.
- **One primary action per screen** (\`Button\` default kind). The rest are
  secondary or ghost.
- **Ask questions with \`Field\`**, not a hand-picked control: \`ask="toggle"\`,
  \`"pick"\`, \`"multi"\` or \`"amount"\`, with its \`label\` (text: \`TextField\`).
  The brand picks the control and keeps each label by its field.
- **Navigation is \`AppNav\`** with tabs and at most one main action; it becomes a
  tab bar, an M3 navigation bar or a side menu by platform. Tab labels are one
  short word (10 characters at most: "Activity", not "Transactions") so five
  fit on a phone without being cut.
- **Filled surfaces:** inside \`Card tone="accent"\` text and icons take the
  accent's own ink by themselves; do not pass a \`color\` there.
- **Long lists use \`List\`** (virtualised). Large drawings go in \`ZoomView\`.
  Overlays: \`Sheet\`, \`Dialog\`, \`ActionSheet\`. A sheet scrolls and spaces
  its content: put fields straight in, never in a \`ScrollArea\`.
- **Data has its own components; show the state, not just the number.**
  Something against a limit (a budget, a quota, a goal) is \`Meter\`: it says
  what is left or how far over, the share, and turns warning or danger by
  itself. A whole in parts is \`Breakdown\` (colours from the brand; never a hex
  per category, use \`seriesColors\` for your own charts). More than four filters
  is \`FilterBar\` (one line and a More sheet), never a wall of chips. A card in a
  state takes \`Card status\`; a number in a state \`StatTile tone\`, with
  \`caption\` for the fact that explains it ("of 1,600 planned").
- **Icons by name** (reference/icons.md); money: \`Price\` / \`formatPrice\`;
  moving numbers: \`NumberTicker\`.
- **Every platform:** \`AppgenomeProvider platform="ios" | "android" | "web"\`
  draws the same app as each platform expects (a URL param can pick it on the web).
- **Promo images** (store screenshots, TikTok, Instagram): recipe "Store
  screenshots and social posts"; export with scripts/export-promo.ts.
- **Accessibility:** every pressable has a label; touch areas come from
  \`theme.ui.hit\` (use \`Tap\` around custom pressables).

## Check your work (required: you are not done until it passes)

1. \`npx tsc --noEmit\` passes.
2. \`npx expo export --platform web --output-dir dist\` succeeds.
3. \`npx tsx skills/appgenome/scripts/check-app.ts\` opens the build in Chrome at
   phone and desktop size, visits every tab, scrolls each screen, opens its
   sheets and dialogs and runs the library's design rules on everything drawn. Every finding says what is wrong,
   where, and how to fix it. It finds Chrome or Edge itself (else set CHROME).
4. **Fix every error yourself in the app's code**, rebuild (step 2) and run the
   check again. Repeat until it reports 0 errors and 0 crashes. Do not silence
   a rule, lower its level or edit src/appgenome to make it pass; change the
   app. Fix warnings too when the fix is clear.
   **Never fix a finding by removing information.** A cut-off subtitle gets a
   shorter wording or a second line, not a dropped fact; a badge that fails
   contrast gets another tone, not deleted. If the finding is inside a library
   component and the app cannot fix it without losing information, keep the
   information and name the finding in your report as a library problem.
   The check enforces this: its first run saves every word and figure each tab
   shows (.appgenome/content.json); a later run that no longer shows one fails
   with \`content-removed\`. Only the person can waive a removal
   (.appgenome/content-waivers.json); do not edit either file yourself.
5. In your final report, give the last check's result (errors, warnings).

## Polish by eye: tuning (optional)

When a screen passes the check but a part still looks off, change that part's
look through tuning (\`npm run tune\`), never with a style of your own. Read
reference/tuning.md first; say in your report what you changed and why.

## Reference (generated from the code)

Read **reference/cheatsheet.md** (every component and function on one line)
and **reference/recipes.md** (screen skeletons) first; they are enough to
build most apps. Read each once. Open the others only at the heading you need
(grep it), never whole, and never read the library's source for its API:
everything public is in these files. Do not read rules.md before the check
runs: each finding already says how to fix it.

- scripts/check-app.ts: the design check for an app (see above).
- scripts/export-promo.ts: checks and saves the promo images as PNGs.
- reference/tuning.md: tuning changes, what may move, scopes and review.

- reference/cheatsheet.md: every export on one line, short types inlined; icon names.
- reference/recipes.md: summary, filtered list, things against a limit, entities, settings, form sheet, empty state, app shell.
- reference/components.md: every component, what it is for, a compiled example, its props.
- reference/functions.md: functions and hooks (createBrand, designFromJson, defineDomain, formatPrice...).
- reference/theme.md: the theme's tokens.
- reference/icons.md: icon names.
- reference/usage.md: how to use each component (when, when not, its rules); open its heading before using one.
- reference/rules.md: the design rules the check enforces; grep a rule only when its finding's fix is not enough.
- reference/brand.md: the brand JSON prompt.
`;

/** How each component should be used: when, when not, instead, and its rules (from src/docs/guidance.ts). */
const usage = (): string => {
  const out = [
    '# How to use each component',
    '',
    'Open the heading of the component you are about to use. Each rule names its source; one marked',
    '"(checked: <rule>)" is also enforced by the design check.',
    '',
  ];
  for (const [id, d] of Object.entries(COMPONENT_DOCS)) {
    const g = COMPONENT_GUIDANCE[id];
    if (!g) continue;
    out.push(`## ${d.exports.join(', ')}`, '', `Use: ${g.use}`, `Not for: ${g.avoid}`);
    for (const i of g.instead) out.push(`Instead: \`${i.component}\` when ${i.when}`);
    out.push('');
    for (const r of g.rules) out.push(`- ${r.kind === 'do' ? 'Do' : "Don't"}: ${r.text}${r.checkedBy ? ` (checked: ${r.checkedBy})` : ''}`);
    out.push('');
  }
  return `${out.join('\n').trimEnd()}\n`;
};

export const skillFiles = (): Record<string, string> => ({
  'skills/appgenome/SKILL.md': SKILL_MD,
  'skills/appgenome/reference/cheatsheet.md': cheatsheet(),
  'skills/appgenome/reference/recipes.md': recipes(),
  'skills/appgenome/reference/components.md': components(),
  'skills/appgenome/reference/functions.md': functions(),
  'skills/appgenome/reference/theme.md': theme(),
  'skills/appgenome/reference/icons.md': icons(),
  'skills/appgenome/reference/rules.md': rules(),
  'skills/appgenome/reference/usage.md': usage(),
  'skills/appgenome/reference/brand.md': brand(),
  'skills/appgenome/reference/tuning.md': tuning(),
});
