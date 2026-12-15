<!-- Found while researching each component's usage rules (December 2026). Each line is a place where the code, or its docs, goes against the guideline its rules cite. Fix them, then delete the line. -->

# Where the code contradicts the guidance (from the Fable research)

## Group A
- slider: docs say stepper buttons exist; Slider renders none. No min/max end labels.
- progress: ProgressLine has no label prop, so no accessible name.
- radio: RadioGroup label is never drawn (no visible question); no option cap.
- spinner: label read out but never shown; default label "Loading" is vague.
- text-field: error shown by colour only (no icon / "Error:" prefix, WCAG 1.4.1).
- surface: Card status drawn as a coloured outline only (WCAG 1.4.1); pressable Card label optional.
- badge: dot is colour-only and hidden from screen readers.
- avatar: no decorative mode (name read twice beside a printed name); fallback 'icon' makes everyone identical.
- checkbox: no mixed state, no error state.
- chip: onPress optional on a role=button chip; no single-line limit on the label.
- zoom: no button alternative for one-finger panning (WCAG 2.5.7 example).

## Group E
- carousel: no cap on items; swipe only, no previous/next for keyboard; pager 'none' removes "which of how many".
- tooltip: not hoverable, not dismissible with Escape (WCAG 1.4.13); one-line label cut silently.
- breadcrumb: wraps to several lines; no shortening to the last levels.
- pagination: previous/next shown on first/last page; renders when count is 1.
- button-group: no limit on buttons; keyed by label (equal labels collide).
- combobox: inline field has no expanded state; matches cut to 8 with no hint.
- command: results cut to 8 with no hint; no shortcut shown beside commands.
- nav-rail: nothing enforces 3-7 items; labels 'active' hides inactive labels.
- table: first column not frozen when scrolling sideways; sticky header only with maxHeight.
- tab-bar: labels gene can show the active label only (HIG: always labels).
- top-bar: title not checked against HIG's ~15 characters.

## Group C
- sheet: a grabber-only sheet (no visible close button) is allowed when the header gene isn't title-close.
- timeline: done state is only a filled dot and isn't read out, despite the docs saying so.
- week-strip: selecting a day drops the "today" mark; read-only label hard-codes English "sessions".
- link: underline 'pressed' gene leaves colour as the only link cue at rest (WCAG 1.4.1 unless 3:1 vs text).
- rating: draws fractions (HIG: whole symbols); can't be cleared (min 1 vs aria-valuemin 0).
- stat-tile: tone marks good/bad by colour alone; with the spark trend the delta isn't shown on screen.
- fab: unclear whether one-primary counts it.
- photo-hero: cta pill drawn even without onPress (looks tappable, does nothing).
- empty-state: centred by default (Carbon: start-aligned). Minor.
- number-ticker: every change announced live; a continuously updating value would chatter.

## Group D
- select: docs example puts 3 options in a Select (few-options-visible says radios); chip trigger hides the label once picked.
- number-stepper: no typing, no long-press repeat; max defaults to MAX_SAFE_INTEGER; limits never shown.
- action-sheet: no cap on actions; destructive ones not ordered (HIG: at the top).
- menu: destructive items forced to the end; icons optional per item (HIG: all or none in a group).
- fab-menu: 2-6 actions not enforced; can sit on an extended FAB (Android: don't).
- swipe-row: actions run with no confirm or undo; no visible non-swipe route (WCAG 2.5.1).
- refresh: no reload button despite the a11y note; web behaviour unverified.
- time-picker: wheel shows 18:07 as 18:05 without onChange; error text 'HH:MM' not localised; 24-hour only.
- calendar: week always starts Monday; can't disable unavailable days.
- chat: own messages read without sender; other side without sender when name missing.
- avatar-group: overflow 'none' hides the count; spoken label lists every name.

## Group B
- accordion: opening one closes the other by default (NN/g: allow several open).
- snackbar: a message with Undo still leaves after 6 s (WCAG 2.2.1; Carbon keeps actionable toasts).
- banner: only danger gets a role (alert); info/success have no status role (WCAG 4.1.3); no warning tone.
- tabs: the count badge isn't read with the label (docs say it is).
- list-row: accessible name is the title only (docs say title + subtitle).
- section-header: title has no header role; action rendered as a link (docs say header + button).
- date-tile: not read as the full date; no month; English locale hard-coded.
- chart: Ring has no accessibilityLabel prop; "over" shown by colour alone.
- segmented: docs say 2-4, code 2-5; no maximum enforced.
- step-indicator: no upper bound on count (HIG: ~10 max).
- skeleton: "Loading" hard-coded in English.
