# Design rules

Checked on the rendered screen by the design check (`auditDom`, the dev overlay, `npm run design-check`). Errors must be fixed.

## offscreen (error)

Content wider than the screen. Anything past the edge is cut off or makes the page scroll sideways.

Fix: Let the row wrap or shrink (flexShrink / minWidth: 0) so it stays inside the screen.

## overflows-container (error)

Content wider than the card it sits in. A control or label that runs past its card is cut off or pokes out of it; offscreen only sees the screen edges.

Fix: Let the row wrap (flexWrap) or stack it, or let the part shrink (flexShrink / minWidth: 0), so everything stays inside its container.

## connector-hidden (error)

A connecting line runs under a block. A line drawn beneath blocks shows only in the gaps between them: it reads as cut, and the link it stands for is lost.

Fix: Route the line around the blocks (through the gaps between them, or around the column), or draw it above them.

## text-overlap (error)

Text drawn over text. Two labels on top of each other are unreadable.

Fix: Give the two pieces their own space (a row with gap, or stack them); nothing should sit on top of text.

## edge-hug (error)

Text touching the screen edge. Text needs a gutter; glyphs against the bezel look broken and are hard to read.

Fix: Put the text inside a Page or give its container the gutter (theme.ui.space.gutter) as horizontal padding.

## clipped (error)

Content cut off by its container. A container that hides what does not fit, and does not scroll, cuts text and controls in half: people cannot read or reach the rest.

Fix: Let the container grow with its content, let it scroll, or move long content into a Sheet. A large drawing goes in a ZoomView.

## pan-zoom (error)

A large drawing that can only be scrolled sideways. On a phone, a graph, map or plan much wider than the screen is read in slivers through a sideways scroller, and a scroller inside the page fights the page for the finger. People expect to see it whole and pinch to zoom.

Fix: Put it in a ZoomView: fitted to the width at first, pinch or double-tap to zoom, one finger pans once zoomed, and buttons for one-pointer zoom.

## zoom-locked (error)

The page stops people from zooming. A viewport with user-scalable=no or a maximum-scale under 2 blocks pinch-zoom on phones: people with low vision cannot enlarge text.

Fix: Use <meta name="viewport" content="width=device-width, initial-scale=1"> with no user-scalable or maximum-scale limits.

## label-proximity (error)

A label that sits as close to the control above as to its own. People group what is close together (Gestalt proximity). A label no nearer its own field than the one above reads as belonging to either, and forms look cramped.

Fix: Keep the label tight on its own field and leave a larger gap above it: stack fields with theme.ui.space.inset (or more) between them. Inside a Sheet do not wrap the content in a ScrollArea: the sheet already scrolls and spaces it.

## target-spacing (error)

Buttons and fields stacked with no space between them. Touch targets that touch are easy to press by mistake, and a filled button glued to a field or another button reads as one block. Material asks for at least 8 dp between targets.

Fix: Put the stacked buttons and fields in a container with gap (theme.ui.space.stack or inset), or inside a Sheet let the sheet space them (no ScrollArea around them).

## nested-scroll (warn)

A scrolling area inside another that scrolls the same way. Two vertical scrollers fight for the same swipe; the inner one traps the finger. A side column that stays in view (sticky, like a docs index) is not inside the scrolling content and is not counted.

Fix: Let the inner list grow with its content (no ScrollView), or make it scroll the other way (a shelf).

## line-length (warn)

Lines of text too long to read. Past about 75 characters a line, the eye loses its place going back to the start of the next one.

Fix: Cap the paragraph width (maxWidth in ems or a column) so lines stay around 45 to 75 characters.

## truncated (error)

Text cut off. A label that ends in an ellipsis hides what the control does.

Fix: Shorten the text or let it wrap; a box fits its text, not the other way round.

## tiny-text (error)

Text under the smallest type role. Text under 12 px is too small to read for many people, and it ignores the type scale.

