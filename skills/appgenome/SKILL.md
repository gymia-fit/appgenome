---
name: appgenome
description: Build React Native / Expo screens and whole apps with the appgenome UI library, where the design (colours, type, spacing, shapes, component variants, motion) comes from one brand. Use whenever code imports from 'appgenome', or the user asks to build an app with their brand, their logo, or this library.
---

# Building with appgenome

appgenome is a React Native library (Expo and the web) whose whole design comes
from one brand. You write the screens and the logic; the brand decides how
every component looks. Your job is to use its components and tokens, never to
design around them.

## Set up

1. The library is not on npm. Copy its `src` into the app as `src/appgenome`
   and alias it: `"paths": { "appgenome": ["./src/appgenome/ui.ts"] }` in
   tsconfig.json (Expo reads it for Metro too), and exclude the web build from
   type checking: `"exclude": ["node_modules", "dist"]`. Install what it
   imports (the list is `src/appgenome/docs/deps.json`) and, as dev
   dependencies, `@types/react-dom`, plus `playwright` and `tsx` for the design check.
2. Make the brand once, at the root:
   ```tsx
   import { AppgenomeProvider, createBrand } from 'appgenome';
   const brand = createBrand({ name: 'Ledger', primary: '#0f8b8d' });
   export default function App() {
     return <AppgenomeProvider brand={brand}>{/* screens */}</AppgenomeProvider>;
   }
   ```
   With a brand JSON (from the logo, see reference/brand.md):
   `designFromJson(DesignBrandSchema.parse(json))`. Its `font` field pins the
   font pairing; `accent` the second colour (`secondary`, its old name, is still read).
   An app with its own structure (intents, screens, navigation) defines a
   domain with `defineDomain` and builds with `appFromJson(domain, json)`.

## Step 1: the palette

Colours come only from the logo (`primary`, `accent`).
`npx tsx skills/appgenome/scripts/palette.ts --primary "#…"` prints them. Screens are 60-30-10: 60% neutral (`bg`,
`surface`), 30% text, soft fills; 10% `brand` (main action). Other hues
fail `off-palette`.

## Rules that keep the design right

- **Everything from the library.** Screens are built from its components:
  `Page`, `Txt`, `Card`, `Row`, `Button`, `ListGroup` / `ListRow`,
  `Field`, `StatTile`, `LineChart`, `Sheet`, `AppNav`... (reference/components.md).
  Reach for a plain `View` only for layout around library parts.
- **No literal design values** (colours, sizes, paddings, radii, shadows,
  durations). Read them from `useTheme()`
  (`theme.colors.*`, `theme.ui.space.*`, `theme.shape.*`, `theme.type.*`;
  reference/theme.md). The build and the design check flag literals.
- **Text is `Txt` with a variant** (display, title, headline, body, label,
  caption, micro, number, stat). Never set fontSize or fontFamily yourself.
- **One primary action per screen** (`Button` default kind). The rest are
  secondary or ghost.
- **Ask questions with `Field`**, not a hand-picked control: `ask="toggle"`,
  `"pick"`, `"multi"` or `"amount"`, with its `label` (text: `TextField`).
  The brand picks the control and keeps each label by its field.
- **Navigation is `AppNav`** with tabs and at most one main action; it becomes a
  tab bar, an M3 navigation bar or a side menu by platform. Tab labels are one
  short word (10 characters at most: "Activity", not "Transactions") so five
  fit on a phone without being cut.
- **Filled surfaces:** inside `Card tone="accent"` text and icons take the
  accent's own ink by themselves; do not pass a `color` there.
- **Long lists use `List`** (virtualised). Large drawings go in `ZoomView`.
  Overlays: `Sheet`, `Dialog`, `ActionSheet`. A sheet scrolls and spaces
  its content: put fields straight in, never in a `ScrollArea`.
- **Data has its own components; show the state, not just the number.**
  Something against a limit (a budget, a quota, a goal) is `Meter`: it says
  what is left or how far over, the share, and turns warning or danger by
  itself. A whole in parts is `Breakdown` (colours from the brand; never a hex
  per category, use `seriesColors` for your own charts). More than four filters
  is `FilterBar` (one line and a More sheet), never a wall of chips. A card in a
  state takes `Card status`; a number in a state `StatTile tone`, with
  `caption` for the fact that explains it ("of 1,600 planned").
- **Icons by name** (reference/icons.md); money: `Price` / `formatPrice`;
  moving numbers: `NumberTicker`.
- **Every platform:** `AppgenomeProvider platform="ios" | "android" | "web"`
  draws the same app as each platform expects (a URL param can pick it on the web).
- **Promo images** (store screenshots, TikTok, Instagram): recipe "Store
  screenshots and social posts"; export with scripts/export-promo.ts.
- **Accessibility:** every pressable has a label; touch areas come from
  `theme.ui.hit` (use `Tap` around custom pressables).

## Check your work (required: you are not done until it passes)

1. `npx tsc --noEmit` passes.
2. `npx expo export --platform web --output-dir dist` succeeds.
3. `npx tsx skills/appgenome/scripts/check-app.ts` opens the build in Chrome at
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
   with `content-removed`. Only the person can waive a removal
   (.appgenome/content-waivers.json); do not edit either file yourself.
5. In your final report, give the last check's result (errors, warnings).

## Polish by eye: tuning (optional)

When a screen passes the check but a part still looks off, change that part's
look through tuning (`npm run tune`), never with a style of your own. Read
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
- reference/theme.md, icons.md: the theme's tokens, icon names.
- reference/usage.md: each component's rules; read before using one.
- reference/rules.md: the check's rules, if a fix is not enough.
- reference/brand.md: the brand JSON prompt.
