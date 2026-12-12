# appgenome: component gaps vs Flutter (Material 3 + Cupertino) and shadcn/ui

Research 2026-12-12; for the build status see §0. Baseline: `gymia-fit/appgenome` at `feat/side-nav` (12f8e5c), files
`src/engine/components.ts`, `src/engine/behaviour.ts`, `src/docs/content.ts`, `src/ui.ts`.
No library code was changed.

Sources read:

- Flutter Material widget catalog: https://docs.flutter.dev/ui/widgets/material
- Flutter Cupertino catalog: https://docs.flutter.dev/ui/widgets/cupertino
- shadcn/ui components: https://ui.shadcn.com/docs/components
- Material 3 components: https://m3.material.io/components (read in a browser, 38
  entries): app bars, badges, buttons, button groups, extended FAB, FAB menu, FAB, icon
  buttons, segmented buttons, split button, cards, carousel, checkbox, chips, date pickers,
  time pickers, dialogs, divider, lists, loading indicator, progress indicators, menus,
  navigation bar, navigation drawer, navigation rail, radio button, **scroll fields** (M3's
  wheel picker), search, bottom sheets, side sheets, sliders, snackbar, switch, tabs, text
  fields, toolbars, tooltips.
- Apple HIG components: https://developer.apple.com/design/human-interface-guidelines/components
  (read through its JSON data in a browser), by category:
  - Content: charts, image views, text views, web views.
  - Layout and organization: boxes, collections, column views, disclosure controls,
    labels, lists and tables, lockups, outline views, split views, tab views.
  - Menus and actions: activity views (share sheet), buttons, context menus, edit menus,
    Home Screen quick actions, menus, pop-up buttons, pull-down buttons, menu bar,
    toolbars (iOS 26 folds the navigation bar into toolbars).
  - Navigation and search: path controls, search fields, sidebars, tab bars, token fields.
  - Presentation: action sheets, alerts, page controls, panels, popovers, scroll views,
    sheets, windows.
  - Selection and input: color wells, combo boxes, digit entry views, image wells,
    pickers, segmented controls, sliders, steppers, text fields, toggles.
  - Status: activity rings, gauges, progress indicators, rating indicators.
  - System experiences: Live Activities, notifications, widgets, App Shortcuts and others.
    These are OS surfaces. Note that HIG has **no in-app toast**: status goes in a banner
    inside the screen or in a system notification.
- react-native-reusables: https://reactnativereusables.com/docs (read in a browser, 30
  entries): accordion, alert, alert dialog, aspect ratio, avatar, badge, button, card,
  checkbox, collapsible, context menu, dialog, dropdown menu, hover card, input, label,
  menubar, popover, progress, radio group, select, separator, skeleton, switch, tabs, text,
  textarea, toggle, toggle group, tooltip. It has no toast, sheet, date picker, carousel
  or table, so on native the shadcn column is only as wide as this list.

Found in the browser read and added to the table below: M3 scroll fields; HIG gauges,
activity rings, token fields, digit entry, page controls and share sheet (activity view).

Platform shorthand: **W** web, **A** Android, **I** iOS.

## 0. Status: what was built (2026-12-12)

Built on branch `docs/component-gaps`, on top of `feat/platform-design` (abd7c36).
The research sections below are kept as written. Where the build differs from a
sketch, this section is the source of truth.

| Rank | Gap | Built as | Notes |
| ---- | --- | -------- | ----- |
| 1 | Toast system | `snackbar` genes `place` (bottom, top, corner), `many` (replace, queue), `status` (icon, none); `useSnackbar().show(message, undo?, tone?)` | `many` is replace/queue, not stack/expand. Firm on Android: bottom, one at a time, words only. |
| 2 | Menu | `menu` organism: `surface` (popover, sheet), `icons` (leading, trailing, none), `destructive` (grouped, red); `<Menu>` | The popover opens in its own layer, so cards don't clip it. No context-menu long-press yet. |
| 3 | Date, time and wheel pickers | `time-picker` molecule: `style` (wheel, field, slots), `present` (inline, sheet); `<TimePicker>` | No clock dial. Date picking stays on `calendar`. |
| 4 | Top bar large title | done by the platform work (`top-bar.title`, `top-bar.back`) | — |
| 5 | Swipe actions | `swipe-row` molecule: `reveal` (icon-label, icon, label), `fill` (solid, tonal); `<SwipeRow>` | The actions are also the row's accessibility actions. |
| 6 | Pull to refresh | `refresh` atom: `tint` (accent, muted); `<RefreshScroll>` | — |
| 7 | Chat | `chat` organism: `bubble`, `mine`, `theirs`, `sender`; `<ChatThread>` | Solid bubbles count toward the accent budget. |
| 8 | Skeleton | `skeleton` atom: `shimmer` (pulse, still), `ends` (round, square) | — |
| 9 | Carousel | `carousel` organism: `layout` (peek, full), `pager` (steps, none); `<Carousel>` | No autoplay. |
| 10 | Field suffix | `text-field.unit` (inside, outside); `TextField unit="kg"` | — |
| 11 | Inset grouped list | `list-row.group` (plain, inset); `<ListGroup>` | — |
| 12 | Side-nav modes | `nav-rail` organism: `labels` (always, active), `action` (none, fab); `<NavRail>` | The modal drawer mode is not built. |
| 13 | FAB menu | `fab-menu` molecule: `items` (pills, icons); `<FabMenu>` | A separate component, so `fab` itself is unchanged. |
| 14 | Data table | `table` organism: `rows` (lines, striped, plain), `header` (sticky, plain); `<DataTable>` | — |
| 15 | Chart genes | `chart` molecule: `line`, `fill`, `grid`, `dots`; rings follow `progress.ends` | — |
| 16 | Tooltip | `tooltip` atom: `tone` (inverse, surface); `<Tooltip>` | — |
| 18–19 | Combobox, command palette | `combobox` (`results`, `multi`), `command` (`place`, `groups`); `<Combobox>`, `<CommandPalette>` | — |
| 20 | Breadcrumb, pagination | `breadcrumb.separator`, `pagination.style`; `<Breadcrumb>`, `<Pagination>` | Pagination marks the current page the way the tabs do. |
| 22–23 | Button group, toggle | `button-group.join` (spaced, connected), `toggle.on` (tonal, solid); `<ButtonGroup>`, `<IconToggle>` | — |

