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