Fix: Use a Txt variant (label, caption or micro is the smallest) instead of a custom font size.

## split-figure (warn)

Number split over two lines. A figure and its unit read as one value; broken over two lines they read as two.

Fix: Keep a short figure on one line: give it room, or move the unit under it.

## font-sizes (warn)

Too many text sizes on one screen. Every extra size is another level of hierarchy to decode; six is plenty.

Fix: Use the type roles (Txt variants) instead of custom sizes; one screen needs no more than six.

## font-weights (warn)

Too many font weights on one screen. Regular, a middle weight and bold carry all the emphasis a screen needs; more is noise.

Fix: Use the theme weights (theme.ui.weight) and the Txt variants; drop the in-between weights.

## font-families (warn)

Too many typefaces on one screen. A brand speaks in one or two faces; a third looks like a mistake.

Fix: Use the theme fonts (display and body, plus mono for code) through Txt.

## caps-length (warn)

Long text in capitals. All caps loses word shapes; past a few words it is slow to read.

Fix: Keep capitals for short labels (an overline, a tag); write longer text in sentence case.

## max-text-size (warn)

Text larger than the display size. Past the display role, a phone shows a few words per line and the layout breaks.

Fix: Use the display or number Txt variant; for a marketing page raise max in the app rules.

## no-font-scale-lock (error)

Text that ignores the reader’s text size. allowFontScaling={false} locks out people who need larger text.

Fix: Remove allowFontScaling={false}; give the box room (or maxFontSizeMultiplier) instead.

## contrast (error)

Text below WCAG AA contrast. Low-contrast text is hard to read in sunlight and for people with low vision.

Fix: Use a theme text colour on its own surface (onSurface / onSurfaceMuted on bg or surface, onBrand on brand).

## off-palette (error)

A colour that is not in the palette. A designer fixes the palette first and then uses only its tones; one stray hue reads as a mistake or as a meaning nobody intended, and the screen stops looking like one brand.

Fix: Use a theme role (theme.colors.*) or a chart series (seriesColors); never type a colour. `npm run palette` lists every tone the brand has.

## colour-share (warn)

Too much strong colour on one screen (60-30-10). About 60% dominant neutral, 30% secondary (text, panels, soft fills) and 10% accent keeps a screen calm and lets the accent point at what matters; flood it with the brand colour and nothing stands out.

Fix: Keep pages and cards neutral; use brandContainer for large soft areas and save the full brand colour for the main action, selection and small marks.

## promo-safe-zone (error)

Promo text or a logo under the platform's own buttons. TikTok, Instagram stories and the profile grid draw their tabs, buttons and captions over the image; anything that speaks there is covered or cropped.