**Rules added:** 22 genome rules (toast, inset groups, units, skeleton, chart, menu, time,
chat, carousel, tooltip, table, separator, rail, connected group) and 26 `PlatformRule`s
in `src/engine/platform.ts`. Every one cites M3, the HIG or shadcn/ui.

**Not built yet:**

- popover and hover card (17)
- side sheet and bottom toolbar (21–22)
- split button
- the side-nav modal drawer
- context-menu long-press
- Kbd, code block and the other docs-only items (24)
- cross-cutting rules `one-floating-language` and `one-overlay-scrim` (§5). The existing
  `tooltip-tone-agrees` rule covers part of the first.

## 1. What appgenome has today

`COMPONENTS` (genes in order of default preference) plus the behaviour groups in `BEHAVIOURS`.

| Level     | id                   | Genes                                                                                                                      |
| --------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| atom      | surface              | fill (outlined, tonal, raised, flat); corner (lg, md, xl, sm)                                                              |
| atom      | button               | shape (rounded, pill, square); icon (leading, none)                                                                        |
| atom      | icon-tile            | shape (squircle, circle, square); fill (soft, solid, outline)                                                              |
| atom      | chip                 | shape (rounded, pill, square); fill (tonal, outline)                                                                       |
| atom      | text (section label) | label (caps, title)                                                                                                        |
| atom      | switch               | track (pill, rounded); thumb (plain, icon)                                                                                 |
| atom      | checkbox             | shape (rounded, square, circle); mark (check, fill)                                                                        |
| atom      | radio                | style (dot, ring)                                                                                                          |
| atom      | slider               | track (thin, thick); thumb (round, bar)                                                                                    |
| atom      | progress             | track (thin, thick); ends (round, square)                                                                                  |
| atom      | spinner              | style (ring, dots)                                                                                                         |
| atom      | text-field           | style (outlined, filled, underline); label (above, inside)                                                                 |
| atom      | badge                | fill (soft, solid); shape (pill, rounded, square)                                                                          |
| atom      | avatar               | shape (circle, squircle, square); fallback (initials, icon)                                                                |
| atom      | divider              | style (hairline, inset, space)                                                                                             |
| atom      | step-indicator       | style (dots, dashes, bar, numbers); marker (stretch, grow, ring, sub, solid); trail (fill, current); caption (none, count) |
| atom      | fab                  | shape (circle, squircle, square); label (icon, extended)                                                                   |
| atom      | link                 | underline (always, pressed)                                                                                                |
| atom      | rating               | glyph (star, heart); empty (outline, muted)                                                                                |
| atom      | number-ticker        | change (count, fade)                                                                                                       |
| molecule  | card                 | header (inline, stacked)                                                                                                   |
| molecule  | list-row             | divider (inset, full, none); trailing (chevron, none)                                                                      |
| molecule  | date-tile            | layout (stacked, badge)                                                                                                    |
| molecule  | section-header       | action (link, chevron)                                                                                                     |
| molecule  | segmented            | style (sliding, outlined, underline, solid); mark (none, check, dot)                                                       |
| molecule  | search               | shape (field, pill); clear (icon, text)                                                                                    |
| molecule  | tabs                 | indicator (underline, pill, sub, dot, tonal, outline); width (fill, hug); track (line, none)                               |
| molecule  | banner               | style (tonal, bar, outlined)                                                                                               |
| molecule  | snackbar             | tone (inverse, surface); action (text, button)                                                                             |
| molecule  | accordion            | icon (chevron, plus); open (one, many)                                                                                     |
| molecule  | stat-tile            | layout (stacked, inline); trend (arrow, spark, none)                                                                       |
| molecule  | week-strip           | today (fill, ring); marks (dot, count)                                                                                     |
| molecule  | timeline             | rail (line, dots); time (leading, above)                                                                                   |
| molecule  | empty-state          | align (center, start)                                                                                                      |
| molecule  | number-stepper       | layout (inline, split); buttons (tonal, outline)                                                                           |
| molecule  | otp-input            | cell (box, underline); group (none, split)                                                                                 |
| molecule  | select               | trigger (field, chip); mark (check, radio)                                                                                 |
| molecule  | chip-group           | layout (wrap, scroll); selected (fill, check)                                                                              |
| molecule  | avatar-group         | overlap (stack, spaced); overflow (count, none)                                                                            |
| organism  | calendar             | selected (fill, ring); weekdays (letter, short)                                                                            |
| organism  | action-sheet         | layout (list, grid); cancel (separate, inline)                                                                             |
| organism  | photo-hero           | align (bottom, center); scrim (gradient, band); aspect (wide, tall)                                                        |
| organism  | tab-bar              | indicator (pill, underline, dot, topline, solid); labels (always, active); icon (outline, fill-active)                     |
| organism  | side-nav             | indicator (pill, tonal, bar, dot, sub, bold); header (caps, title, muted); rail (line, none)                               |
| organism  | top-bar              | brand (logo-name, name)                                                                                                    |
| organism  | shelf                | peek (edge, inset); card (wide, tall)                                                                                      |
| organism  | sheet                | handle (bar, none); header (title, title-close)                                                                            |
| organism  | dialog               | actions (inline, stacked); align (start, center)                                                                           |
| behaviour | field                | toggle / pick / multi / amount → which control asks the question                                                           |
| behaviour | motion               | enter, press, select, expand, overlay, stagger                                                                             |
| behaviour | icon                 | weight, ends, family                                                                                                       |
| behaviour | glyph                | one form per meaning (chat, profile, more, …)                                                                              |

Exported from `src/ui.ts` **without genes** (so the brand cannot vary them yet): `Skeleton`,
`ScreenTitle`, `IconButton`, `LineChart`, `Ring`, `Sparkline`, `Price`, `Grid`, `Swatch`,
`BackButton`, `Brandmark`.

Design intents the rules can read: `shape` (sharp, soft, round), `density` (compact,
regular, airy), `elevation` (border, tone, shadow), `motion` (snappy, gentle, still),
`typeRatio`.

## 2. Comparison table

✅ has it, 🟡 partly (a nearby component or no genes), ❌ missing. "Need" = platforms where a
gym/studio app, its web docs or a gym-admin dashboard actually use it.

