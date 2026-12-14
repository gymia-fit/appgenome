# appgenome engine: the designer, in layers

Status: **proposal**, agreed direction 2026-12-13. Nothing here is implemented
yet unless it says so. Written against `origin/main` at 5d07b5f.

## Why

A front-end developer who works from a designer's mock gets the screens and a
set of rules, and then has to guess the rest: which animation, what the button
does while it saves, how an error shows up, what the empty list looks like,
how the same screen should feel on iOS, Android and the web. That guessing is
where apps stop looking designed.

appgenome's engine takes the designer's place, **including the part the mock
leaves out**. It decides every UI and UX question by the rules a good designer
follows. It never decides business logic.

Today the engine does much of this, but in one fused pass: `generateSpec`
(`src/engine/generate.ts`) picks navigation, screens, blocks, variants and
tokens together from one brand colour and a style vector. Structure and look
can't be changed, checked or explained separately, the sitemap is only
checked (`src/app-dir/sitemap-rules.ts`) and never designed, and button
emphasis lives as hard-coded colours inside `Button` `kind`
(`src/archetypes/ui/primitives.tsx`). This document splits that work into the
steps a designer takes, in order.

## The boundary

| The engine decides (the designer) | The developer decides |
|---|---|
| Sitemap, flows, navigation per platform | Data, API calls, persistence |
| Each screen's regions, blocks and which action matters most | Validation and business rules |
| Colour, type, shape, depth, icons, imagery, voice | What an action does (its handler) |
| **Behaviour**: transitions, feedback, haptics, gestures, content entering | |
| **States**: empty, loading, error, success, offline, permission | |
| Platform adaptation, accessibility, marketing pages | |

The two sides meet at **named actions and states**. The developer writes the
logic; the engine draws everything around it:

```tsx
// Developer: what it is, how important it is, what it does.
<Action id="save" rank="high" run={saveWorkout} />

// Engine, per platform and brand: the button's look, what it shows while
// saveWorkout runs, the success feedback (iOS: check + light haptic;
// Android: snackbar), how an error appears, and the transition that follows.
```

The developer never picks a colour, a duration, an easing curve or a spinner.

## How a designer works

1. **Goals**: who it is for, their top tasks, the business goal, platforms,
   languages, accessibility level.
2. **Content and objects**: the things the app holds, their fields, real copy
   and voice. Content comes before layout.
3. **Flows**: each task start to finish, including first run, empty, error and
   permission paths.
4. **Sitemap and navigation**: built from the objects and flows.
5. **Wireframes**: regions, hierarchy and action ranking per screen, in grey,
   with no brand.
6. **Visual language**: colour, type, shape, depth, icons, imagery, motion.
   It needs only the brand, so it runs in parallel with steps 2–5.
7. **Components** with all their states: where structure and look first meet.
8. **Behaviour**: how things move, respond and give feedback.
9. **High-fidelity screens, platform adaptation, accessibility, handoff.**

Designers loop back: finished screens expose weak hierarchy (back to
wireframes), component states expose missing colour roles (back to colour),
a platform breaks the navigation (back to the sitemap), real content breaks a
layout (back to wireframes). The engine's equivalent is running the checks
after every layer, not once at the end.

## The layers

Each layer is a pure function with a typed output stored in the spec, can be
locked or overridden, and has its own checks, so a problem points at one
layer.

