# Gaps found building the todo example

What the todo app needed, what appgenome offered, what the example does instead
(all inside `examples/todo/`), and the library change I'd suggest. Ordered by how
much each one cost. Sections marked **Fixed in library** have since been fixed in
`src/`, and this example now uses the fix.

## 1. The brand JSON and the prompt only fit gyms

**Fixed in library.** `DesignBrandSchema` (name, tagline, primary, scheme, vector: no gym fields), `DESIGN_BRAND_PROMPT` (asks for the logo only), `parseDesignBrandJson` (also reads a fitness brand and leaves its gym part out) and `designFromJson`, which builds against a one-screen `DESIGN_CATALOG`, so a todo spec carries no gym navigation or screens. `AppgenomeProvider` takes `catalog`. The fitness `BRAND_PROMPT`, `brandFromJson` and `parseBrandJson` now live in `src/domain/fitness` (built on `defineDomain`); the provider and `createBrand` default to `DESIGN_CATALOG`. The example uses the design half throughout, and the sample brands no longer set `"profile": null`.

- **Needed:** a brand for a todo app, written by Claude from a logo.
- **Library:** `BrandJsonSchema` has `profile: "bigbox" | "boutique" | "crossfit" | "pt" | "yoga"` and
  `features` limited to gym features (`classes`, `checkin`, `nutrition`, ...). `BRAND_PROMPT` asks for
  "one photo of the place" and which gym features the business offers. `brandFromJson` always runs
  `generateSpec` against `fitnessCatalog`, so every todo brand also gets gym navigation, gym screens
  and gym copy tone that a non-gym app never reads. `AppgenomeProvider` imports the fitness catalogue too.
- **Did:** show `BRAND_PROMPT` as it is (the user-facing steps call the photo optional). The sample
  brands set `"profile": null` and leave `features` out. A pasted reply with gym features still
  validates, it is just ignored.
- **Suggest:** split the brand into a domain-free design part (`name`, `tagline`, `primary`, `scheme`,
  `vector`) and an optional domain part. Export `DESIGN_BRAND_PROMPT` and
  `designFromJson(brand) → AppSpec` (or a `Theme`) that needs no catalogue. Keep the fitness prompt
  and schema as one domain module.

## 2. Closed icon set, and unknown names pass silently