| Component                                         | Flutter Material (M3)                          | Flutter Cupertino / HIG                          | shadcn/ui                         | appgenome                                     | Need           |
| ------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ | --------------------------------- | --------------------------------------------- | -------------- |
| Button (filled/tonal/outlined/text)               | Common buttons                                 | CupertinoButton                                  | Button                            | ✅ button                                     | W A I          |
| Icon button                                       | IconButton                                     | CupertinoButton (icon)                           | Button (icon)                     | 🟡 `IconButton`, no genes                     | W A I          |
| Button group / split button                       | Button group, split button                     | (toolbar groups)                                 | Button Group                      | ❌                                            | W A            |
| Toggle / toggle group                             | (icon button toggle, segmented)                | —                                                | Toggle, Toggle Group              | 🟡 segmented                                  | W              |
| FAB                                               | FloatingActionButton, extended                 | — (HIG: none)                                    | —                                 | ✅ fab                                        | A (W)          |
| FAB menu (speed dial)                             | FAB menu                                       | —                                                | —                                 | ❌                                            | A              |
| Segmented control                                 | SegmentedButton                                | CupertinoSlidingSegmentedControl                 | (Toggle Group)                    | ✅ segmented                                  | W A I          |
| Checkbox / radio / switch / slider                | ✅                                             | CupertinoCheckBox/Radio/Switch/Slider            | ✅                                | ✅                                            | W A I          |
| Text field                                        | TextField                                      | CupertinoTextField, TextFormFieldRow             | Input, Textarea, Label, Field     | ✅ text-field (no multiline gene)             | W A I          |
| Input group (prefix/suffix, "kg")                 | (InputDecoration prefix/suffix)                | —                                                | Input Group                       | ❌                                            | W A I          |
| OTP input                                         | —                                              | —                                                | Input OTP                         | ✅ otp-input                                  | W A I          |
| Select / native select                            | DropdownMenu                                   | CupertinoPicker in popup                         | Select, Native Select             | ✅ select                                     | W A I          |
| Combobox / autocomplete                           | Autocomplete, DropdownMenu (filter)            | —                                                | Combobox                          | ❌                                            | W (A I)        |
| Search                                            | SearchBar / SearchAnchor                       | CupertinoSearchTextField; HIG search in nav bar  | (Command)                         | ✅ search (no placement gene)                 | W A I          |
| Command palette (⌘K)                              | —                                              | —                                                | Command                           | ❌                                            | W              |
| Chip / chip group                                 | Chip (assist, filter, input, suggestion)       | —                                                | Badge/Toggle                      | ✅ chip, chip-group                           | W A I          |
| Badge                                             | Badge                                          | (tab badge)                                      | Badge                             | ✅                                            | W A I          |
| Avatar / group                                    | CircleAvatar                                   | —                                                | Avatar                            | ✅                                            | W A I          |
| Card                                              | Card (elevated, filled, outlined)              | —                                                | Card                              | ✅                                            | W A I          |
| List row                                          | ListTile                                       | CupertinoListTile, ListTileChevron               | Item                              | ✅ list-row                                   | W A I          |
| Grouped list (inset grouped)                      | —                                              | CupertinoListSection, FormSection (insetGrouped) | —                                 | ❌ (no group gene)                            | I (A W)        |
| Divider                                           | Divider                                        | (separators)                                     | Separator                         | ✅                                            | W A I          |
| Accordion / collapsible                           | ExpansionTile                                  | —                                                | Accordion, Collapsible            | ✅ accordion                                  | W A I          |
| Tabs                                              | TabBar (primary, secondary)                    | —                                                | Tabs                              | ✅ tabs                                       | W A I          |
| Bottom navigation                                 | NavigationBar                                  | CupertinoTabBar / TabScaffold                    | —                                 | ✅ tab-bar                                    | A I            |
| Navigation rail                                   | NavigationRail                                 | (iPad sidebar)                                   | —                                 | ❌                                            | A (tablet) W   |
| Navigation drawer (modal)                         | NavigationDrawer                               | —                                                | Sheet/Drawer                      | 🟡 side-nav persistent only                   | A W            |
| Sidebar (persistent)                              | NavigationDrawer (standard)                    | HIG sidebar                                      | Sidebar                           | ✅ side-nav (branch)                          | W (I iPad)     |
| Top app bar                                       | AppBar (small, center, medium, large)          | CupertinoNavigationBar                           | —                                 | 🟡 top-bar (brand gene only)                  | W A I          |
| Large title / collapsing bar                      | SliverAppBar.large                             | CupertinoSliverNavigationBar                     | —                                 | ❌                                            | I A            |
| Bottom app bar / toolbar                          | BottomAppBar, toolbars                         | HIG toolbar                                      | —                                 | ❌                                            | A I            |
| Breadcrumb                                        | —                                              | —                                                | Breadcrumb                        | ❌                                            | W              |
| Pagination                                        | —                                              | —                                                | Pagination                        | ❌ (step-indicator is a pager)                | W              |
| Navigation menu / menubar                         | MenuBar                                        | —                                                | Navigation Menu, Menubar          | ❌                                            | W              |
| Menu / dropdown                                   | MenuAnchor, PopupMenuButton                    | HIG pull-down menu                               | Dropdown Menu                     | ❌                                            | W A I          |
| Context menu (long press / right click)           | (MenuAnchor)                                   | CupertinoContextMenu                             | Context Menu                      | ❌                                            | I W (A)        |
| Action sheet                                      | —                                              | CupertinoActionSheet                             | —                                 | ✅ action-sheet                               | I (A)          |
| Bottom sheet                                      | BottomSheet, modal                             | CupertinoModalPopup, HIG sheet                   | Drawer (vaul)                     | ✅ sheet                                      | A I (W)        |
| Side sheet                                        | Side sheet                                     | —                                                | Sheet (side)                      | ❌                                            | W (A tablet)   |
| Dialog / alert dialog                             | AlertDialog, full-screen dialog                | CupertinoAlertDialog                             | Dialog, Alert Dialog              | ✅ dialog (no destructive gene)               | W A I          |
| Popover                                           | (MenuAnchor)                                   | HIG popover                                      | Popover                           | ❌                                            | W (I iPad)     |
| Tooltip                                           | Tooltip (plain, rich)                          | — (HIG: help tags on mac)                        | Tooltip                           | ❌                                            | W (A)          |
| Hover card                                        | —                                              | —                                                | Hover Card                        | ❌                                            | W              |
| Snackbar                                          | SnackBar                                       | —                                                | Toast (sonner)                    | ✅ snackbar (single, bottom)                  | A W            |
| Toast stack (sonner)                              | —                                              | —                                                | Toast / Sonner                    | ❌                                            | W              |
| Top banner notification (iOS style)               | MaterialBanner (inline)                        | HIG: system banner, no app toast                 | Alert                             | 🟡 banner (inline only)                       | I              |
| Alert (inline callout)                            | MaterialBanner                                 | —                                                | Alert                             | ✅ banner                                     | W A I          |
| Progress (linear / circular)                      | Linear/CircularProgressIndicator               | CupertinoActivityIndicator                       | Progress, Spinner                 | ✅ progress, spinner; 🟡 `Ring` no genes      | W A I          |
| Loading indicator (expressive)                    | LoadingIndicator (shape morph)                 | —                                                | Spinner                           | 🟡 spinner (ring, dots)                       | A              |
| Skeleton                                          | —                                              | — (HIG: placeholder)                             | Skeleton                          | 🟡 `Skeleton`, no genes                       | W A I          |
| Empty state                                       | —                                              | HIG: ContentUnavailableView                      | Empty                             | ✅ empty-state                                | W A I          |
| Date picker                                       | DatePicker (docked, modal, input)              | CupertinoDatePicker (wheel), HIG inline/compact  | Date Picker                       | 🟡 calendar only (no field/popover/wheel)     | W A I          |
| Time picker                                       | TimePicker (dial, input)                       | CupertinoDatePicker time, CupertinoTimerPicker   | —                                 | ❌                                            | W A I          |
| Wheel picker (values, e.g. kg/reps)               | Scroll fields (M3)                             | CupertinoPicker; HIG pickers                     | —                                 | ❌                                            | I A            |
| Calendar                                          | (CalendarDatePicker)                           | —                                                | Calendar                          | ✅ calendar                                   | W A I          |
| Carousel                                          | CarouselView (hero, multi-browse, uncontained) | — (HIG: page control)                            | Carousel                          | 🟡 shelf (scroll), step-indicator (pager)     | A I W          |
| Pull to refresh                                   | RefreshIndicator                               | CupertinoSliverRefreshControl                    | —                                 | ❌                                            | A I            |
| Swipe actions on rows                             | (Dismissible)                                  | HIG swipe actions                                | —                                 | ❌                                            | I A            |
| Scrollbar / scroll area                           | Scrollbar                                      | CupertinoScrollbar                               | Scroll Area                       | ❌ (not a design gene)                        | W              |
| Data table                                        | DataTable, PaginatedDataTable                  | —                                                | Table, Data Table                 | ❌                                            | W              |
| Chart                                             | —                                              | HIG charts (Swift Charts)                        | Chart (Recharts)                  | 🟡 `LineChart`, `Sparkline`, `Ring`, no genes | W A I          |
| Gauge / activity ring                             | (circular progress)                            | HIG gauges, activity rings                       | —                                 | 🟡 `Ring`, no genes                           | I A W          |
| Chat bubble / message list                        | —                                              | —                                                | Bubble, Message, Message Scroller | ❌                                            | W A I          |
| Resizable panels                                  | —                                              | —                                                | Resizable                         | ❌                                            | W (dashboards) |
| Aspect ratio                                      | AspectRatio                                    | —                                                | Aspect Ratio                      | (layout, not a gene)                          | —              |
| Kbd                                               | —                                              | —                                                | Kbd                               | ❌                                            | W docs         |
| Code block                                        | —                                              | —                                                | Code Block                        | ❌                                            | W docs         |
| Typography                                        | Text themes                                    | —                                                | Typography                        | ✅ via tokens + text                          | W A I          |
| Token field (values as chips in a field)          | Input chip in TextField                        | HIG token fields                                 | (Combobox multiple)               | ❌                                            | W (I A)        |
| Digit entry (PIN / code)                          | —                                              | HIG digit entry views                            | Input OTP                         | ✅ otp-input                                  | W A I          |
| Page control (pager dots)                         | (carousel indicator)                           | HIG page controls                                | (Carousel dots)                   | ✅ step-indicator                             | A I W          |
| Share sheet                                       | (system)                                       | HIG activity views                               | —                                 | (OS-owned; trigger is a button)               | —              |
| Live Activity / ongoing notification (rest timer) | (Android ongoing notification)                 | HIG Live Activities                              | —                                 | (OS surface, outside the app UI)              | I A            |
| Text selection toolbar, magnifier                 | system                                         | system                                           | —                                 | (OS-owned)                                    | —              |

