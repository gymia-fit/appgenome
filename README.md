# appgenome UI

**A React Native UI library that takes its whole design from a brand.**

**Site and docs: https://gymia-fit.github.io/appgenome/** — landing, a showcase of
three apps generated from three logos (with their network of tokens and rules on
request), and documentation for every component. Open a generated app full screen:
[Corner Gym](https://gymia-fit.github.io/appgenome/?app=corner-gym) ·
[Bloom Studio](https://gymia-fit.github.io/appgenome/?app=bloom-studio) ·
[Apex Lab](https://gymia-fit.github.io/appgenome/?app=apex-lab) ·
[Iron Forge](https://gymia-fit.github.io/appgenome/?app=iron-forge)

Two ways exist today to give every customer their own app. Swap the colour (white
label): predictable, but everyone gets the same app. Generate it with AI: every
customer gets something different, but every run is a new sample, you retry until it
looks right, and nothing ties it to the brand. appgenome grows the design from the
brand instead: deterministic (same brand, same design), different per brand, and
inside published rules (contrast, touch targets, proportions, motion) by construction.

## Use it in your app

Not on npm yet: copy the source, install what it imports, alias it.

```bash
npx degit gymia-fit/appgenome/src src/appgenome
npx rimraf src/appgenome/site src/appgenome/apps src/appgenome/skeleton   # website + demo apps
npx expo install $(node -p "Object.entries(require('./src/appgenome/docs/deps.json')).map(([n,v])=>/^expo-|^react-native-svg$/.test(n)?n:n+'@'+v).join(' ')")
```

Tested in a fresh `create-expo-app` (Expo SDK 58, React Native 0.88, zod 4, TypeScript
strict): typechecks, bundles for web and Android, renders. Works with zod 3 or 4.

```jsonc
// tsconfig.json (Expo reads paths for Metro too)
{ "compilerOptions": { "paths": { "appgenome": ["./src/appgenome/ui.ts"] } } }
```

```tsx
import { AppgenomeProvider, Button, Page, Txt, createBrand } from 'appgenome';

const brand = createBrand({ name: 'Corner Gym', primary: '#e4572e' });

export default function App() {
  return (
    <AppgenomeProvider brand={brand}>
      <Page>
        <Txt variant="display">Welcome back</Txt>
        <Button label="Start workout" onPress={() => {}} />
      </Page>
    </AppgenomeProvider>
  );
}
```

`src/ui.ts` is the whole public API; a test walks its import graph and fails if it
reaches the demo apps or the website. The docs' prop tables and dependency list are
generated from the code (`npm run docs`), and every usage example on the site is
compiled against the real API in the tests.

## A brand is JSON; the apps are generated

Everything that differs between two apps is one small JSON object per business:

```json
{
  "name": "Apex Lab",
  "tagline": "Measured performance.",
  "primary": "#22d2ed",
  "scheme": "dark",
  "vector": { "energy": 0.73, "calm": 0.32, "warmth": 0.25, "minimalism": 0.36,
              "density": 0.97, "community": 0.4, "premium": 0.56, "playfulness": 0.26 },
  "profile": "pt",
  "features": { "coach": true, "nutrition": true, "body": true, "classes": true }
}
```

An AI model writes it from the logo and a photo: the prompt is `BRAND_PROMPT`
(shown on the site under Docs → Generate with AI, with a Node script that calls the
model and validates the answer). Paste the JSON into the editor on the site to see the
app, or in your project:

```tsx
const brand = brandFromJson(BrandJsonSchema.parse(brandJson));
<AppgenomeProvider brand={brand}>…</AppgenomeProvider>
```

The engine decides everything else: navigation, which screens exist, layout, type,
tokens, component variants and motion. The business logic (members, workouts,
classes, bookings, sessions in `src/domain/fitness`) is the same for every app.
With no brand at all you get the **skeleton**: neutral grey, middle values, every
feature on, so it is plain that no design has been chosen yet.

The example apps are not written by hand either: `examples/brands/*/brand.json` →
`npm run apps` → `src/apps/*.spec.json`, and a test fails if a committed spec differs
from what its JSON generates. The website generates them again in the browser from the
same files.

## Performance and accessibility

Measured, not assumed (an audit found the costs, tests now hold the line):

- **Animations run on the UI thread.** Press, toggle, selection, spinner, skeleton,
  progress fill, snackbar and enter motion use the native driver and only transform or
  opacity (the switch thumb slides by `translateX`, the progress fill by a measured
  `translateX`). A busy JS thread no longer makes them stutter.
- **No needless re-renders.** The theme and app contexts are stable per brand. Leaf
  components (`Txt`, `Icon`, `Badge`, `Avatar`, `Divider`, `ProgressLine`, `IconTile`,
  `DateTile`, `StatTile`) are memoised. Fonts resolve once per type role in the theme, so
  text never flattens styles while rendering. Navigation has a separate actions context
  (`useNavActions`): buttons that only navigate do not re-render when the route changes.
  The number ticker re-renders only when its visible text changes; the calendar formats
  dates once per month.
- **Long lists are virtualised** with `List` (FlatList, themed like `Page`).
- **Accessibility:** controls use the standard `aria-*` props, which iOS, Android and
  react-native-web all read (react-native-web 0.21 drops `accessibilityState`), so
  checked, selected, expanded, disabled, busy and values reach every screen reader. The
  provider follows the system reduce-motion setting. Snackbars are announced and stay
  three times longer with a screen reader on; field errors are announced; read-only
  ratings are images, not sliders; touch targets stay at 44 pt (calendar cells too, by
  hit slop). Every text pair the palette derives keeps 4.5:1 (checked over 16,000 palettes).
- **Tests:** `tests/render-count.test.tsx` counts renders; `tests/a11y.test.tsx` renders
  every component preview through react-native-web and fails on an unnamed control, a
  missing state or value, or an unlabelled image.
- **Where Rust is used:** at build time only (image measurement in `npm run forge`). At
  runtime, deriving a whole theme takes about 0.1 ms on V8 (estimated 1–3 ms on Hermes),
  once per brand, so a native Rust module would add a native build per platform for
  no visible gain.

## How the apps are built

Most white-label platforms change colours and a logo. Every tenant still gets the
same app. appgenome changes the *structure* instead: navigation model, screen
layouts, block order, typography and copy tone are all chosen per brand, while
every app shares the same domain logic, backend port and runtime.

```
logo.png + photo.png ──(Rust: k-means in OKLab)──▶ brand DNA (palette + style vector)
brand DNA ──(engine: vector matching + diversity)──▶ AppSpec (plain JSON)
AppSpec ──(one React Native runtime + archetype renderers)──▶ the app
owner chat ──▶ typed operations ──▶ validated AppSpec (never code)
```

Four example gyms are included, each generated only from its logo, photo and gym type.
All four have **the same features switched on** (community, shop, classes, nutrition,
body, coach, wearables, check-in), so every difference below comes from the brand:

| | Corner Gym | Bloom Studio | Iron Forge | Apex Lab |
|---|---|---|---|---|
| Gym type | big box | yoga studio | CrossFit box | personal training |
| Navigation | menu hub, 9 sections | menu hub, 9 sections | 4 tabs + "More" sheet, 10 sections | 4 tabs + "More" sheet, 10 sections |
| Home | one big start button | photo-led sanctuary | numbers dashboard | command centre: readiness gauge, macro rings, timeline, coach note |
| Session | guided flow | guided flow | strength HUD | strength HUD |
| Train / progress | collections / journal | collections / journal | list / charts | list / charts |
| Type / tone / scheme | plain sans / calm / light | editorial serif / calm / light | technical mono / coach / dark | condensed / hype / dark |

Structural distance (0 = same app, 1 = nothing shared) with identical features:
Corner ↔ Apex **0.44**, Bloom ↔ Iron **0.44**; the two calm brands sit closest (0.19).

Every section a gym switches on must be reachable: the generator only considers
navigation models with room for all of them (a menu hub holds 10, a top rail 8, a tab
bar 5, tabs + More 10), and the validator refuses an app where one is built but hidden.

### The smallest example

`examples/minimal` is the engine alone, with no UI, images or Rust: a three-screen coffee
shop catalog, two shops, one chat edit and the validator.

```
$ npm run example:minimal
Kiosk Kids
  dark · round font · cheerful tone · accent #ff7a00
  nav tabs: menu / loyalty / about  [+ order]
  menu menu.grid [specials, photos, reorder]
Slow Roastery
  light · serif font · quiet tone · accent #5b4636
  nav scroll: menu / about
  menu menu.list [list, origin]

chat understood: light scheme; font: Serif
Kiosk Kids
  light · serif font · cheerful tone · accent #e26d0f      <- accent darkened for contrast
```

## Run it

```bash
npm install
npm run web            # the site: landing, showcase, docs (?p=docs/<page>)
                       # http://localhost:8081/?app=apex-lab for one app full screen
```

Native: `EXPO_PUBLIC_APP=corner-gym npx expo start` — one binary per gym ships one spec.

Regenerate the apps from their images (needs a Rust toolchain):

```bash
npm run samples        # render the example logos/photos (procedural, no stock images)
npm run apps           # examples/brands/*/brand.json -> src/apps/*.spec.json (no Rust)
npm run forge          # measure colour + style from the images into brand.json, then the same
npm run fleet          # simulate 3,000 gyms and measure clone risk
npm run example:minimal  # engine only, a coffee shop in 100 lines
npm test               # engine + domain tests (TypeScript)
npm run native:test    # Rust tests
```

## The ideas

### 1. Components are numbers (style vectors)

Brands, navigation archetypes, screen archetypes, blocks, font pairings and tones all
carry a vector over the same eight dimensions:
`energy, calm, warmth, minimalism, density, community, premium, playfulness` (0..1).

Generation is nearest-neighbour matching: `affinity = Σ (brand − ½)(archetype − ½)`.
"Make it bolder" is a nudge on the brand vector followed by a re-match.

Colour is **not** in the vector. It is derived from one brand colour in OKLCH and every
text/background pair is clamped to WCAG AA, so no edit can make text unreadable.

### 2. Diversity against similar brands

Two gyms with similar photos would get the same app. The generator adds a penalty for
choices already used by apps whose brand vector is close (`similarity⁴`, so only
near-twins really push). At fleet scale the Rust `genome fleet` command finds each
brand's k nearest brands; only those are passed as `others`.

```
fleet of 3000 gyms, k=8: Rust nearest-neighbour search 64 ms
no diversity     mean distance to nearest brand 0.112   structural clones 1029/3000
with diversity   mean distance to nearest brand 0.405   structural clones 43/3000
```

### 3. One core, many skins of *structure*

`src/domain/fitness` is UI-free: types, a backend port (`FitnessBackend`) with an
in-memory adapter, a pure session engine, pure insights, and one model hook per screen
intent (`useHomeModel`, `useSessionModel`, …). Archetypes only render models and emit
**intents** (`nav.go('session')`); the navigation archetype decides whether that is a
tab, a pushed page or a full-screen flow. Deep links and notifications would carry
intent ids, never routes, so moving a screen never breaks a link.

### 4. The owner edits through operations, never code

The chat turns an instruction into typed ops (`setNavArchetype`, `setScreenArchetype`,
`moveBlock`, `setPrimaryColor`, `nudgeStyle`, …). `applyOps` schema-checks each op,
applies it to a draft and runs the publish validator; an op that adds an error is
rejected and rolled back. Validation covers contrast, required screens (profile with
account deletion, legal) being reachable, nav capacity, feature gates and unknown
archetypes. Edited parts are **locked**, so a later "make it calmer" re-matches
everything except what the owner chose by hand.

The bundled parser is rule-based so everything runs offline. In production, ask an LLM
for `Op[]` JSON (see `ChatAdapter` in `src/engine/chat.ts`); the same validation applies.

### 5. Rust where it is heavy

`native/genome` (no dependencies beyond `png` and `serde`):

- `genome dna logo.png photo.png`: samples pixels, runs deterministic k-means++ in OKLab,
  picks the brand colour, measures lightness, colourfulness, warmth, contrast, detail and
  hue spread, and maps them to the style vector (formulas documented in `dna.rs`).
- `genome fleet brands.json --k 8`: multithreaded nearest-brand search for the diversity term.
- `genome samples dir`: renders the example logos and photos procedurally.

## Design rules

The style vector never sets pixels directly. It picks five design intents:
spacing density, corner shape, elevation (border, tone or shadow), type-scale
ratio and motion. `src/engine/design-rules.ts` derives every size from them:

- spacing on a 4 pt grid, with the space inside a group smaller than the space between groups;
- a modular type scale from a 16 px body, with line height shrinking as size grows;
- nested radii (inner = outer − padding) and a cap on pill shapes;
- touch targets of at least 44/48, and no text under 12 px.

`derivePalette` applies the colour rules before contrast clamping:

- neutrals tinted with the brand hue;
- tonal elevation when there are no borders;
- a lighter, less saturated accent in dark mode, and no pure black or white;
- danger chosen from Material's 2025 error-hue table, so a red brand keeps a distinct error colour;
- text that meets both WCAG 2.2 (4.5:1) and APCA (Lc 75 body, Lc 60 secondary).

Each rule has an id, a source link (Material 3, Apple HIG, WCAG, APCA, NN/g) and
a check. The generator builds apps so every rule holds; the validator re-runs
them after each chat edit and rejects edits that would break one. The tests
generate 600 random brands and check all of them.

## Patterns from successful apps

Style decides *which* parts a gym gets; `src/engine/patterns.ts` decides
*where* they go, using conventions we found by studying 15 leading fitness
and health apps (Strava, Oura, WHOOP, Hevy, Peloton, Duolingo…), 21 gym
member apps (Mindbody, PushPress, Orangetheory, PureGym…) and NN/g, Apple
and Android guidance. A catalog declares rules as data:

- `at-most` (one primary action per screen);
- `early` (today's action or score opens the home; the entry pass sits in the top three);
- `before` (scores before advice, action before social posts);
- `apart` (two progress visuals never stack);
- `needs` (a streak only appears with the action that keeps it);
- `nav-last` (Profile closes the tab bar).

The generator arranges blocks so every rule holds. The validator re-checks after each owner edit: hard rules (from platform guidance) block the edit, and conventions only warn. Navigation that hides destinations (hub, More sheet, top rail) now carries a score cost, because NN/g measured 57% use of hidden navigation against 86% for visible.

The research also added three home blocks:
- an entry pass derived on the device, so it works offline;
- gym news;
- gym challenges.

## Typefaces

Every app ships real fonts (all SIL Open Font License, via `@expo-google-fonts`),
never the device's fallback. The catalog has eight pairings, picked by the style
vector like everything else:

| Pairing | Display | Feels |
|---|---|---|
| forge | Barlow Condensed, caps | heavy, dense, energetic |
| athletic | Anton, caps | poster, sporty, loud |
| technical | Space Grotesk, caps | precise, data-led |
| plain | Inter | clean, minimal |
| geometric | Sora | modern, premium |
| editorial | Fraunces | calm, warm, crafted |
| luxe | DM Serif Display | high-end, quiet |
| rounded | Nunito | friendly, playful |

Each face carries measured glyph widths (`src/engine/fonts.ts`). The type
scale sizes headlines from them, so a wide face gets a smaller headline
instead of wrapping. The `display-fit` rule checks that a 24-character
greeting fits two lines on a 320 pt phone. An app loads only its own faces
and weights, before its first paint.

## Components and Shuffle

Components never hold a number or a colour of their own. Every size, gap, radius,
shadow, overlay and type weight is a named token in `DesignSystem.ui`
(`src/engine/design-rules.ts`): spacing roles (`hairline`, `tight`, `inline`,
`stack`, `inset`, `gutter`, `section`), one `leading` size for every row visual,
elevation levels with brand-tinted shadows, on-media colours for text over photos.
All of them come from the five design intents and the palette, and ten more rules
check them (spacing hierarchy, 4 pt sizes, concentric radius, icon optical size,
elevation order, on-photo contrast, sheet dimming, FAB clearance, press feedback).
`tests/no-literals.test.ts` fails the build if `src/archetypes` contains a numeric
or hex style literal, a string font weight or `theme.gap(n)`.

Which variant of each component an app uses is its **component genome**
(`src/engine/components.ts`). Atoms (surface, button, icon tile, chip, section
label) have only their own genes; molecules (card, list row, date tile, section
header) and organisms (photo hero, tab bar, top bar) also *use* other components.
A component's code is its prefix, one letter per gene, and a hash over the codes of
what it uses, so a new button shape changes the code of every hero and tab bar
built on it. Link rules keep a genome coherent: one shape family across
buttons, chips and tiles; surfaces that lift the way the brand does; at most one
accent-filled component besides the primary button; and so on.

### Elementary controls

The genome also covers the controls every mainstream kit ships (compared against
[Material 3](https://m3.material.io/components), [shadcn/ui](https://ui.shadcn.com/docs/components)
and [gluestack-ui](https://gluestack.io/ui/docs/components/all-components)), in
`src/archetypes/ui/controls.tsx`:

| Level | Components (genes) |
|---|---|
| Atoms | switch (track, thumb), checkbox (shape, mark), radio (style), slider (track, thumb), progress (track, ends), spinner (style), text field (style, label), badge (fill, shape), avatar (shape, fallback), divider (style) |
| Molecules | segmented control (style), search field (shape, clear), in-page tabs (indicator, width), banner (style), snackbar (tone, action), accordion (icon, open), empty state (align) |
| Organisms | bottom sheet (handle, header), dialog (actions, align) |

Ten more link rules, each with its source, keep them coherent with the rest:
fields fit the brand's elevation; segmented controls and tabs speak the same
selection language as chips and the tab bar; a slider and a progress bar share one
track; a checkbox never looks like a radio; avatars are never icon tiles; an
accordion does not use the navigation chevron when list rows do; a snackbar
separates from the page; a sheet always shows how to dismiss it; spacing dividers
only inside surfaces; still brands get no bouncing dots.

The default genome is not the first allowed option any more: `BRAND_FIT` maps the
design intents to the option a brand points at (a sharp, dense, bordered brand gets
square checkboxes, inside labels and outlined banners; a round, airy one gets
pills, round checks and centred empty states), and the rules still decide. 90% of
those preferences survive the rules across all 27 intent combinations, and opposite
brands differ in more than half their components. A genome stored before a
component existed is completed (`completeGenome`) without changing what it had.

The screens use them for real: settings (switches, reminder time radio, notify
checkboxes, kg/lb segmented, delete with a destructive dialog), search with an empty
state on Train, a snackbar with Undo after booking, tabs on Body, text fields in
coach chat and community, a session effort slider (RPE 1 to 10) and a confirm
before discarding a workout. `/?app=<id>&screen=gallery` shows every component of
that app's genome with its code and genes.

**Shuffle** (`generateSpec(..., { explore })`) asks for another layout the rules allow: a new seed lets
every structural pick land on any candidate close to the best score, and samples a
new genome atoms-first through the link rules. Colours, fonts, voice and design
intents stay locked, and the result must pass the validator or another seed is
tried.

## Same body plan, different bodies

Every person has one head and two arms, and no two people look alike. Biology
gets there with a fixed body plan, variation through regulation (how much,
where, when) rather than new parts, and strong selection against changes to
essential organs. The generator now follows the same split:

| Biology | Here |
|---|---|
| Body plan; missing limbs are rare because limb genes also build vital organs ([developmental constraint](https://en.wikipedia.org/wiki/Developmental_constraint)) | `engine/plan.ts`: organs every app has, and core journeys with a tap limit (home to a running workout in 2 taps, legal pages in 3, every flow has a way out). It walks the links screens really render (`links`, block `emits`) and the navigation's tap cost. Breaking it is **lethal**: an error that no option overrides |
| Polygenic traits, [developmental noise](https://en.wikipedia.org/wiki/Developmental_noise) (twins differ) | each gym develops its own component genome from its seed (brand fit kept 3 times in 4); small seeded noise in block order |
| [Allometry](https://en.wikipedia.org/wiki/Allometry): parts scale together | `tokens.proportion` scales all spacing at once, snapped to the 4 pt grid; touch and type floors are not scaled |
| [Canalisation](https://en.wikipedia.org/wiki/Canalisation_(genetics)) | a redesign ("no borders") keeps the genes that still fit and regrows the rest (`canaliseGenome`) |
| [Recombination](https://en.wikipedia.org/wiki/Genetic_recombination) | `engine/breed.ts`: a child app takes each module whole from one parent (navigation with destinations, a screen with its blocks, a component with its genes); development fills the rest; children that fail the gate are not born |
| [Plasticity](https://en.wikipedia.org/wiki/Phenotypic_plasticity) and [heterochrony](https://en.wikipedia.org/wiki/Heterochrony) | `engine/plastic.ts`: at runtime, home blocks move by the member's moment (morning, evening, a class today, back after time away) and stats wait until a member has sessions; pinned blocks never move and the stored spec is never written |
| [Face perception](https://en.wikipedia.org/wiki/Face_perception): same layout, identity in the details | `engine/phenotype.ts` measures difference by layer (structure, blocks, genome, proportions, voice) and only over parts that can vary |
| [Fluctuating asymmetry](https://en.wikipedia.org/wiki/Fluctuating_asymmetry) as a quality signal | `engine/quality.ts` scores 0..1: warnings, contrast margin above AA, component coherence, journey length, visible destinations; any error scores 0 |

Measured: across 500 random gyms, distinct component genomes went from 51 to
500, and the mean distance to the most similar app rose from 0.075 to 0.124.
The four example apps' closest pair is now 0.47 apart (genome alone 0.11 to
0.23); every one passes the body plan, and quality ranges 0.78 to 0.85.
`npm run forge` prints both distances and quality per app. Tests:
`tests/biology.test.ts` (lethal probes, 600 random gyms viable, children
viable, plasticity viable in 54 member contexts).

## Compared with other UI libraries

The component set was checked against seven popular libraries: shadcn/ui, HeroUI,
Mantine and Magic UI on the web; gluestack-ui, Tamagui, React Native Paper, React
Native Elements and HeroUI Native on React Native. Every mobile component that two or
more of them ship is here:

| Added | Also in |
|---|---|
| Select (opens a bottom sheet) | gluestack, Tamagui, HeroUI, shadcn, Mantine |
| Action sheet | gluestack, Tamagui (Menu), Paper (Menu), HeroUI Native |
| Floating action button | gluestack, Paper, RN Elements |
| Code input (OTP) | shadcn, HeroUI, Mantine, HeroUI Native |
| Number stepper | HeroUI, Mantine |
| Rating | RN Elements, Mantine, HeroUI |
| Avatar group | HeroUI, Magic UI |
| Calendar | shadcn, gluestack, HeroUI |
| Chip group (multi-select) | HeroUI TagGroup, Mantine Chip.Group |
| Number ticker | Magic UI, Mantine RollingNumber |
| Link | gluestack, HeroUI Native, Mantine |

Toast, alert and toggle group are covered by Snackbar, Banner and Segmented control.
Tooltip, popover, hover card, table, breadcrumb, pagination, menubar and kbd are left
out: they are desktop patterns (hover, pointer, wide screens). Each new component has
genes like the rest (a Select's trigger is a field or a chip, a calendar marks the
chosen day with a fill or a ring), so brands vary them too. The link rules between
these genes and the existing ones are the next step.

## The website

`src/site` (landing, showcase, docs). The showcase shows three of the four apps,
the three that differ most (pairwise phenotype distance ≥ 0.48), each next to the
logo and photo it came from. Tokens and rules stay out of the apps: they appear only
in the **network**, opened on request under the app (`src/site/Network.tsx`,
`src/library/graph.ts`): inputs → token groups → atoms → molecules → organisms, every
link found by experiment. Change an input and the change plays down the chain while
the app updates; hover a block to see its values and the components it reaches; click
it to pin it and list **every rule attached** (`src/library/rules.ts`): for a token,
the rules whose verdict changes when its values are nudged; for a component, the rules
its variants take part in, its own proportions, and the rules on the tokens it reads.
Nine token groups (touch-target minimum, z-order, text-scale caps…) are constants no
input moves; a test proves they do not vary.

Docs follow the common shape of React Native UI library docs (gluestack, Tamagui,
shadcn): getting started (introduction, installation, provider, theming), then one
page per component with a live preview and code tab, import, usage, the same code in
three brands, generated prop tables (prop, type, default, description) and
accessibility notes.

## Motion and reach, derived

**Motion** (`engine/motion.ts`). Every component declares the roles it moves with
(press, toggle, select, enter, exit, expand, fill, overlay in/out, push, fade,
pulse). A role's duration comes from how far its part travels (Material 3:
longer for further), and the distances come from the spacing and size tokens,
with the motion intent setting the tempo. Change one token and everything
related moves differently: airier spacing enters slower with a longer stagger,
a larger spacing scale pushes screens further and longer, round shapes get a
little spring and a deeper press, sharp ones never bounce, still brands and
reduce motion cut everything. Six motion rules gate every brand (press under
100 ms, further means longer, exits quicker than entrances, nothing over
500 ms but fills, list stagger within budget, still means still). The old
transition, spring, press and skeleton tokens are now read from this one source.
Renderers name a role, never a number: pages stagger in, progress fills,
selections settle, accordions reveal, snackbars slide.

**Reach** (`engine/plan.ts`). Sections are ranked by priority (catalog plus the
kind of business); the three most important must be one tap from home (an
error otherwise), and each app gets a priority-weighted mean of taps from
wherever the member is. The generator scores navigation models by the taps
they cost (a hub: 1 from home, 2 from elsewhere; a More sheet: 2 past four
tabs), and blocks that link to an important section left two taps away move
up the screen as shortcuts. Over 400 random gyms the weighted reach fell from
1.40 to 1.34 taps while all four navigation models stay in use.

## What makes a component good-looking

A hand looks good when it has the right parts (five fingers, a nail on each),
each part in proportion to the one it sits on (a nail not too big, well cut),
and definition (a trained arm reads better than a slack one). The design rules
already judged the whole body (grid, contrast, type scale); `engine/anatomy.ts`
judges each atom and molecule:

- **Anatomy**: the parts each component has and how many (a button: one label,
  at most one icon; a list row: one title, at most one supporting line and one
  trailing part; a tab bar: 3 to 5 tabs). Screen QA flags a short button label
  on two lines or a compact control with more than two icons.
- **Proportion**: 17 measured ratios with ranges from Material 3 and Apple HIG,
  e.g. a button about three times its label size tall, an icon filling about
  half its tile, initials two fifths of an avatar, a badge hugging its count,
  a card corner never much larger than its padding. Out of range is an error
  for every brand.
- **Definition**: a stat's number must dominate its label (at least 1.8 times).
- **Beauty**: how close each ratio sits to the centre of its range, shown per
  component in the gallery ("proportions 90%") and counted in the app's quality score.

Found and fixed while writing them: large icon tiles drew a 32 px icon in a
96 px tile (a third, now half), large avatars used title-size initials (now
sized to the avatar), and on the flattest type scale stat numbers were only
1.6 times their label (now at least twice). Long stat values step down one type
role instead of being cut off. Tests: `tests/anatomy.test.ts` (600 random brands).

## What real gym apps have (gap review)

A review against Strong, Hevy, Nike Training Club, Peloton, Strava, ClassPass,
Mindbody and white-label gym apps listed what this system could not do yet. Built:

| Gap | Now |
|---|---|
| No detail pages | `workout`, `exercise`, `log`, `program`, `class` detail intents with route ids (`nav.go('workout', { id })`, or `?screen=workout&id=…`) |
| No "last time" while lifting | the session HUD starts each set from the previous result, shows "Last time", flags a record, ends with a summary (minutes, sets, volume, new records) before the effort slider |
| No first-run setup | `welcome` flow (step by step, or one page by brand) asks goal, styles, reminder time and units; Home suggestions use the styles |
| Classes were a list of buttons | class page with description, coach profile, capacity, waitlist position and cancellation policy (late cancel confirms); timetable gets a week strip and a My bookings tab |
| No habit loop beyond a streak | achievements shelf, program enrolment with week progress and "next session", five-week calendar |
| Hand-built stat cards and strips | five new genome components: stat tile, shelf, step indicator, week strip, timeline (with brand-fit defaults and five link rules) |
| Members could not choose | light or dark per member (palette derived from the same brand colour; tests run every design rule on both), units everywhere |
| No motion between screens, no haptics | pushed screens slide, tab switches fade (durations from the brand's motion, `transition-by-depth` rule), haptics on confirmations; system reduce-motion and still brands get cuts |
| Text did not scale | Dynamic Type with per-role caps (`text-scales` rule), pull-to-refresh on Progress |

Deferred: memberships and payments (needs a real billing port), translations,
per-gym imagery, a notifications inbox.

## Screen QA

Token rules check the design system; they cannot see a label cut off by a long
workout name. `npm run shots` (with `npm run web` running) opens every screen of
every example app at phone size (`/?app=<id>&screen=<intent>` deep-links one),
scrolls through it, saves screenshots plus a contact sheet per app to `shots/`, and
audits what actually rendered:

| Check | Fails when |
|---|---|
| truncated | text is cut by an ellipsis or its box |
| split-figure | a short figure such as "93/170 g" breaks over two lines |
| offscreen | content is wider than the screen |
| tap-target | a button, tab or link is under 44 x 44 |
| font-sizes | a screen uses more than 6 text sizes |
| text-overlap | two visible texts are drawn on top of each other |
| contrast | visible text is under WCAG AA on the colour behind it |

Each finding was fixed where it came from, not per app: an `accentText` colour
token that reaches 4.5:1 on page, card and tint; a `Tap` primitive that gives every
small control a real 44 pt touch area (react-native-web ignores `hitSlop`); a type
scale where label, caption and micro share one size (rule `type-role-count`);
flows (the workout) own the whole screen in every navigation model; header actions
are short verbs. All four apps now audit at zero.

## Gym types

The owner states one fact outright: what kind of gym it is. A catalog
**profile** turns that into nudges on top of style matching, so two
CrossFit boxes still look different. Each profile sets:

- default features, which the gym's own settings override;
- which places earn a tab;
- which home screens and blocks it favours;
- rules of its own.

The fitness catalog has five, from the gym member app research:

| Type | Leads with | Always a tab |
|---|---|---|
| Big gym | entry pass, programs | – |
| Class studio | next class, timetable, packs | Classes |
| CrossFit box | today's WOD, leaderboard, whiteboard | Classes, Community |
| Personal training | coach note, plan, nutrition | Coach, Train |
| Yoga / pilates | today's classes, passes | Classes |

The owner can switch types in chat ("we're a crossfit box"). The old type's
defaults are swapped for the new one's, and settings the owner changed are kept.

## Layout

```
native/genome/          Rust: image -> DNA, fleet neighbours, sample images
src/engine/             domain-agnostic: vectors, colour, spec schema, generator,
                        operations, validator, chat parser
src/domain/fitness/     business logic: types, backend port, core store, session
                        engine, insights, model hooks, catalog (archetype vectors)
src/archetypes/         renderers: 4 navigation models, 19 screen archetypes, SVG charts, primitives
src/runtime/            AppRuntime, theme from tokens, intent router, tone copy
src/ui.ts               the public API of the UI library
src/library/            createBrand, shuffle, token graph, attached rules
src/docs/               docs content + generated api.json / deps.json
src/site/               the website: landing, showcase + network, docs
src/apps/               generated AppSpecs (committed so the app runs without Rust)
examples/brands/        brand inputs: brand.json + logo.png + photo.png
examples/minimal/       engine-only walkthrough with a non-fitness catalog
scripts/                forge (generate) and fleet (simulate) CLIs
```

## Adding to the space

- **A new archetype**: add its vector to `src/domain/fitness/catalog.ts` and a renderer to
  `src/archetypes/registry.tsx`. Every future app can now get it.
- **A new domain** (restaurant, clinic, school): write a catalog and model hooks for it;
  `src/engine` does not change.
- **A new gym**: add `examples/brands/<id>/{brand.json,logo.png,photo.png}` (the JSON from an
  AI model, or from `npm run forge`) and run `npm run apps`.

## Status and limits

This is a working experiment, not a product:

- The image → vector formulas are heuristics. A vision model could refine the vector; the
  matching does not care where it comes from.
- The example data is seeded and shared by all apps; a real deployment implements
  `FitnessBackend` against its API per tenant.
- Store distribution of many per-tenant binaries has policy implications (Apple
  guideline 4.2.6 expects template-generated apps to be published by the content owner's
  own developer account). appgenome only addresses how the apps are made.

## License

MIT