Fix: Put it inside PromoFrame (which pads to the format's safe zone) instead of positioning it yourself.

## promo-headline (warn)

A promo headline too small or too long to read while scrolling. Store screenshots and posts are first seen as small thumbnails between other content: one short, large line is read; a sentence in body size is not.

Fix: Use PromoTitle with one short line (the format's word limit) and move detail to the caption or the listing text.

## crowded-bar (warn)

Too many controls in one bar. A header or toolbar is read in one glance; past a handful of things to press, nothing in it stands out and people stop reading it.

Fix: Keep the bar to the brand, the main links and at most one control; move the rest next to what they change.

## bar-height (error)

A top bar that takes too much of the screen. A bar that stays on screen while the page scrolls costs its height on every screen. On a phone, past an app bar and one row of tabs (about 112 px: Material 3 is 64 dp plus 48 dp of tabs; iOS is a 44 pt bar whose large title folds away on scroll), it hides the content people came for.

Fix: Keep one row on a phone: the brand mark, at most one compact control and the main links (scroll them sideways if they do not fit). Give secondary controls an icon instead of two lines of text, cut the vertical padding, or let the bar fold its first row away while scrolling.

## bar-scroll (error)

A top bar that scrolls sideways. Links in a sideways scroller are hidden past the edge with nothing to say they are there, and the bar can rest scrolled so its first link is cut. A bar is read in one glance; everything in it is visible.

Fix: Keep what fits on the narrowest screen (the brand mark and the main sections) and move the rest to the page itself or the footer. Never put a scroller in the bar.

## bar-filled-action (error)

A filled button in the top bar. A top bar holds plain glyphs and text: iOS bar buttons and Material 3 app-bar icon buttons have no container. A filled accent circle there is a second main button on top of the screen, too big for the bar and foreign to the platform.

Fix: Draw it as a plain glyph in the accent (IconButton tone="tint"; inside TopBar IconButton does it for you). On Android put the main action in a FAB; on the web give it a word.

## phone-scrollbar (error)

A scrollbar on a phone screen. iOS and Android never draw a scrollbar: the system flashes a thin indicator over the content while it scrolls. A permanent bar with a track (and its gutter) makes a phone screen look like a web page.

Fix: Hide it on screens drawn for iOS or Android (scrollbar-width: none; AppgenomeProvider does it from the platform). Only a web design wears a scrollbar.

## one-primary (error)

More than one main action. One main action per screen tells people what to do next; two make them stop and choose. Distinct actions count, not buttons: the same action repeated (a call to action per section) is one.

Fix: Keep one high-emphasis action; give the others emphasis 'medium' or 'low'.

## medium-budget (warn)

Too many medium-emphasis actions. Medium actions are the alternatives to the main one. Past two, they compete with it and with each other, and the screen stops having a clear order.

Fix: Keep at most two medium-emphasis actions; give the rest emphasis 'low', or move them to a menu.

## adjacent-primary (error)

Two main buttons side by side. A group of buttons needs one clear choice; two filled buttons next to each other weigh the same and make people stop and compare.

Fix: Keep one main (filled) button in the group; make the other secondary (outlined) or ghost (text).

## stacked-banners (warn)

Two banners stacked. Banners are easy to overlook, and two in a row compete: neither reads as the one thing to notice, and a second hero under a hero is a repeated block.

Fix: Show one banner (merge the messages or keep the most important) and put other content between hero blocks, or turn the second into a card.

## list-leading-gap (error)

List icons touching row to row. Leading tiles or pictures that meet across rows read as one block and break the list's even rhythm.

Fix: Give the leading visual a vertical inset inside its row (ListRow does: space.tight), or make the tile smaller than the row.

## nav-title-like-current (error)

Menu group title looks like the current page. Group titles label groups and are not destinations; when the current item wears the same size, weight and colour, neither where you are nor how the menu is grouped can be told.

Fix: Set group titles apart (small capitals, a smaller or quieter style) and mark the current page with its own sign: a bar, a fill or accent colour, not bold alone.

## nav-levels-same-mark (warn)

Header and side menu mark the current page the same way. Two levels of navigation on one page each show their own selection; when both use a filled pill, the eye cannot tell which level a highlight belongs to.

Fix: Give each level its own mark: a fill or underline in the header, a bar, dot or accent text in the side menu (the genome rule nav-levels-distinct does this for generated designs).

## nav-current-marked (error)

Current page not announced. A highlight shows sighted people where they are; aria-current tells screen readers the same. Only one item per menu is current.

Fix: Put aria-current="page" on the current link (Pressy does for a selected link) and on one item only.

## bar-actions-trailing (error)

Top bar actions on the leading edge. The leading edge of a top bar is for going back, the menu or the app's mark; actions like search and add belong at the trailing edge, where every platform puts them.

Fix: Put actions in TopBar's trailing slot; TopBar keeps them at the end even when nothing leads.

## tap-target (error)

Tap target too small. Small targets are missed, especially one-handed and on the move.

Fix: Wrap the control in Tap (or give it minWidth / minHeight ui.hit) so the touch area is at least 44 x 44.

## nested-pressable (error)

A button inside a button. A tap lands on two controls at once, and screen readers announce only the outer one.

Fix: Put the inner action next to the outer one (a row with a trailing IconButton), not inside it.

## raw-value (error)

A programming value shown to people. "undefined", "NaN" or "[object Object]" on screen means data was missing and nothing caught it.

Fix: Format the value before showing it, and show a dash or an empty state when there is none.

## placeholder-copy (warn)

Placeholder text left in. Lorem ipsum and TODO tell people the app is unfinished.

Fix: Write the real words, or hide the part until it has content.

## anatomy (error)

Control with the wrong parts. A compact control is one label and one icon; more and it stops reading as a control.

Fix: A button, chip or tab has one label line and at most one icon (two with a trailing chevron); shorten the label or drop an icon.

## badge-count (warn)

Badge with text too long for it. A badge is a dot-sized count; a long word or a four-digit figure breaks its shape.

Fix: Pass a number (Badge shows "99+" past its max on its own) or a short tag; keep the full figure in the label.

## field-label (error)

Input without a label. Without a label people forget what the field is for once they type, and screen readers say "edit text".

Fix: Use TextField with label (a visible one), or give the input an accessibilityLabel.

## input-font-16 (warn)

Input text under 16 px. iOS Safari zooms the page into any input under 16 px, and the layout jumps.

Fix: Give inputs the body type role (16 px or more).

## tab-count (error)

Tab bar with too few or too many tabs. Two tabs are a toggle, six are a menu; a tab bar holds three to five destinations.

Fix: Put the extra destinations behind a More tab, or use a segmented control for two.

## a11y-name (error)

Control without a name. A screen reader announces it as "button" and nobody knows what it does.

Fix: Give it visible text, or an accessibilityLabel that says what it does.

## image-alt (error)

Image neither described nor marked decorative. A screen reader reads the file name, or nothing, where the picture carries meaning.

Fix: Give the image an accessibilityLabel, or hide it from screen readers when it is decoration.

## hidden-focusable (error)

Focusable control hidden from screen readers. Keyboard focus lands on something the screen reader says is not there.

Fix: Do not hide interactive parts with aria-hidden; hide only decoration.

## tabindex-positive (error)

Positive tab order. tabIndex above 0 pulls an element ahead of the reading order and the keyboard jumps around.

Fix: Use tabIndex 0 (or none) and order the elements in the source the way they are read.

## focus-visible (error)

Keyboard focus not shown. Without a focus ring, keyboard users cannot see where they are.

Fix: Keep the browser focus outline, or draw one with the accent colour when the control is focused.

## image-broken (error)

Image that did not load. An empty box where a picture should be looks broken.

Fix: Check the source, and show the surface colour or an icon when the image fails.

## image-stretch (error)

Image stretched out of shape. A squashed photo is the fastest way to look amateur.

Fix: Use resizeMode="cover" (crop) or "contain" (fit), never "stretch", or give the box the image’s aspect ratio.

## no-literals (error)

Hard-coded design value in a component. A literal size or colour ignores the brand; the theme derives every value and checks it against the rules.

Fix: Read the value from the theme (theme.ui.space, theme.colors, theme.ui.radius…).

## unknown-rule (error)

Rule id that does not exist. A typo in a rule id silently configures nothing.

Fix: Use an id from the rulebook (RULEBOOK); the design check panel shows each rule’s id.

## missing-reason (error)

Accessibility rule loosened without a reason. Accessibility floors protect real people; switching one off should be a decision someone can read later.

Fix: Add reason: "…" next to the setting (the panel and the CI report print it).

## refused-override (warn)

Override refused. A brand may only tighten rules, a scope may not loosen a locked rule, and bounds hold even at the app root.

Fix: Change the rule in the app root (appgenome.rules.ts), within its bounds, or unlock it there.

## use-button-label (warn)

A button label that names no outcome. People read the label to know what will happen; "OK" or "Submit" makes them read the whole screen first.

Fix: Start the label with a verb and name the outcome: "Save changes", "Delete plant".

## use-chip-label (warn)

A chip label too long for one line. A chip is one or two words; a long label wraps or is cut, and a row of them stops scanning.

Fix: Shorten the label to one or two words, under 20 characters.

## use-switch-label (warn)

A switch label worded as a negative or a question. On must mean the thing is on: "Disable sounds" switched on turns sounds off, and a question does not read with on and off.

Fix: Name the feature that is on, keyword first: "Sounds", "Workout reminders".

## use-checkbox-label (warn)

A checkbox label worded as a negative. Checked should mean yes; "Do not email me" makes people work out a double negative.

Fix: Word it so checked means yes: "Email me class changes".

## use-slider-steps (warn)

A slider with more values than a thumb can land on. On a phone a thumb can pick about 20 positions on a track; more and the exact value becomes luck.

Fix: Raise `step` so min to max holds about 20 values, or use NumberStepper or a TextField for an exact number.

## use-spinner-label (info)

A spinner that does not say what is loading. "Loading" tells nobody what they are waiting for or whether it is worth waiting.

Fix: Set `label` to what is happening: "Saving workout", "Finding classes".

## use-field-error (warn)

A field error that does not say how to fix it. "Invalid" or "Required" says something is wrong but not what to type instead.

Fix: Say what went wrong and how to fix it, in the label's words: "Enter an email address with an @".

## use-avatar-name (error)

An avatar without a name. The name gives the initials and is what screen readers say; without it the avatar is a blank circle.

Fix: Pass the person's full display name as `name`.

## use-steps-count (warn)

A step indicator with too few or too many steps. Two steps need no indicator, and more than about ten marks cannot be counted at a glance.

Fix: Use it for 3 to 10 steps; leave it out for two, and split a longer flow into stages.

## use-tab-labels (warn)

Tab labels in capitals or longer than two words. Tabs are scanned as a row: one or two plain words each, never all capitals, which read slower.

Fix: Shorten each tab to one or two words in sentence case: "All", "Mine".

## use-banner-action (warn)

A banner whose action says "OK", or an action that does nothing. The action is the one thing the banner asks for; it must name it and do it.

Fix: Name the action for what it does ("Update payment") and pass `onAction` with it.

## use-accordion-count (info)

An accordion with only one or two items. Hiding one or two short answers behind a tap costs more than showing them.

Fix: Show the text openly; keep Accordion for three or more items.

## use-stat-tone (warn)

A stat tile that says good or bad by colour only. A coloured number means nothing to people who cannot see the colour (WCAG 1.4.1).

Fix: Add a `caption` that says it in words ("over budget").

## use-meter-max (error)

A meter without a limit. A meter shows an amount against a limit; with a limit of zero there is nothing to fill.

Fix: Pass the real limit as `max`, or show the plain number in a StatTile.

## use-week-days (warn)

A week strip without seven days. A week strip is read as one week; more or fewer days breaks the weekday rhythm people scan by.

Fix: Pass exactly seven consecutive days.

## use-empty-action (error)

An empty state whose action does nothing. The action is the way out of an empty screen; a button that does nothing is a dead end.

Fix: Pass `action` and `onAction` together.

## use-hero-cta (error)

A photo hero button that does nothing. A button drawn on the photo promises a tap; without onPress it does nothing.

Fix: Pass `onPress` with `cta`, or leave `cta` out.

## use-shelf-length (warn)

A shelf too long to swipe to the end. People rarely swipe past the first few cards; what sits further along is not seen.

Fix: Keep a shelf to about 10 cards and add `action` "See all" for the rest, or show a list.

## use-dialog-wording (warn)

A confirmation that asks "Are you sure?" or answers "OK". People answer dialogs on autopilot; only a title that names the action and a button that names the outcome make them read.

Fix: Title it with the action ("End this workout?") and label the button with the outcome ("End workout").

## use-stepper-limits (info)

A number stepper without real limits. Plus and minus grey out at the limits; without them people tap past any sensible value.

Fix: Set `min` and `max` to the real limits of the answer.

## use-avatars-max (warn)

Too many faces in an avatar group. Past about five overlapping faces nobody is recognisable; the rest read better as a count.

Fix: Set `max` to 5 or fewer; the rest are counted.

## use-action-sheet (warn)

An action sheet that scrolls, or hides its destructive action. An action sheet should fit without scrolling, and an action that deletes belongs first, where it is noticed.

Fix: Keep it to about six actions (move the rest to the item's screen) and list a destructive one first.

## use-menu-icons (warn)

A menu mixing items with and without icons. Labels line up only when every item has an icon or none does; a mix looks broken.

Fix: Give every item an icon, or remove them all.

## use-fab-menu-count (warn)

A FAB menu with one action or too many. One action needs no menu, and past six the fan of buttons covers the screen.

Fix: Give it two to six actions: one is a Fab, more go in a Menu.

## use-time-slots (warn)

Time slots out of order or too many to scan. Slots are read like a clock: in order, and few enough to scan.

Fix: Keep `slots` in clock order and to about ten; split a longer day into morning, afternoon and evening.

## use-carousel-count (warn)

A carousel with more than five pages. People rarely look past the first few pages of a carousel, and later ones are hard to find again.

Fix: Keep it to five items; show a longer set as a list or a Shelf with See all.

## use-rail-count (warn)

A navigation rail with too few or too many destinations. A rail holds three to seven destinations: fewer are tabs, more need a side menu.

Fix: Use 3 to 7 items; use a tab bar for fewer and a SideNav for more.

## use-tooltip-length (warn)

A tooltip with a sentence in it. A tooltip is a few words that vanish; anything longer is cut after a line and gone when people need it.

Fix: Keep it to a few words; put instructions on the screen itself.

## use-breadcrumb-trail (warn)

A breadcrumb whose current page is a link, or an earlier one is not. The last item is where you are, so it goes nowhere; every earlier one must open its page.

Fix: Give every item but the last an `onPress`, and the last none.

## use-pagination (warn)

Pagination with one page, or on a page that does not exist. With one page there is nothing to page through, and a page past the end shows nothing.

Fix: Leave Pagination out when `count` is 1, and send people to page 1 when the list shrinks.

## use-button-group (warn)

A button group with too many buttons, or two the same. Two or three related actions fit a group; more is a menu, and two equal labels are a mistake.

Fix: Keep it to two or three buttons with different labels; move the rest into a Menu.

## use-combobox-few (info)

A combobox with only a few options. Typing to find pays off in a long list; a short one is faster to pick from directly.

Fix: For about 15 options or fewer use a Select, or radio buttons for five or fewer.

## use-top-title (warn)

A top bar title longer than it can show. Between the bar's buttons there is room for about 15 characters before the title is cut.

Fix: Name the screen in a word or a short phrase under 15 characters.

## use-command-emoji (warn)

Emoji in a command label. Commands are found by typing their name; emoji are not typed and read out oddly.

Fix: Remove the emoji from `label`; use the command's `icon` for a visual cue.

## use-section-title (info)

A section title written as a sentence. A section title is a short noun phrase people scan, not a sentence.

Fix: Write one to three words with no full stop: "Upcoming classes".

## use-snackbar-message (warn)

A snackbar that says only "Success" or "Error". A snackbar leaves on its own; in that time it has to say what happened.

Fix: Say what happened: "Booked Vinyasa 60, 18:30", "Couldn't save; check your connection".

## use-ring-label (warn)

A ring with no text for what it shows. Without a label the ring is a coloured arc with nothing to read, on screen or aloud.

Fix: Pass `label` with the value ("70%"), and `sub` with what it is.