## 3. Missing components, ranked

Score: value for a gym/studio member app first, then the gym-admin dashboard and the web
docs. "Cheap" = mostly genes on an existing component.

| Rank | Component                                                                       | Why it matters here                                                                                                                                     | Platforms    | Cost                                        |
| ---- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------- |
| 1    | **Toast / floating message system** (sonner stack, M3 snackbar, iOS top banner) | Every booking, check-in and saved workout confirms with one; today it is a single bottom snackbar on all three platforms, which reads as Android on iOS | W A I        | cheap (extend snackbar)                     |
| 2    | **Menu / dropdown + context menu**                                              | "…" on class cards, cancel booking, share, report; long-press on iOS, right-click on web dashboards                                                     | W A I        | new organism                                |
| 3    | **Date picker + time picker + wheel picker**                                    | Booking, schedule edits, body-weight / reps / rest entry; calendar alone cannot ask "07:30" or "82.5 kg"                                                | W A I        | new molecule (reuses calendar)              |
| 4    | **Top bar: large title + collapse + scroll edge**                               | First thing a member sees on iOS; current top-bar varies only the brand mark                                                                            | I A W        | cheap (genes on top-bar)                    |
| 5    | **Swipe actions on rows**                                                       | Cancel booking, delete set, mark done in a workout log                                                                                                  | I A          | genes on list-row + rule                    |
| 6    | **Pull to refresh**                                                             | Schedule, feed, leaderboard                                                                                                                             | I A          | small atom                                  |
| 7    | **Chat bubbles / message list**                                                 | Per-gym chatbot is part of the generated-app plan; coach messages                                                                                       | W A I        | new organism                                |
| 8    | **Skeleton (genes)**                                                            | Already exported; loading lists without a brand-shaped skeleton look generic                                                                            | W A I        | cheap                                       |
| 9    | **Carousel** (paged hero, class gallery, coach photos)                          | Shelf scrolls freely; no snapping hero carousel with pager                                                                                              | A I W        | new organism (reuses shelf, step-indicator) |
| 10   | **Input group / suffix field** (kg, min, €)                                     | Units everywhere in a gym app                                                                                                                           | W A I        | genes on text-field                         |
| 11   | **Grouped list (inset grouped)**                                                | Settings, profile, membership screens on iOS                                                                                                            | I (A W)      | gene on list-row / card                     |
| 12   | **Navigation rail + modal drawer** (side-nav modes)                             | Tablet check-in kiosks, web app between phone and desktop widths                                                                                        | A W (I iPad) | genes on side-nav                           |
| 13   | **FAB menu (speed dial)**                                                       | "Log workout / log meal / check in" from one button on Android                                                                                          | A            | genes on fab                                |
| 14   | **Data table**                                                                  | gym-admin: members, payments, attendance                                                                                                                | W            | new organism                                |
| 15   | **Chart genes** (`LineChart`, `Sparkline`, `Ring`)                              | Progress screens, admin dashboard; exported with no brand variation                                                                                     | W A I        | genes only                                  |
| 16   | **Tooltip**                                                                     | Dashboard icons, chart points, truncated labels                                                                                                         | W (A)        | small atom                                  |
| 17   | **Popover / hover card**                                                        | Dashboard filters, member preview on hover                                                                                                              | W            | small organism                              |
| 18   | **Combobox / autocomplete**                                                     | Pick exercise from 1,000+, pick member in admin                                                                                                         | W A I        | molecule (search + select)                  |
| 19   | **Command palette**                                                             | Web docs search, admin quick actions                                                                                                                    | W            | organism (reuses search, list-row, dialog)  |
| 20   | **Breadcrumb + pagination**                                                     | Docs, admin tables                                                                                                                                      | W            | atoms                                       |
| 21   | **Side sheet**                                                                  | Admin edit-in-place, iPad detail                                                                                                                        | W (A)        | gene on sheet                               |
| 22   | **Bottom toolbar / button group / split button**                                | Workout player controls, editor toolbars                                                                                                                | A I W        | molecule                                    |
| 23   | **Toggle (icon toggle)**                                                        | Favourite, follow, mute                                                                                                                                 | W A I        | atom                                        |
| 24   | Kbd, code block, resizable, scroll area, navigation menu, menubar               | Docs site and admin polish only                                                                                                                         | W            | low                                         |