| Layer | Input | Output (stored in the spec) | Decided by | Depends on |
|---|---|---|---|---|
| **L0 Intent** | The brief | `intent`: audience, ranked tasks, platforms, surfaces, locale, accessibility | Developer / AI | — |
| **L1 Structure** | L0 + domain | `objects`, `flows`, `sitemap` (nodes, priority), `content` (voice, inventory) | **Engine** from the domain | Domain |
| **L2 Screen layout** | L1 | Per screen: `regions`, `blocks`, `actions[{ id, rank, tone }]`, `states` | Engine (domain archetypes) | Domain |
| **L3 Visual language** | Brand facts only | `palettes`, `roles`, `type`, `shape`, `depth`, `icons`, `imagery`, `motion` intent | Brand + engine defaults | Brand |
| **L4 Components** | L3 + platform | Recipes: component × emphasis × tone × state → roles | Engine | Platform |
| **L4b Behaviour** | L2 + L3 + platform | Recipes: action / state change → transition, feedback, haptic, gesture | Engine | Brand + platform |
| **L5 Platform resolution** | L1–L4b | Resolved per platform, not stored (or cached like today's `platforms`) | Platform profile | Platform |
| **L6 Checks** | Every layer | Report + fingerprint | Engine + brand `rules` (may only tighten) | — |

**Three dimensions, not layers.** Every layer from L1 to L5 is resolved along:

- **platform**: iOS, Android, web;
- **surface**: app, marketing;
- **mode**: scheme (light/dark) × contrast level × reading direction × text size.

**Independence rules.** A brand change must not touch L1–L2. A domain change
must not touch L3. A platform change touches only L4–L5. These are testable
and should be tests.

### L1 Structure: the engine designs the sitemap

Decision: the engine **generates the sitemap**, from the domain. That needs
`defineDomain` (`src/engine/domain.ts`) to describe what exists, never how it
works:

- **objects** and their fields (a class has a time, a coach, a capacity);
- **tasks**, with how often and how important they are (book a class: daily,
  critical);
- **relations** between objects (a booking belongs to a class).

That is what a designer asks for in a kickoff, and it is still not business
logic. From it the engine derives flows, the sitemap (pages and their
priority) and the navigation pattern per platform. The existing sitemap rules
(depth ≤ 3, ≤ 5 core sections in a bottom bar, no vague labels) become checks
on the engine's own output. App folders (`src/app-dir`) remain a way to lock
or override parts of the generated sitemap.

### L2 Screen layout: action rank is structure

Which action matters most is decided here, not when drawing. Each screen (and
each sheet or dialog) lists its actions with a **rank**: `high`, `medium` or
`low`. Today `ScreenSpec` has no actions and `navigation.primaryAction` is
global.

**Emphasis budget per scope** (screen, sheet, dialog):

- at most **1 high** action, at most **2 medium**, the rest low;
- actions in the top bar are always low;
- a floating action button counts as the high action;
- count distinct actions, not buttons: a marketing page that repeats the same
  call to action in each section still has one primary action.

The design check currently counts `data-kind="primary"` buttons; it should
count distinct action ids by rank.

Every screen also declares its **states**: empty, loading, error, offline,
permission. A screen without them fails L6.

### L3 Visual language: palettes, then roles

Needs only the brand, so it can be computed before or alongside structure.

**Palettes** are tone ramps in OKLCH: `brand`, `accent` (optional; the second
brand colour), `neutral` (tinted toward the brand), `success`, `warning`,
`danger`. Keep the existing contrast correction (`src/engine/color.ts`): tone
steps alone do not guarantee contrast in OKLCH.

**Roles** (about 24, up from 13 in `ColorTokensSchema`), named
`brand / accent / neutral`, never `secondary`:

```
bg, surface, surfaceRaised, surfaceSunken
onSurface, onSurfaceMuted, outline, outlineStrong (3:1), focus, scrim
brand, onBrand, brandContainer, onBrandContainer, brandText
accent, onAccent, accentContainer, onAccentContainer
success | warning | danger, on*, *Container, on*Container
```

Migration from today's tokens is mostly renames:

| Today | New |
|---|---|
| `accent` | `brand` |
| `onAccent` | `onBrand` |
| `accentSoft` | `brandContainer` |
| `accentText` | `brandText` |
| `secondary` | `accent` (also the brand input: `accent` in brand.json and `createBrand`; `secondary` is still read and stored as `accent`) |
| `surfaceAlt` | `surfaceSunken` |
| `border` | `outline` |
| `text` / `textMuted` | `onSurface` / `onSurfaceMuted` |

New: `on*Container`, `warning`, status containers, `outlineStrong`, `focus`,
`scrim`, `surfaceRaised`. Every role is resolved per mode, so light, dark and
AA/AAA come from the same palettes. This is a breaking change to the spec:
`specVersion: 2` with a migration from version 1.

L3 also owns icons (set, weight), imagery (treatment, crop, overlay), voice
(`copy.tone` today) and the brand's **motion intent** (tempo, bounciness),
which `src/engine/motion.ts` already derives.

### L4 Components: emphasis and tone are separate

Today's `kind = primary | secondary | ghost | danger` mixes two things. Each
component gets two axes:

- **emphasis**: `high | medium | low`, from the action's rank in L2;
- **tone**: `brand | neutral | danger`. A destructive action can be high or
  low emphasis.

"Secondary" never names both a colour and a button. A medium-emphasis button
uses the brand hue, quieter; it does not switch to the accent colour.

Button recipe (tone `brand`):

| Emphasis | Background / text | iOS | Android | Web | Marketing |
|---|---|---|---|---|---|
| high | `brand` / `onBrand` | filled | filled | solid | large solid call to action |
| medium | `brandContainer` / `onBrandContainer` | tinted | tonal | outline | outline |
| low | none / `brandText` | plain | text | link or ghost | link with arrow |

Tone `danger` swaps in the danger family; tone `neutral` uses
`surfaceSunken` / `onSurface`. Every component defines every state (rest,
hover, pressed, focus, disabled, busy).

**Strictness.** Developers set only rank and tone; the engine picks the
treatment. One clearly named escape hatch exists for real edge cases, and the
check reports every use of it.

### L4b Behaviour: what the mock leaves out

The layer a developer used to guess. It depends on the brand (energetic or
calm), the platform (iOS springs or Material motion) and the screen layout
(what moves where). `src/engine/motion.ts` (durations from distance and size,
motion roles) and `src/engine/behaviour.ts` (animation catalogue, controls
chosen by the question's shape) already hold part of it; the change is that
behaviour becomes a recipe attached to **actions and state changes**, not
only to components.

- **Navigation transitions**: push, modal sheet, cross-fade between tabs,
  shared element from a list item to its detail.
- **Action feedback**: pressed, busy (spinner inside the button, size kept),
  success (check, haptic on iOS, snackbar on Android), error (inline message,
  input shake).
- **Content entering**: staggered list entrance, skeleton or spinner, pull to
  refresh.
- **Gestures**: swipe actions, drag to dismiss, long-press menus.
- **Reduced motion**: every movement has a fade-only or still fallback.

### L5 Platform resolution

Structure is stored platform-neutral (destinations with priority, actions
with rank). Late resolution turns them into a tab bar or side menu, filled or
tinted buttons, FAB or bar action, using the platform profile
(`src/engine/platform-profile.ts`) floors: 44 pt touch, 16 px body, 4 pt grid.

### L6 Checks

Each layer has its own rules, run as soon as the layer is produced:

| Layer | Checks |
|---|---|
| L1 | every top task reachable in few taps, no orphan pages, sitemap rules |
| L2 | emphasis budget, required states, one main heading |
| L3 | contrast per role pair (WCAG / APCA), gamut, type floors |
| L4 | all states defined, 3:1 control boundary, visible focus |
| L4b | reduced-motion fallback, duration limits, no motion on first paint |
| L5 | touch target, safe areas, navigation pattern allowed on the platform |

Brand `rules` may tighten these, never loosen them.

## Marketing: a second surface in the same spec

Decision: one spec, two surfaces. Marketing shares L0 intent, content facts
and L3 visual language with the app. It has its own L1 (a story structure:
hero → proof → features → price → call to action, plus SEO), its own type
scale (display sizes), and its own emphasis rule (one primary action, which
may repeat per section).

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | Who designs the sitemap? | The engine generates it from the domain's objects and tasks |
| 2 | Colour role names | `brand / accent / neutral`, not Material 3 names; `specVersion: 2` |
| 3 | Marketing | Same spec, second surface |
| 4 | Button emphasis | Rank and tone only; engine picks the treatment; one named escape hatch |
| 5 | Business logic | Never in the engine |

## Open questions

- Medium emphasis on the web: outline (web convention) or tonal (same as
  mobile)? Current lean: outline.
- How iOS 26 glass button styles map onto the emphasis ladder (not verified).
- Tertiary palette: opt-in only, or derived when the brand has one colour?
- How much of the generated sitemap an app folder may override before the
  engine's checks stop applying.

## Suggested order of work

1. **Action rank + emphasis budget** (L2 + L4): add `actions` to the screen
   spec, split `Button` into emphasis × tone, make the check count action ids.
   Small, visible, and it turns the one-primary rule from a lint into a
   guarantee. *First part done:* `Button` takes `emphasis`, `tone` and
   `action` (`src/archetypes/ui/emphasis.ts`), screens may declare ranked
   `actions` (validated by `checkActions`), and the design check counts
   distinct actions (`one-primary`, new `medium-budget`). *Second part
   done:* pages and blocks declare ranked `actions` (catalog and app
   folders), the generator merges them per screen and demotes extras
   (`rankActions`), the validator rejects undeclared ones (`action.unknown`),
   and screens read the ranking with `useAction(intent, id)`. *Third part
   done:* actions may name the screen `state` they show in (a session's
   `set`, `rest`, `done`), and each state gets its own budget; the built-in
   fitness screens declare their actions and read them with `useActions`.
   The todo and shop examples stay on explicit `kind`: their screens are not
   in a catalog yet, so there is no spec to rank them. They move over with
   the generated sitemap (item 5).
2. **Colour roles v2** (L3): palettes → roles, renames, `specVersion: 2` and
   its migration. *Done:* 31 roles (`COLOR_ROLES` in `src/engine/color.ts`),
   every pair in `CONTRAST_RULES`. `upgradeSpec` (`src/engine/migrate.ts`)
   renames a version 1 palette, keeps every value it had (and the
   fingerprint, so the logo stays), and derives only the new roles; the
   validator, the generator's `previous` and both providers run it. The
   brand container is the brand hue again; selection (the tab bar's pill, a
   chosen chip) uses the accent container, so a second colour still shows
   (Material 3 puts its navigation indicator and filter chips there too).
   Medium danger buttons get the danger container instead of an outline.
3. **Behaviour recipes** (L4b) for actions and states. *Done.*
   action feedback. `theme.ui.feedback` (`src/engine/feedback.ts`) holds the
   recipe per brand and platform: a spinner only past 300 ms and then for at
   least 500 ms, a check and a success haptic, a failure glyph, an error
   haptic and (iOS only) a shake; a still brand or reduce motion never moves
   or buzzes. `Button` runs it when `onPress` returns a promise (no double
   runs, size kept, read out to screen readers); rules `busy-delay` and
   `shake-small`. *Done too:* screen transitions
   (`src/engine/transitions.ts`): the router records the move (push, back,
   switch) and the engine picks push / back / tab / flow / flowClose in the
   platform's idiom (iOS trailing-edge push and rising flows, Android
   shared-axis, a short web slide), rules `back-quicker` and `tab-no-travel`;
   gestures (`src/engine/gesture.ts`, `theme.ui.gesture`): platform touch slop,
   swipe commit and flick speed, long-press time, how a dismissed item leaves,
   used by the snackbar, swipe row and tooltip, rules `slop-under-commit` and
   `long-press-time`; content on the screen the app opens with is in place, not
   animated (`FirstPaint`). Later: shared element from a list item to its
   detail, drag to dismiss sheets.
4. **Split `generateSpec`** into the layer functions, with the independence
   tests. *Done:* `designLayer` (L3 colour and intent), `structureLayer` (L1),
   `screensLayer` (L2), `voiceLayer` (type and tone), called in a fixed order so
   every issued spec stays byte-identical; `tests/layers.test.ts` checks that a
   brand change leaves L1-L2 alone, a domain change leaves L3 alone, and a
   platform change leaves L1-L3 alone.
5. **Domain object model + generated sitemap** (L1). *Done:*
   `src/engine/model.ts`. A `DomainModel` lists objects (fields, `belongsTo`)
   and tasks (verb browse / view / create / run / manage, frequency,
   importance). `sitemapOf` designs the pages: home; a section per browsed
   object; an item under its collection or the item it belongs to; create
   flows from the collection, run flows from the item; settings under the
   account. Priority comes from frequency + importance (daily + critical =
   10). The primary action is the most important daily flow, and every core
   task gets a tap budget from home. `catalogFromModel` turns it into a catalog
   (a plain layout per page until the domain draws its own, linking its
   children, and home linking any journey the hierarchy leaves over budget).
   `defineDomain({ model })` checks the catalog holds every page, and
   `checkGeneratedSitemap` runs the sitemap rules on the engine's own output.
   Later: fitness and the example apps written as models.
6. **Marketing surface.** *Done:* `src/engine/marketing.ts` +
   `MarketingPage`. `marketingSpec(spec, facts, model?)` uses the same brand and
   its own story (hero → proof → features → pricing → FAQ → closing, leaving
   out what the business has nothing for). Each section's layout is picked by
   the brand's style vector. It has a display type scale (body 16/18 px,
   display up to 72 px on the 4 px grid), one primary action repeated where it
   helps and counted once, a second way in at medium, and SEO title and
   description cut at a word. Features come from the domain model's most
   important tasks when the business lists none. Rules `story-order`,
   `one-primary-action`, `seo-title`, `seo-description` and `readable-body`.
   Example at `?app=marketing`, checked by the design check.