**Fixed in library.** `IconName` is a typed union, every `icon` prop takes `IconName | LucideIcon` (drawn with the brand's stroke and ends), an unknown name from data warns in development, and inbox, list, cart, flag, tag, settings, image, copy and work are built in. `Glyph` is gone: `look.tsx` maps each list to a name or a lucide icon, and `Icon` draws it. `Pressy` is exported too.


- **Needed:** inbox, list, briefcase, cart, flag (priority), tag, settings, image, copy.
- **Library:** `Icon`, `IconTile`, `IconButton`, `EmptyState`, `TabBar`, `Fab` and `ActionSheet` take
  `icon: string` and look it up in a fixed map of fitness glyphs. An unknown name **compiles and quietly
  draws the Sparkles icon** instead.
- **Did:** `look.tsx` has a `Glyph` that draws lucide icons the way `Icon` does, using the exported
  `iconStrokeOf` and the `icon` gene's line ends. Anything that only takes a name uses the nearest
  built-in one: tabs are `home` (Today), `classes` (Upcoming), `menu` (Lists), `progress` (Stats) and
  `profile` (You). There is no settings glyph, so the settings tab is called "You".
- **Suggest:** type icon names as a union (`IconName`) so typos fail to compile. Let every `icon` prop
  also take a component (`icon: IconName | LucideIcon`), or export `registerIcons({...})`. Export the
  internal `Pressy` press feedback too.

## 3. No bare check mark, and rows have no "done" state

**Fixed in library.** `Checkbox labelHidden` draws the box alone (the label is read out only), and `ListRow done` strikes and dims the title and reports `aria-checked`. `ListRow accessibilityLabel` overrides the name. `CheckMark` is gone from `parts.tsx`. Still open: the default accessible name is the title only (kept, so existing callers do not change), and there are no swipe actions.

- **Needed:** a round mark on the left of a task row that completes it, while tapping the row opens it.
- **Library:** `Checkbox` always draws its label next to the box and makes the whole thing one tap
  target. `ListRow` has no done or muted state: no strike-through and no dim title. Its accessible
  name is only the `title`, so the subtitle (due date, list, steps) is never read out.
- **Did:** `CheckMark` in `parts.tsx` uses the same tokens (`ui.icon`, `shape.checkbox`, the
  `checkbox` gene, `track.line`) and wraps the mark in `Selectable`, so it moves with the brand's
  select motion. Done tasks say "Done" in the subtitle.
- **Suggest:** `Checkbox` with `labelHidden` (like `SearchField`, which already does this), or export
  a `CheckMark`. Give `ListRow` a `done`/`muted` prop and an `accessibilityLabel` override that
  defaults to title + subtitle. Swipe actions on `ListRow` (complete, delete) would be the next ask.

## 4. Things that exist but are not exported

**Fixed in library.** `useSnackbar`, `ScreenTitle`, `todayLine`, `Bars`, `Pressy` and `haptic` are exported, and `BackButton` takes `onPress`. The example uses `useSnackbar` in `Shell.tsx`, `ScreenTitle` + `todayLine` instead of `Heading`, `BackButton` inside `BackBar`, `Bars` on Stats, and `haptic` when a task is completed.


- `useSnackbar` (controls.tsx): exactly the show-with-Undo state I needed. I wrote my own in
  `nav.tsx`/`Shell.tsx`.
- `ScreenTitle` and `todayLine` (kit.tsx): the large title with a date over it. I rebuilt it as
  `Heading` in `parts.tsx`.
- `BackButton` (nav/shared.tsx): it is tied to the library's router (`useNavActions`), so it can't be
  used outside `AppRuntime`. I rebuilt it as `BackBar` from `Tap` + `Icon`.
- `Bars` (primitives.tsx): a bar chart is the honest chart for "done per day". I used `LineChart`.
- `haptic` (blocks.tsx): unused, so no haptic on completing a task.
- **Suggest:** export them. Make `BackButton` take `onPress`.

## 5. Navigation pieces assume the library's router

**Fixed in library** (the top bar part). `TopBar title=` draws a header, and `Brandmark` draws a monogram when there is no logo (and takes `name`). The shell shows `Brandmark` as soon as there is a brand, and `TopBar title="My tasks"` before.


- **Needed:** tabs plus a stack of detail screens, written by the app.
- **Library:** `TabBar` and `TopBar` are drawing-only and worked well (see Worked well). But `TopBar`
  has only `leading`/`trailing` slots and no centred title. `Brandmark` reads the logo from the
  provider and **draws an empty `<Image>` when no logo was given** (unless the `top-bar` gene says
  name only).
- **Did:** a small navigator in `nav.tsx`. The top bar title is `Brandmark` only when a logo has
  been dropped; otherwise it is plain `Txt`.
- **Suggest:** `TopBar title=`, and have `Brandmark` skip the image when there is no logo.

## 6. No layout-size tokens for app-level layout

**Partly fixed in library.** `ui.layout: { phone, readable, maxContent, sheet }` follows density, and `AppgenomeProvider frame="phone"` draws the phone column (and opens sheets and dialogs inside it on the web). `PHONE_COLUMNS` and the shell's width maths are gone. Still open: no `scrollBox` or `art` token, so `layoutOf` keeps the prompt box, art and drop zone sizes.

- **Needed:** a phone-width column on a wide web window, a max height for the scrolling prompt box,
  and a size for illustrations and the drop zone.
- **Library:** every token is a component size. There is nothing like `layout.maxContent` or
  `layout.scrollBox`.
- **Did:** `layoutOf(theme)` in `look.tsx` builds each one from the nearest token:
  `column.wide × 4` (phone width), `chart.md + chart.md` (prompt box), `orb.core` (art),
  `ring.lg` (drop zone). They follow the brand's density but mean nothing semantically, and
  `PHONE_COLUMNS = 4` is the one number I had to pick myself.
- **Suggest:** `ui.layout: { maxContent, readable, scrollBox, art }`, derived from density like the rest.

## 7. Floating things don't know about each other

**Fixed in library.** `Page` has `fab`, `snackbar` and `footer` slots, stacked footer → snackbar → fab with no overlap, and pads the content so the last row clears them. `Snackbar` takes `offset` when used on its own. The manual FAB offset maths in `Shell.tsx` is gone: the shell hands the fab and snackbar to each screen's `Page` (`Screen` in `parts.tsx`).


- **Library:** `Fab` has no position of its own (`alignSelf: 'flex-start'`). `Snackbar` is absolute
  at `bottom: gutter` of whatever contains it. Put them in the same corner and the snackbar covers
  the FAB.
- **Did:** `Shell.tsx` places the FAB itself and raises it while a snackbar shows, adding up tokens
  (`gutter + gutter + hit + inline`).
- **Suggest:** a `Screen` or `Overlay` layout with `fab` and `snackbar` slots that stack them, or a
  `placement` prop on `Fab` plus an exported snackbar height.

## 8. Text and sheet controls are thin

**Mostly fixed in library.** `TextField` takes a `ref` and passes `autoFocus`, `maxLength`, `keyboardType`, `returnKeyType`, `onSubmitEditing`, `autoCapitalize`, `autoComplete` and `secureTextEntry` through; `error` takes a list (shown as bullets). Quick add focuses the title on open. `Sheet` scrolls under a token max height (`ui.layout.sheet`) and avoids the keyboard. Still open: `Page` has no ref or `scrollTo`.

- `TextField`: no `ref`/`autoFocus` (quick add can't focus the title on open), no `maxLength`,
  `returnKeyType`, `keyboardType` or `autoCapitalize`. `error` is one string, so several brand errors
  are joined into one paragraph.
- `Sheet`: no scrolling, no max height and no keyboard avoidance. Long content runs off small
  screens. I kept quick add to four rows for that reason.
- `Page`: no ref or `scrollTo`. After picking something at the bottom (a sample brand) the screen
  can't scroll back up to the result. That is partly why tapping a sample applies it straight away.
- **Suggest:** forward refs and the common `TextInput` props. Let `error` take `string[]`. Make
  `Sheet` content scroll with a max height and keyboard avoidance. Give `Page` a ref.

## 9. Motion has an "enter" but no "leave"

**Fixed in library.** `Exit show={...} onExited={...}` plays the enter frames backwards on the `exit` role and then unmounts. A completed row now ticks, leaves, and only then moves to "Done today".

- **Needed:** a completed task to tick, then leave the list.
- **Library:** `Enter`, `Staggered` and `Selectable` cover arriving and choosing. Nothing animates a
  row out (the `exit` role exists in the motion tokens, but no component uses it).
- **Did:** the mark fills at once (`Selectable`). The row stays for
  `theme.ui.motion.roles.select.duration` ms, then the task moves to "Done today" (rows there `Enter`).
- **Suggest:** an `Exit`/`Presence` wrapper driven by the `exit` role, and `onDone` callbacks on
  `Enter`/`Selectable`.

## 10. Charts and dates

- **Fixed in library:** `LineChart` and `Sparkline` take `accessibilityLabel` and use a per-instance gradient id (`useId`), so two charts on a page no longer clash.
- Before: `LineChart` had no accessible name, no axis or labels, and a fixed gradient id (`"area"`). Two charts
  on one web page (the chart plus a `StatTile` sparkline on Stats) end up with duplicate ids. I wrapped
  it in an `accessible` View with a spoken summary and drew the date labels with `Txt`.
- **Fixed in library:** done per day is now `Bars` (a count per day is a bar each).
- `Calendar`: no way to clear a date, no min or max, locale fixed to `en`, and weeks always start on
  Monday. "Clear the date" is a separate ghost button.
- `WeekStrip` takes pre-formatted strings (`weekday`, `day`) instead of dates, and has no "tap again
  to deselect".
- List colours: `theme.series` (accent ± 25° hue) plus `success`/`danger`/`textMuted` give about six
  usable list colours, and none has a name to show ("Second", "Third"). **Suggest:** a categorical
  palette of 6–8 named, contrast-checked hues per brand.

## 11. Smaller notes

- **Fixed in library:** the provider takes `strings` (Undo, Cancel, Close, Back, Clear, Choose, step and stepper wording), and measured components (`Shelf`, `Calendar`, `Grid`, `StatTile`) fall back to a default width when a test DOM reports none.
- `AppgenomeProvider` renders `fallback` (default `null`) until fonts load, so on first paint the app
  (and every nested preview) is blank for a moment. A default fallback that draws `bg` would look
  calmer.
- The test environment: happy-dom's `querySelector` breaks on an apostrophe in an attribute value
  (`[aria-label="Claude's reply"]`), so the test matches labels by hand. Not a library issue, but
  worth knowing for anyone writing UI tests here.

## 12. A dropped logo did not change the look

**Fixed in library.** Dropping a logo only set the image; the colours stayed on whatever brand was on, so a blue-to-green logo changed nothing until the Claude steps were done. Now `paletteFromPixels` (pure: drops transparent, near-white and near-black pixels, buckets the rest and ranks them by population times saturation), `paletteFromImageUrl` (web: a 64 px offscreen canvas; plain errors for broken or unreadable images) and `brandFromLogoColours` (style numbers guessed from the colour: saturated reads livelier, muted calmer, orange-red warmer) turn the logo into a design brand on the spot. Step 1 applies it at once, shows "Colours from your logo" with swatches and an app name field (the file name to start), and finishes with "Use these colours". Claude is now "Fine-tune with Claude", an optional refinement.

- Still open: the guess reads colour only. Type, shape and density come from the colour's mood, not from the logo's letterforms; Claude reading the whole logo is the way to get those. Native builds cannot pick files, so the flow there still goes through the paste step.

## Worked well

- **Restyling a live app.** App state sits above `AppgenomeProvider`, so applying a brand swaps the
  whole design (type, shape, controls, motion) without losing a task. `brandFromJson` is fast enough
  to run on every paste.
- **Nested providers.** Each sample brand card and the paste preview are wrapped in their own
  `AppgenomeProvider`, so each shows itself in its own look next to the current app's look. One line,
  and it made the "Make it yours" step much better.
- **`parseBrandJson`** handles code fences and gives path-based errors. They were easy to turn into
  plain words (`friendlyErrors` in `brands.ts`).
- **`Field ask=`** is the best idea in the library. Settings, filters, sort, priority and tags are all
  questions, and the brand picks segments, chips, radios, menus, switches or steppers. Typed options
  (`Field<Priority>`) flowed through without casts.
- **Tokens are complete enough** that every style in this folder reads from the theme. The
  `no-literals` scanner is reused in `tests/todo.test.tsx` and passes for the example. `theme.series`,
  `theme.shape.*`, `theme.lift` and `theme.surface` covered everything else.
- `Dialog` (destructive confirm wording), `EmptyState`, `Snackbar` with an action, `StatTile` (trend by
  gene), `Ring`, `ProgressLine`, `WeekStrip`, `Calendar` and `StepIndicator` dropped straight in, and
  carry the right ARIA roles and states. The example's a11y checks pass on four screens.
- Exporting `iconStrokeOf` made the extra glyphs match the library's own icons.