Out of scope as genes: aspect ratio, magnifier, text-selection toolbars, scroll behaviour.
These are layout or OS-owned, not brand decisions.

## 4. Proposed genes and rules

Conventions follow `components.ts`: options listed in default preference order, a
`BRAND_FIT` entry per gene, and `GenomeRule`s with `id`, `title`, `source`, `check`.

**Platform input.** Many rules below differ by platform. Today `GenomeRule.check` takes
`(g, intent)` only. The sketches assume the parallel per-platform work adds a platform
argument or a `platform` field (written `p` below, values `'web' | 'android' | 'ios'`).
If that work picks another shape, only the signature changes. Where a rule needs no
platform it is written in today's form.

### 4.1 Floating messages (extend `snackbar`, rank 1)

Keep one component so tone stays consistent, and add placement and stacking:

```ts
{ id: 'snackbar', code: 'SN', label: 'Snackbar / toast', level: 'molecule', uses: ['surface', 'button', 'icon-tile'],
  genes: {
    tone: ['inverse', 'surface'],                 // existing
    action: ['text', 'button'],                   // existing
    /** Where it floats in: bottom (M3 snackbar, sonner default), top (iOS-style banner), corner (web, bottom-right). */
    place: ['bottom', 'top', 'corner'],
    /** Several at once: replace the last one (M3), stack them collapsed (sonner), or list them all expanded. */
    stack: ['replace', 'stack', 'expand'],
    /** A status icon (check, warning) before the text, or none. */
    status: ['icon', 'none'],
    /** Width: full width minus margins (phone), or fits its text (desktop toast). */
    width: ['fill', 'hug'],
  } }
```

BRAND_FIT: `place` by platform (android bottom, ios top, web corner); `stack:
byMotion('stack', 'stack', 'replace')`; `status: byDensity('icon', 'icon', 'none')`;
`width` by platform.

Rules:

- `toast-place-fits-platform`: "Messages float in where the platform puts them: bottom on
  Android, top on iOS, a corner on wide web." Source: m3.material.io/components/snackbar/guidelines;
  HIG notifications. `p === 'ios' && place === 'bottom' && g['tab-bar']` → "bottom toast
  over an iOS tab bar"; `p !== 'web' && place === 'corner'` → "corner toast on a phone".
- `toast-clears-fab`: "A bottom message sits above the FAB and tab bar, never under them."
  Source: M3 snackbar specs. Layout rule; in the genome: `place === 'bottom' &&
g.fab?.label === 'extended' && width === 'fill'` → message must lift the FAB (runtime
  audit check, not only a gene check).
- `toast-still-replaces`: "Still brands replace a message; they don't stack or fan them
  out." `intent.motion === 'still' && stack !== 'replace'`.
- `toast-expand-needs-room`: "Only wide web layouts list every message." `stack ===
'expand' && p !== 'web'`.
- `toast-status-not-alone`: "A status icon never carries the meaning alone: the text says
  it too" (WCAG 1.4.1). Content-level audit rule.
- `floating-message-separates` (existing) extends to toasts unchanged.

### 4.2 Menu and context menu (rank 2)

```ts
{ id: 'menu', code: 'MN', label: 'Menu', level: 'organism', uses: ['surface', 'list-row', 'divider', 'sheet'],
  genes: {
    /** How it opens: a popover by its trigger (M3 menu, web dropdown, iOS pull-down), or a bottom sheet. */
    surface: ['popover', 'sheet'],
    /** Icons before the items, after them (iOS), or none. */
    icons: ['leading', 'trailing', 'none'],
    /** How a destructive item stands apart: red text, red in its own group, or both. */
    destructive: ['red', 'grouped'],
    /** Long-press: lift the item with a preview (iOS context menu), or open the menu only. */
    preview: ['lift', 'none'],
  } }
```

Rules:

- `menu-icons-fit-platform`: "Menu icons trail on iOS and lead on Android and web."
  Source: HIG menus; M3 menus specs. `p === 'ios' && icons === 'leading'`, `p !== 'ios' &&
icons === 'trailing'`.
- `menu-destructive-apart`: "Destructive items sit apart: red, and last." Source: HIG
  menus. `destructive` reads its own option; runtime audit checks order.
- `menu-matches-surface`: "A popover menu lifts the way surfaces do: shadow on raised
  brands, a border on bordered ones." Source: M3 elevation. Derived styling; rule fails
  when `surface === 'popover' && intent.elevation === 'tone'` and no border or shadow is
  available (tone-only popovers disappear on the page).
- `menu-preview-motion`: "Still brands don't lift a preview." `intent.motion === 'still'
&& preview === 'lift'`.
- `menu-not-on-web-long-press`: "Web opens context menus on right-click and on a visible
  '…' button; long-press is never the only way." Runtime/a11y rule.
- Field behaviour already has `many-options-menu`; it should resolve to `menu` (popover)
  on web and `select` (sheet) on phones.

### 4.3 Date, time and wheel pickers (rank 3)

```ts
{ id: 'picker', code: 'PK', label: 'Date and time picker', level: 'organism', uses: ['calendar', 'text-field', 'sheet', 'menu'],
  genes: {
    /** Dates: a calendar grid (M3, web), spinning wheels (iOS classic), or a typed field. */
    date: ['calendar', 'wheel', 'field'],
    /** Times: a clock dial (M3), wheels (iOS), a typed field, or chips of common slots. */
    time: ['dial', 'wheel', 'field', 'slots'],
    /** Where it opens: inline, a popover by the field (web, iOS compact), or a sheet / dialog. */
    present: ['inline', 'popover', 'sheet'],
  } }
```

Wheels for numbers (`kg`, reps, minutes) become a fifth control of the `amount` field
kind: `amount: ['stepper', 'slider', 'wheel']`.

Rules:

- `picker-fits-platform`: "Pickers look native: wheels and compact popovers on iOS, a
  dial and modal calendar on Android, a field with a popover calendar on web." Source:
  HIG pickers; m3.material.io/components/date-pickers, /time-pickers, /scroll-fields.
  `p === 'web' && date === 'wheel'`; `p === 'ios' && time === 'dial'`. Wheels stay allowed
  on Android for values (M3 scroll fields), but a time on Android prefers the dial
  (BRAND_FIT, not a hard rule).
- `picker-slots-for-classes`: "When times come from a timetable, offer the slots, not a
  free clock." Field-level rule (like `FieldAsk`): a `time` ask with `options` rejects
  `dial`, `wheel`, `field`.
- `picker-calendar-agrees`: "The picker's calendar is the calendar component." The
  calendar genes (`selected`, `weekdays`) are reused, never re-picked.
- `picker-popover-needs-room`: "Popovers open by their field only on wide screens or iOS
  compact pickers; phones otherwise use a sheet." `present === 'popover' && p ===
'android'`.
- `wheel-range`: "A wheel holds a bounded list of up to about 100 values (kg in 0.5 steps
  up to 300 is a field, not a wheel)." Field rule, in the style of `MAX_STEPPER_TAPS`.

### 4.4 Top bar: large title, collapse, scroll edge (rank 4)

Extend `top-bar`:

```ts
genes: {
  brand: ['logo-name', 'name'],               // existing
  /** Title: large and left (iOS large title, M3 large/medium), small centred (iOS inline), small left (M3 small). */
  title: ['large', 'center', 'start'],
  /** On scroll: large titles shrink into the bar, or the bar stays as it is. */
  collapse: ['shrink', 'none'],
  /** What appears under the bar once content scrolls beneath it. */
  edge: ['hairline', 'tone', 'shadow', 'blur'],
}
```

Rules:

- `top-bar-fits-platform`: "Centred small titles on iOS, start-aligned on Android, either
  on web." Source: HIG navigation bars; m3.material.io/components/top-app-bar.
  `p === 'android' && title === 'center'` → allowed only for the M3 "center-aligned"
  root screen, so flag on detail screens in the runtime audit.
- `top-bar-edge-fits-elevation`: "The scroll edge follows the brand elevation: a hairline
  on bordered brands, tone on tonal brands, shadow or blur on raised ones." Same table
  style as `FILLS_FOR`.
- `large-title-collapses`: "A large title shrinks on scroll, unless the brand is still."
  `title === 'large' && collapse === 'none' && intent.motion !== 'still'` and the reverse
  `collapse === 'shrink' && intent.motion === 'still'`.
- `blur-is-ios`: "Blur edges are iOS and web only (Android has no system blur material)."
  `edge === 'blur' && p === 'android'`.
- `large-title-airy`: "Compact brands keep small titles." `title === 'large' &&
intent.density === 'compact'`.

### 4.5 Swipe actions (rank 5)

Genes on `list-row`:

```ts
swipe: ['icon-label', 'icon', 'label', 'none'],   // what a revealed action shows
swipeFill: ['solid', 'tonal'],                    // full-colour action (iOS) or tinted (quieter brands)
fullSwipe: ['commit', 'reveal'],                  // a long swipe runs the first action, or only reveals
```

Rules:

- `swipe-has-a-visible-twin`: "Every swipe action is also in the row's menu" (swipes are
  hidden). Source: HIG swipe actions; nngroup.com/articles/contextual-swipe. Runtime rule.
- `swipe-commit-needs-undo`: "A full swipe that deletes shows an undo message." Links to
  `snackbar.action`.
- `swipe-web-none`: "Web rows don't swipe; they show actions on hover or in a menu."
  `p === 'web' && swipe !== 'none'`.
- `swipe-fill-fits-accent`: solid swipe fills count toward `accent-budget` unless they
  use status colours (red, grey). Extend `ACCENT_FILLS`.
- `swipe-icons-follow-icon-genes`: label-less actions use the `glyph` set (delete → `lid`
  or `plain`).

### 4.6 Pull to refresh (rank 6)

```ts
{ id: 'refresh', code: 'RF', label: 'Pull to refresh', level: 'atom', uses: ['spinner'],
  genes: {
    /** Native indicator (iOS spinner, M3 disc), the brand's spinner, or the brand mark. */
    indicator: ['native', 'spinner', 'brandmark'],
    /** The content pulls down with the finger (iOS), or stays and the disc drops over it (Android). */
    pull: ['content', 'overlay'],
  } }
```

Rules: `refresh-fits-platform` (`p === 'ios' && pull === 'overlay'`, `p === 'android' &&
pull === 'content'`, `p === 'web'` → component not used); `refresh-still-brand`
(`intent.motion === 'still' && indicator === 'brandmark'`); `refresh-spinner-agrees`
(`indicator === 'spinner'` reuses `spinner.style`, so `calm-motion-indicators` covers it).

### 4.7 Chat (rank 7)

```ts
{ id: 'chat', code: 'CT', label: 'Chat', level: 'organism', uses: ['surface', 'avatar', 'text-field', 'chip-group'],
  genes: {
    /** Bubble shape: rounded with a tail, rounded without, or a squared card. */
    bubble: ['rounded', 'tail', 'square'],
    /** The member's own messages: accent filled, tinted, or outlined. */
    mine: ['solid', 'tonal', 'outline'],
    /** The other side (coach, bot): a surface bubble, or no bubble (plain text, as AI chat apps do). */
    theirs: ['surface', 'plain'],
    /** Who said it: an avatar at each group, a name label, or nothing (one-to-one). */
    sender: ['avatar', 'name', 'none'],
    /** Suggested replies: chips above the field, or none. */
    replies: ['chips', 'none'],
  } }
```

Rules: `bubble-shape-family` (bubble joins `shape-family`: `square` only on sharp brands,
`tail` not on sharp); `chat-mine-accent` (`mine === 'solid'` counts in `accent-budget`);
`chat-theirs-separates` (`theirs === 'plain'` needs a visible `sender`); `chat-replies-chip`
(suggested replies use the `chip` genes); `chat-avatar-shape` (follows `people-not-icons`).

### 4.8 Skeleton (rank 8)

Genes on the existing export: `shimmer: ['pulse', 'wave', 'none']`, `lines: ['bars',
'blocks']` (rounded text bars, or whole card blocks). Rules: `skeleton-still`
(`intent.motion === 'still' && shimmer === 'wave'`), `skeleton-shape` (bar ends follow
`progress.ends`), `skeleton-on-surface` (skeleton tone sits one step off the surface fill;
on `flat` surfaces needs the tonal step, mirrors `rows-need-grouping`).

### 4.9 Carousel (rank 9)

```ts
{ id: 'carousel', code: 'CR', label: 'Carousel', level: 'organism', uses: ['card', 'step-indicator', 'photo-hero'],
  genes: {
    /** M3 layouts: one hero item with a small next one, several sizes at once, uncontained, or one full-width page. */
    layout: ['hero', 'multi-browse', 'uncontained', 'full'],
    /** A pager under it (the step indicator), or none. */
    pager: ['steps', 'none'],
    /** Moves by itself, or only when swiped. */
    auto: ['off', 'on'],
  } }
```

Rules: `carousel-full-needs-pager` (`layout === 'full' && pager === 'none'`, same reasoning
as `shelf-shows-more`); `carousel-no-auto-still` (`intent.motion === 'still' && auto ===
'on'`; also WCAG 2.2.2 needs a pause control, so `auto === 'on'` requires one at runtime);
`carousel-pager-language` (pager reuses `step-indicator`, never re-picked);
`carousel-web-arrows` (web adds previous/next buttons: runtime rule).

### 4.10 Text field additions (rank 10)

Genes on `text-field`: `affix: ['inside', 'outside']` (unit "kg" inside the box or as a
label after it), `multiline: ['grow', 'fixed']`. Rules: `affix-fits-field`
(`style === 'underline' && affix === 'outside'` reads as two fields), `numeric-affix`
(amount fields with a unit always show it: content rule).

### 4.11 Grouped lists (rank 11)

Gene on `list-row`: `group: ['inset', 'plain']` (iOS inset-grouped sections vs edge to
edge). Rules: `inset-needs-tone` (inset groups need a page/surface tone step, so `surface.fill
=== 'flat'` with `inset` fails, mirroring `rows-need-grouping`); `inset-fits-platform`
(preferred on iOS settings-like screens, `plain` on Android; BRAND_FIT by platform, not a
hard rule).

### 4.12 Side-nav modes (rank 12)

Gene on `side-nav`: `mode: ['persistent', 'rail', 'modal']`. Rules: `rail-needs-icons`
(`mode === 'rail'` → every item has a glyph and labels follow `tab-bar.labels`);
`modal-has-scrim` (modal drawer dims the page with the sheet's scrim);
`nav-mode-by-width` (runtime: phone → tab-bar or modal, 600–840 dp → rail, wide →
persistent; source m3.material.io/foundations/layout/applying-layout/window-size-classes);
`rail-indicator-agrees` (rail indicator in the same `SELECTION_FAMILY` as the tab bar).

### 4.13 FAB menu (rank 13)

Gene on `fab`: `menu: ['none', 'list', 'radial']`. Rules: `fab-android-only` (`p === 'ios'
&& fab used` → move the action to the top bar or a toolbar; HIG has no FAB);
`fab-menu-max` (2–6 items, M3 FAB menu guidelines); `fab-menu-no-radial-sharp`
(`radial` only on round brands); `fab-menu-scrim` (opening dims the page, like the sheet).

### 4.14 Data table (rank 14)

```ts
{ id: 'table', code: 'TA', label: 'Data table', level: 'organism', uses: ['surface', 'checkbox', 'divider', 'badge'],
  genes: {
    rows: ['lines', 'striped', 'plain'],
    header: ['sticky', 'plain'],
    select: ['checkbox', 'row', 'none'],
  } }
```

Rules: `table-rows-fit-divider` (`rows === 'lines'` uses `divider.style`; `striped` never
with `hairline` dividers); `table-density` (`intent.density === 'airy'` with `striped`
fails: stripes are for dense data); `numbers-align-end` (numeric columns end-aligned with tabular figures: a fixed runtime
rule, deliberately not a gene);
`table-phone-becomes-list` (`p !== 'web'` → render as `list-row`s; source
nngroup.com/articles/mobile-tables).

### 4.15 Chart genes (rank 15)

```ts
{ id: 'chart', code: 'CA', label: 'Chart', level: 'molecule', uses: ['text', 'divider'],
  genes: {
    line: ['smooth', 'straight', 'step'],
    fill: ['area', 'none'],
    grid: ['lines', 'dots', 'none'],
    ends: ['round', 'square'],          // ring and bar caps
  } }
```

Rules: `chart-ends-fit-progress` (`ends` equals `progress.ends`); `chart-straight-sharp`
(`smooth` not on sharp brands); `chart-grid-fits-divider` (`grid === 'lines'` only when
dividers are lines); `chart-area-one-series` (area fill only with a single series:
runtime); `chart-sparkline-agrees` (`stat-tile.trend === 'spark'` draws with these genes).

### 4.16 Tooltip, popover, hover card (ranks 16–17)

```ts
{ id: 'tooltip', code: 'TT', label: 'Tooltip', level: 'atom', uses: ['surface'],
  genes: { tone: ['inverse', 'surface'], arrow: ['arrow', 'none'] } }
{ id: 'popover', code: 'PO', label: 'Popover', level: 'organism', uses: ['surface', 'button'],
  genes: { arrow: ['arrow', 'none'], close: ['outside', 'button'] } }
```

Rules: `tooltip-tone-agrees` (tooltip tone equals `snackbar.tone`: one floating-text
language); `arrows-agree` (tooltip and popover both have arrows or neither);
`tooltip-not-on-touch` (`p !== 'web'`: tooltips only via long-press, never the only place
information lives; source m3.material.io/components/tooltips/guidelines);
`hover-card-web-only` (`p !== 'web'` never uses a hover card); `arrow-fits-shape` (an
arrow's tip takes the brand's corner: pointed on sharp brands, rounded on soft and round
ones; a styling rule, checked by the runtime audit).

### 4.17 Combobox and command palette (ranks 18–19)

```ts
{ id: 'combobox', code: 'CO', label: 'Combobox', level: 'molecule', uses: ['search', 'menu', 'list-row', 'chip'],
  genes: { results: ['menu', 'sheet', 'inline'], multi: ['chips', 'count'], match: ['bold', 'none'] } }
{ id: 'command', code: 'CM', label: 'Command palette', level: 'organism', uses: ['dialog', 'search', 'list-row', 'section-header'],
  genes: { place: ['center', 'top'], groups: ['headers', 'none'], hints: ['kbd', 'none'] } }
```

Rules: `combobox-results-by-platform` (`menu` on web, `sheet` on phones);
`combobox-multi-chips` (selected values as chips reuse `chip` genes); `command-web-only`;
`command-groups-like-side-nav` (group headers follow `side-nav.header`, as
`side-nav-headers` already does); field behaviour: add `pick` → `combobox` when options
exceed a `MAX_MENU_OPTIONS` (about 15).

### 4.18 Breadcrumb and pagination (rank 20)

`breadcrumb`: `separator: ['chevron', 'slash', 'dot']`, `collapse: ['ellipsis', 'none']`.
`pagination`: `style: ['numbers', 'prev-next', 'load-more']`. Rules: `breadcrumb-web-only`;
`separator-fits-shape` (`dot` not on sharp, mirrors `selection-mark-shape`);
`pagination-phone-loads-more` (`p !== 'web'` → `load-more` or infinite scroll);
`pagination-current-like-tabs` (current page marked in the tabs' `SELECTION_FAMILY`).

### 4.19 Side sheet, toolbar, button group, toggle (ranks 21–23)

- `sheet.side: ['bottom', 'end']`; rule `side-sheet-wide-only` (`end` only on web/tablet
  widths).
- `toolbar` (bottom / floating): `style: ['docked', 'floating']`, `labels: ['icon',
'icon-label']`. Rules: `floating-toolbar-shadow` (floating only on raised brands, or with
  an outline on bordered ones); `toolbar-not-with-tab-bar` (one bottom bar at a time,
  HIG toolbars).
- `button-group`: `join: ['connected', 'spaced']`; rule `connected-fits-shape`
  (connected groups only round the outer corners, so `pill` buttons use `spaced` on round
  brands, as M3 button groups do).
- `toggle` (icon toggle): `on: ['fill', 'tonal', 'icon-fill']`; rule
  `toggle-on-like-tab-bar-icon` (`icon-fill` when `tab-bar.icon === 'fill-active'`).

## 5. Cross-cutting rules worth adding

These follow from the gaps above and would hold the new components together:

1. **one-floating-language**: snackbar/toast, tooltip, menu popover and popover share tone
   (`inverse` vs `surface`) and arrow choice.
2. **one-overlay-scrim**: sheet, modal drawer, FAB menu and dialog share one scrim
   strength, derived from elevation.
3. **platform-chrome** (needs the platform input): top bar title alignment, toast
   placement, picker style, refresh behaviour, menu icon side and FAB presence switch per
   platform, while brand genes (shape, fill, tone, selection family) stay identical across
   platforms. That split is what keeps one gym's three apps recognisably the same brand.
4. **touch-has-no-hover**: anything shown only on hover (hover card, tooltip, row
   actions) has a touch path on Android and iOS.
5. **accent-budget** grows to count solid chat bubbles, solid swipe fills, filled toggles
   and FAB menu items.

## 6. Suggested order

1. Cheap gene additions on existing components: snackbar placement and stacking (4.1), top
   bar (4.4), list-row swipe and group (4.5, 4.11), skeleton (4.8), text-field affix
   (4.10), chart genes (4.15). These need the platform input from the parallel work for
   the platform rules, and nothing else.
2. New member-app organisms: menu (4.2), picker (4.3), refresh (4.6), chat (4.7),
   carousel (4.9).
3. Wide-screen and admin: side-nav modes (4.12), table (4.14), tooltip/popover (4.16),
   combobox/command (4.17), breadcrumb/pagination (4.18).
