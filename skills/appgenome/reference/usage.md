# How to use each component

Open the heading of the component you are about to use. Each rule names its source; one marked
"(checked: <rule>)" is also enforced by the design check.

## ZoomView

Use: Use ZoomView for one drawing that is wider than the screen and only makes sense whole, such as a map, a floor plan or a graph.
Not for: Do not use it for text, forms or lists, which should reflow to the screen width instead of being zoomed.
Instead: `DataTable` when the content is rows and columns of values
Instead: `Carousel` when the content is a set of separate pictures or cards

- Do: Keep ZoomView for content that needs two dimensions (map, diagram, plan); let everything around it reflow at 320 px wide.
- Don't: Do not put a wide drawing in a sideways scroller; wrap it in ZoomView so it opens fitted to the width. (checked: pan-zoom)
- Do: Keep the zoom in and zoom out buttons visible: a pinch must always have a one-tap equivalent.
- Do: Set `label` to the thing shown ("the floor plan"), because it names every zoom button for screen readers.
- Don't: Do not make panning the only way to reach information: repeat key facts from the drawing as text below it.
- Do: Draw text inside the content at body size for its own width, so it is readable after one or two zoom steps, not only at `maxScale`.

## Card

Use: Use Card to group a few short, related pieces of content about one thing so they read as a unit.
Not for: Do not wrap every row of a uniform list in its own card, or use cards for items people need to scan or compare.
Instead: `ListGroup` when the items are alike and people scan or compare them
Instead: `Banner` when the block is a message about the state of the screen
Instead: `StatTile` when the block is one number with its label

- Do: Give each Card one subject: a few short, related pieces that summarise it, with the full detail on the screen it opens.
- Don't: Do not use a grid of cards for items people search or compare; use `list` rows so each field sits in the same place.
- Do: When the whole card opens something, set `onPress` on the Card and an `accessibilityLabel` that names the destination. (checked: a11y-name)
- Don't: Do not put a Button or other control inside a Card that has `onPress`; make the card plain and give it one explicit button. (checked: nested-pressable)
- Don't: Do not rely on `status` alone: the outline is colour only, so say the state in text inside the card too.

## Button

Use: Use Button for an action that happens now on this screen, such as save, start, send or delete.
Not for: Do not use a button to move to another page or to switch a setting on and off.
Instead: `Link` when the control only goes to another page or site
Instead: `IconButton` when the action is a familiar icon in a bar or a row
Instead: `Switch` when the control turns a setting on or off

- Do: Use one `kind="primary"` button per screen, sheet or dialog, for the action most people will take. (checked: one-primary)
- Do: Start `label` with a verb and name the outcome in a few words: "Save changes", "Delete plant", not "OK" or "Submit". (checked: use-button-label)
- Don't: Do not make a destructive action the primary button; use `kind="danger"` after a confirm step and name what is lost.
- Do: Show the preferred choice with `kind`, not size: give buttons in one row the same width and height.
- Don't: Avoid `disabled` where you can; leave the button active and explain what is missing when it is pressed.
- Do: Return a promise from `onPress` for anything slow, so the button shows it is working and cannot run twice.

## IconTile, IconButton, Icon

Use: Use IconTile as the picture at the start of a row or shortcut, IconButton for a familiar action shown as an icon, and Icon for a bare glyph beside text.
Not for: Do not use an icon alone for an action or idea that people would not recognise without words.
Instead: `Button` when the action needs words to be understood
Instead: `Avatar` when the picture stands for a person
Instead: `IconToggle` when the icon switches something on and off

- Do: Pair every IconTile with visible text next to it; the tile is decorative and is never read out.
- Do: Use IconButton alone only for icons most people know (search, close, back, share, more); otherwise use a Button with a `label`.
- Do: Write IconButton `label` as the action it performs ("Close", "Add workout"), not the picture ("Cross", "Plus").
- Don't: Do not use one icon for two meanings, or two icons for one meaning, anywhere in the app.
- Don't: Do not mix tile sizes or tones in one list: every leading tile in a group has the same size and `tone`.
- Don't: Do not show state with icon colour alone; with `selected`, also pass a `selectedIcon` or keep the filled shape.

## Chip

Use: Use Chip for short filters and quick choices that sit side by side and change what the screen shows.
Not for: Do not use a chip for a setting, for the main action of a screen, or as a link to another page.
Instead: `Switch` when the choice is a setting that turns on or off
Instead: `Segmented` when there are 2 to 5 options and exactly one is always chosen
Instead: `Badge` when the label only shows a status and cannot be pressed

- Do: Keep `label` to one or two words, under 20 characters, on one line; never let a chip wrap. (checked: use-chip-label)
- Don't: Do not use a chip to open another page; a chip selects, filters or removes, and does one of those only.
- Don't: Do not show more than 8 chips for one choice; past that use a list of Checkbox rows or a Select. (checked: chip-wall)
- Don't: Do not use a Chip for a setting such as "Notifications"; a setting is a Switch or a Checkbox. (checked: settings-switch)
- Do: Set `active` on every chosen chip so the choice is announced as selected, not only shown by colour.
- Do: Order chips in a way people can predict (most used first, or alphabetical) and keep that order when one is selected.

## Txt

Use: Use Txt for every piece of text, and pick the `variant` by the job the text does: title, body, label, caption, number.
Not for: Do not pick a variant for its size, set sizes or weights in `style`, or use text styled to look like a button or link.
Instead: `Link` when the words can be pressed to go somewhere
Instead: `SectionHeader` when the text is the heading of a group
Instead: `Price` when the text is an amount of money

- Do: Use `variant` to show hierarchy; do not override size or weight in `style`, so the order holds at every text size. (checked: no-literals)
- Do: Let text wrap; use `numberOfLines` only where the full text can be read on the screen the row opens. (checked: truncated)
- Don't: Do not fix a height or width around text; it must grow to 200% text size without being clipped or cut off. (checked: no-font-scale-lock)
- Don't: Do not use `caption` or `micro` for anything people must read to complete a task; body text is the default.
- Don't: Do not pass `color` to carry meaning by itself (red for an error); add words or an icon that say the same.
- Don't: Do not use `muted` for primary content or for long passages; keep it for supporting detail under a clearer line.

## Switch

Use: Use Switch for a single setting that is either on or off and takes effect the moment it is changed.
Not for: Do not use a switch in a form that needs Save, for a choice between two named things, or to start an action.
Instead: `Checkbox` when the change only applies after Save or Submit
Instead: `Segmented` when the choice is between two named options, not on and off
Instead: `Button` when pressing it starts an action instead of changing a state

- Do: Apply the change as soon as the switch moves, with no Save button; if you cannot, use a Checkbox. (checked: toggle-acts-now)
- Do: Write `label` as the thing that is on, keyword first: "Workout reminders", not "Do you want reminders?".
- Do: Check `label` by reading it with "on" and "off" after it; if either sounds wrong, rewrite it.
- Don't: Do not word `label` as a negative ("Disable sounds"); on must mean the feature is on. (checked: use-switch-label)
- Do: Place switches in a list of settings, one per row; outside a list use an IconButton with `selected`.
- Don't: Do not mix switches with fields that wait for Save in one form; people cannot tell which changes have applied.

## Checkbox

Use: Use Checkbox when people can pick any number of options from a list, or to agree to a single statement in a form.
Not for: Do not use checkboxes when only one option can be chosen, or for a setting that applies at once.
Instead: `RadioGroup` when only one of the options can be chosen
Instead: `Switch` when it is a setting that takes effect immediately
Instead: `ChipGroup` when the options are short filters shown side by side

- Do: Use checkboxes only where any number, including none, may be chosen; if choices exclude each other use RadioGroup.
- Do: Word `label` so that checked means yes: "Email me class changes", not "Do not email me". (checked: use-checkbox-label)
- Do: Stack checkboxes one per line under a visible question or heading that says what is being chosen.
- Don't: Do not pre-check options, above all consent ones; people miss them and submit an answer they did not give.
- Don't: Do not make a checkbox act the moment it is ticked; it waits for Save, and a Switch is the control that acts at once. (checked: toggle-acts-now)
- Don't: Use `labelHidden` only for a task row whose own text names it; the box then needs its full 44 pt touch area. (checked: tap-target)

## RadioGroup

Use: Use RadioGroup when people must pick exactly one of a few options and should see all of them at once.
Not for: Do not use it when several options can be chosen, for a single on or off choice, or for a long list.
Instead: `Checkbox` when more than one option, or none, can be chosen
Instead: `Select` when there are more than about seven options
Instead: `Segmented` when there are 2 to 5 short options that switch a view

- Do: Use RadioGroup only for options that exclude each other, where exactly one must be chosen.
- Don't: Do not list more than 7 options; past that use a Select so the list does not fill the screen. (checked: many-options-menu)
- Do: Show the question as visible text above the group and pass the same words as `label`; `label` alone is only read out.
- Do: Make the options cover every case and not overlap; add "None" or "Other" when that is a valid answer.
- Do: Set `value` to the safest or most common option, never to one that costs money or shares data.
- Do: Keep option labels short and parallel, and order them in a way people can predict (alphabetical, or smallest first).

## Slider

Use: Use Slider to set a rough value on a range where the feel matters more than the exact number, such as effort or brightness.
Not for: Do not use a slider when the exact value matters, for a count of things, or for a range with only a few values.
Instead: `NumberStepper` when the value is a small exact count, such as guests or sets
Instead: `TextField` when people know the exact number, such as weight or age
Instead: `Rating` when the value is a score out of five

- Do: Use a slider only when an approximate value is good enough; for an exact number use a TextField or NumberStepper.
- Don't: Do not use a slider for fewer than 6 steps or for a count of things; step those with NumberStepper. (checked: small-counts-step)
- Do: Choose `step` so that `min` to `max` holds no more values than a thumb can land on, roughly 20 or fewer on a phone. (checked: use-slider-steps)
- Do: Pass `format` with the unit ("6/10", "45 min") so the value shown above the track and read out means something.
- Do: Put the lowest value at the start of the track and the highest at the end, and start at a sensible default, not a random value.
- Don't: Use `labelHidden` only when the row already names the value in visible text right beside the slider.

## ProgressLine

Use: Use ProgressLine to show how far along a measurable thing is, such as a goal, an upload or steps completed.
Not for: Do not use it when you cannot measure progress, or for a quantity that can go over its limit.
Instead: `Spinner` when the wait is short and its length is unknown
Instead: `StepIndicator` when progress is a small number of named steps
Instead: `Meter` when the value is a quantity against a limit, such as a budget

- Do: Show a ProgressLine, not a Spinner, for any wait of 10 seconds or more, with text that says what is happening.
- Do: Put the figure in words next to the bar ("3 of 5 workouts", "60%"); the bar alone has no label or name.
- Do: Report `value` honestly and evenly; never jump to 90% and then stall, and never move it backwards.
- Do: If the work stalls or fails, replace the bar with a message that says what went wrong and what to do.
- Don't: Do not use `color` as the only sign of a state such as behind or over; say it in the text beside the bar.
- Do: For a long task people can stop safely, put a Cancel button beside the bar.

## Spinner

Use: Use Spinner for a short wait of unknown length in one part of the screen, such as saving or loading a section.
Not for: Do not use it for a whole screen of content, for waits under a second, or for waits longer than about 10 seconds.
Instead: `Skeleton` when a whole screen or list of content is loading
Instead: `ProgressLine` when the wait is 10 seconds or more, or progress can be measured
Instead: `Button` when the wait follows a button press; return a promise from its `onPress`

- Don't: Do not show a spinner for a wait under 1 second; a moving indicator that flashes by only distracts.
- Do: Use a Spinner for waits of about 2 to 10 seconds; past 10 seconds switch to a ProgressLine with an estimate.
- Do: Set `label` to what is happening ("Saving workout"), not the default "Loading", and show the same words beside it. (checked: use-spinner-label)
- Don't: Do not show more than one spinner on a screen; use one for the area that is waiting, or Skeleton for many parts.
- Don't: Do not use a spinner for content that fills the screen as it arrives; show Skeleton in the shape of the content.
- Do: Keep the spinner in the place where the result will appear, and remove it the moment the work ends or fails.

## TextField

Use: Use TextField when people type a short answer of their own, such as a name, an email address or a number.
Not for: Do not use it when the answer is one of a known set of options, or for search.
Instead: `Select` when the answer is one of a known list of options
Instead: `SearchField` when the text is a search query
Instead: `OtpInput` when the answer is a short one-time code

- Do: Give every field a short visible `label` in sentence case with no colon: "Email address". (checked: field-label)
- Don't: Do not use `placeholder` for the label or for instructions; it vanishes on typing. Use it only for an example.
- Do: Write `error` as what went wrong and how to fix it, in the label's words: "Enter an email address with an @".
- Don't: Do not write "Invalid", "Required", "Please" or "Oops" in `error`, and never clear what the person typed. (checked: use-field-error)
- Do: Set `keyboardType`, `autoComplete` and `secureTextEntry` to match the answer: number pad, email, password.
- Do: Show the measure with `unit` ("kg", "min") and also name it in `label` ("Weight in kg"); accept it if typed.

## Badge

Use: Use Badge for a small count or a one-word status attached to something, such as unread items or "New".
Not for: Do not use it for something that never changes, for a sentence, or as a control people can press.
Instead: `Chip` when the label can be pressed to filter or select
Instead: `Banner` when the status needs a sentence or an action
Instead: `Txt` when the label is permanent, not a state that comes and goes

- Do: Show a badge only for something new or changed that needs attention, and remove it once the person has seen it.
- Don't: Do not badge everything; keep to the few items that truly need attention, so a badge still means something.
- Do: Pass a number for a count (shown as "99+" past the limit) or a tag of at most 4 characters; put longer text in the row. (checked: badge-count)
- Do: Place the badge on or right beside the thing it describes, never loose in a corner of the screen.
- Don't: Do not let `tone` alone carry the meaning; the value or the row text must say it too ("Overdue", not a red dot).
- Do: With a dot (no `value`), add what it means to the row's own label ("Inbox, unread messages"); the dot is not read out.

## Avatar

Use: Use Avatar to stand for a person, next to their name or in a place where people expect to see who it is.
Not for: Do not use it for things that are not people, such as teams, places, categories or app features.
Instead: `AvatarGroup` when several people are shown together
Instead: `IconTile` when the picture stands for a thing or a category, not a person
Instead: `IconButton` when the picture is a control that opens the account or profile

- Do: Pass the person's full display name as `name`; it gives the initials and is what screen readers say. (checked: use-avatar-name)
- Do: Show the name as text next to the avatar wherever space allows; two initials do not identify a person.
- Do: Use one `size` for all avatars in a list: `sm` in dense rows, `md` in lists, `lg` only on a profile header.
- Don't: Do not make a bare Avatar the only way to open a profile; wrap the row in a control with its own label.
- Do: When the name is printed beside the avatar, group the two as one element so the name is read once, not twice.

## Divider

Use: Use it to draw a thin line between groups of content inside a card or a list when space alone does not show where one group ends.
Not for: Do not use it to separate every item on a screen or to stand in for a section title.
Instead: `SectionHeader` when a new section starts and needs a name
Instead: `ListGroup` when the lines sit between rows; rows draw their own
Instead: `Card` when a group needs its own surface, not a line

- Do: Group with space first: add a Divider only where related items already sit close and the groups still run together.
- Don't: Do not put a Divider between a title and the content it names; a title must sit closer to its own section than to the one above.
- Do: Use Divider inside lists and containers such as Card, between groups of content, not around a single item.
- Don't: Do not add a Divider between ListRow items; rows draw their own lines, and ListGroup adds the header and space around a group.

## ScrollArea

Use: Use ScrollArea on the web for a panel or preview that scrolls on its own and should wear the brand scrollbar.
Not for: Do not use it for the main page scroll, on a phone screen, or around content that already fits.
Instead: `Page` when the whole screen scrolls
Instead: `Sheet` when the content sits in a sheet, which already scrolls
Instead: `Shelf` when a row of cards scrolls sideways

- Don't: Do not put a ScrollArea inside another scroller that moves the same way; a vertical area inside a vertical page traps the scroll. (checked: nested-scroll)
- Don't: Do not show a scrollbar on a screen drawn for iOS or Android; the system flashes its own indicator while content moves. (checked: phone-scrollbar)
- Do: Give ScrollArea a `maxHeight` only when content can exceed it; a scrollbar with nothing more to scroll to frustrates people.
- Do: Let a partly cut row or card show at the edge of a ScrollArea, so people see there is more before any scrollbar appears.
- Don't: Do not make a ScrollArea scroll sideways for text or lists; keep scrolling vertical and let content wrap.
- Do: Keep the first screen of a ScrollArea useful on its own: put what matters most at the top, above the scroll.

## StepIndicator

Use: Use it to show how far someone is through a short flow with a fixed order, such as onboarding or checkout.
Not for: Do not use it for loading, for steps that can be done in any order, or when the number of steps changes along the way.
Instead: `ProgressLine` when you show how much of a task or a wait is done, not which step
Instead: `Tabs` when people may open the parts in any order
Instead: `Pagination` when people move through pages of results

- Do: Use StepIndicator only for a flow of three or more steps in a fixed order; a two-step flow does not need one.
- Don't: Do not pass a `count` above 10; more marks than that cannot be counted at a glance. (checked: use-steps-count)
- Don't: Do not change `count` during a flow; if answers add or remove steps, leave the indicator out.
- Do: Show the StepIndicator on every screen of the flow, in the same place, so people always know how many steps remain.
- Do: Pair it with a button that names the next step ("Add payment"), not a bare "Next".
- Don't: Do not let people skip ahead from a step they have not finished; keep `step` moving one at a time.

## Card

Use: Use it to group a few short, related facts about one thing, often as a way into its detail screen.
Not for: Do not use cards for a long list of similar items that people scan, search or compare.
Instead: `ListRow` when the items are alike and people scan or compare them
Instead: `Banner` when the content is a message people must notice
Instead: `StatTile` when the card would hold only a number and its label

- Do: Keep one Card to one thing: a few short facts, with the detail on the screen it opens.
- Don't: Do not show many like items (products, posts, results) as a column of cards; use ListRow so they can be scanned and compared.
- Do: With `onPress`, make the whole Card open one destination and name it with `accessibilityLabel` that reads the content.
- Don't: Do not put a Button or Link inside a Card that has `onPress`; place the second action beside or under the card. (checked: nested-pressable)
- Do: In a set of cards, keep one `tone` and one width for all of them; save `tone="accent"` for a single card.
- Don't: Do not rely on the `status` outline alone; say the state in the card text as well ("Over budget").

## ListRow, ListGroup

Use: Use ListRow for items of the same kind that people scan down, each with a short title and at most one extra fact, grouped in a ListGroup.
Not for: Do not use it for long text, for items of mixed shape, or for rows that open in place.
Instead: `Card` when items differ in shape or carry pictures and several facts
Instead: `Accordion` when tapping the row should reveal text in place
Instead: `DataTable` when each item has several values to compare in columns

- Do: Keep `title` to a few words that fit one line, and `subtitle` to one short fact; move longer text to the detail screen. (checked: truncated)
- Do: Give every row in a ListGroup the same parts in the same places: the same kind of `leading`, `subtitle` and `trailing`.
- Do: Put the most important fact in `title`; use `trailing` only for a short value or a Badge, and at most two or three kinds of marker.
- Do: Set `onPress` only on rows that open another screen, so the chevron always means "goes somewhere".
- Don't: Do not put a pressable control in `trailing` or `leading` of a row with `onPress`; use `leadingControl` for a checkbox. (checked: nested-pressable)
- Do: Pass `title` to ListGroup when a screen has more than one group, so each list has a name people and screen readers can use.

## DateTile

Use: Use it at the start of a schedule row to show the day an event falls on.
Not for: Do not use it as the only place a date appears, for date ranges, or as a way to pick a date.
Instead: `Calendar` when people choose a date or see a whole month
Instead: `WeekStrip` when people move between the days of one week
Instead: `Timeline` when events are shown in order with their times

- Do: Write the month and time in the text beside the tile ("5 January, 6:30pm"); the tile shows only the weekday and day number.
- Do: In that text, write dates as "5 January" without "th" or "st", and shorten the month ("5 Jan") only where space is tight.
- Do: Use DateTile as the `leading` of every row in a schedule list, or of none, so rows stay comparable.
- Don't: Do not use the tile colour to carry meaning such as "today" or "cancelled"; say it in the row text or a Badge.

## SectionHeader

Use: Use it to name a group of content on a screen, with an optional link to the full list.
Not for: Do not use it as the screen title, or above a group that has only one obvious item.
Instead: `ScreenTitle` when the text names the whole screen
Instead: `ListGroup` when the title belongs to one group of rows; pass it as `title`
Instead: `Divider` when groups need separating but no name

- Do: Make `title` say what the section holds in one to three words ("Upcoming classes"), not a generic word like "More".
- Do: Write `title` as a noun or short noun phrase with no full stop at the end. (checked: use-section-title)
- Do: Keep more space above a SectionHeader than between it and its content, so it reads as the title of what follows.
- Don't: Do not use `action` for commands such as "Add" or "Edit"; it is announced as a link, so it must go somewhere.

## Segmented

Use: Use it to switch one view between two to five closely related modes, such as Week and Month.
Not for: Do not use it to move between separate sections of the app, to run actions, or for more than five options.
Instead: `Tabs` when each option is its own panel of content, or options need counts
Instead: `TabBar` when the options are the main sections of the app
Instead: `Select` when there are more than five options or the labels are long

- Do: Give Segmented two to five `options`; on a phone five is the most that stays readable. (checked: segments-few-and-short)
- Do: Write each option `label` as a noun or noun phrase of one or two words ("Week", "Month"), all about the same length. (checked: segments-few-and-short)
- Do: Use it for closely related choices that change the same view; every option must be a state of that view.
- Don't: Do not make a segment run an action such as "Share"; every segment selects, none commands.
- Don't: Do not mix text-only and `swatch` options in one control; give every option the same kind of content.
- Do: Set `label` to what is being chosen ("Range"); it is not shown, but it names the control for screen readers.

## SearchField

Use: Use it at the top of a list or collection so people can find items by typing.
Not for: Do not use it for lists short enough to scan, or as a general text input.
Instead: `FilterBar` when people narrow a list by a few fixed properties, not free text
Instead: `Combobox` when people pick one value from a long list in a form
Instead: `CommandPalette` when search runs commands or jumps anywhere in the app

- Do: Set `label` to what can be searched ("Search workouts"); it is the placeholder and the accessible name, so "Search" alone is too little. (checked: field-label)
- Do: Filter results on every `onChangeText`, while people type, instead of waiting for a submit.
- Do: Place SearchField directly above the list it searches, and keep it pinned when that list scrolls.
- Do: Show the field open and at full width (27 characters or more), not hidden behind a lone search icon, wherever there is room.
- Do: Announce the result count when it changes ("5 results"), without moving focus out of the field.
- Do: Search the widest set first and let people narrow it with a filter; do not start limited to a subset.

## Tabs

Use: Use Tabs to split one screen into a few parallel panels of the same kind, where people need one at a time.
Not for: Do not use Tabs when people must compare the panels, for steps in order, or for the main sections of the app.
Instead: `Segmented` when the options change how one view is shown, not which content
Instead: `TabBar` when the options are the top-level sections of the app
Instead: `Accordion` when there are many sections or the labels are long

- Do: Keep each option `label` to one or two plain words ("All", "Mine"), in one capitalisation style, never all capitals. (checked: use-tab-labels)
- Do: Use as few tabs as fit one row without scrolling; if they do not fit, use another pattern.
- Do: Put the most used panel first and make it the starting `value`.
- Don't: Do not hide content behind Tabs that people need to see side by side; show it on one screen instead.
- Do: Give every panel the same layout with different data, and keep the Tabs directly above the panel they switch.
- Don't: Do not put Tabs inside a panel of other Tabs; one row of tabs per screen.

## Banner

Use: Use it for one message about the screen or the service that should stay visible until the person has dealt with it.
Not for: Do not use it for brief feedback after an action, for form field errors, or for more than one message at a time.
Instead: `Snackbar` when the message confirms an action just taken and can disappear
Instead: `Dialog` when the person must decide before going on
Instead: `EmptyState` when the message explains why the screen has no content

- Do: Show at most one Banner per screen; merge messages or keep the most important one. (checked: stacked-banners)
- Do: Keep `title` short with no full stop, and `body` to one or two short sentences that do not repeat the title.
- Do: Give a Banner at most one `action`, named for what it does ("Update payment"), not "OK". (checked: use-banner-action)
- Don't: Do not use `tone="danger"` for form validation errors; show those on the fields themselves.
- Do: Place the Banner at the top of the content, above the screen title or first section, at the content width.
- Do: Remove a `tone="success"` Banner when the person leaves the screen, and state the result in the `title`, not by colour.

## Snackbar, useSnackbar

Use: Use it for a short confirmation of something the person just did, with an optional Undo.
Not for: Do not use it for errors that need fixing, for anything people must read or act on, or for messages unrelated to their last action.
Instead: `Banner` when the message must stay until it is handled
Instead: `Dialog` when the person must choose before continuing
Instead: `Tooltip` when the text explains a control, not an event

- Do: Keep the message to two lines at most, and say what happened ("Booked Vinyasa 60, 18:30"), not "Success". (checked: use-snackbar-message)
- Don't: Do not put the only copy of important information in a Snackbar; it leaves on its own, so the result must also show on the screen.
- Do: Offer at most one action, and only one that can also be done elsewhere after the message has gone.
- Do: Use `tone="danger"` only for failures that matter right now; it interrupts screen readers, the other tones wait their turn.
- Don't: Do not move focus to a Snackbar or open one on screen load; show it only in answer to an action.
- Don't: Do not show a Snackbar for a problem the person must fix; use a Banner, which stays until dismissed.

## Skeleton

Use: Use it in place of a whole screen while its content loads for the first time, when the wait is between about one and ten seconds.
Not for: Do not use it for a single button or card that is working, for waits under a second, or for long tasks such as uploads.
Instead: `Spinner` when one part of the screen or one action is working
Instead: `ProgressLine` when the wait is over ten seconds or progress can be measured
Instead: `EmptyState` when loading has finished and there is nothing to show

- Do: Use Skeleton for a full-screen load only; for one card or one action use Spinner.
- Don't: Do not show a Skeleton when content arrives in under 1 second; show the content directly.
- Don't: Do not leave a Skeleton up for more than 10 seconds; for longer waits show ProgressLine with how much is left.
- Do: Set `blocks` to match the screen that is coming (the same order of hero, rows, cards and chart), so nothing jumps when it loads.
- Don't: Do not use a Skeleton after the person submits or saves; that is an action in progress, so show a busy Button or Spinner.
- Don't: Do not show real controls or other content beside a pulsing Skeleton; it should be the only thing on the screen while it runs.

## LineChart, Sparkline, Ring

Use: Use LineChart or Sparkline to show how one number changes over time, and Ring to show progress towards one goal.
Not for: Do not use them when the exact figures matter more than the shape, or to compare several series or categories.
Instead: `StatTile` when one number and its change are enough
Instead: `Meter` when the value is an amount against a limit
Instead: `DataTable` when people need to read exact values

- Do: Put the main message in words next to the chart (a title or a StatTile), so nobody has to read the line to get it.
- Do: Give LineChart an `accessibilityLabel` that names the measure and its values ("Sessions per week, up from 3 to 7").
- Don't: Do not write "rising fast" or "almost there" in a chart label; give the numbers and let people judge.
- Don't: Do not pass a `color` to Ring as the only sign of a state; add a `label` or `sub` that says it ("Over by 2").
- Do: Give Ring a `label` with the value ("70%"); without it the ring has no text for anyone who cannot see the arc. (checked: use-ring-label)
- Do: Use Sparkline only beside the figure it explains; the line fits its own highest and lowest value, so on its own it shows no scale.

## Accordion

Use: Use it for a list of independent questions or details where most people need only one or two of the answers.
Not for: Do not use it for content everyone needs to read, for very little content, or to split a form into steps.
Instead: `Tabs` when there are a few parallel sections and people switch between them
Instead: `ListRow` when each item should open its own screen
Instead: `StepIndicator` when the sections are steps to complete in order

- Don't: Do not put content that every user needs inside an Accordion; keep it visible on the screen.
- Do: Write each `title` in sentence case, short, and so that it says what the panel holds ("Who can see my data").
- Do: Keep each `body` to simple, short text; if it needs its own headings or controls, give it a screen.
- Don't: Do not use an Accordion when there are only one or two short items; show the text openly. (checked: use-accordion-count)
- Don't: Do not split a series of questions or a form across Accordion items; use one screen per step.
- Do: Prefer the brand setting that keeps several items open when people may compare answers; closing one on opening another hides it.

## StatTile

Use: Use it to show one key number with its label, and how it changed, where people need to read it at a glance.
Not for: Do not use it for a number measured against a limit, for a set of values to compare, or for text.
Instead: `Meter` when the number is measured against a budget, quota or goal
Instead: `LineChart` when the shape of the trend over time is the point
Instead: `ListRow` when the value is a detail in a list, not a headline figure

- Do: Show only the few numbers people act on; move the rest into a list or table they can scroll.
- Do: Set `label` to a short noun that names the measure ("Sessions"); it is cut off after one line.
- Do: Keep `value` short and put the unit in `unit` ("81.4" and "kg"), so the figure stays on one line. (checked: split-figure)
- Do: Set `better="down"` when a falling number is good news, so the change is not coloured as bad.
- Don't: Do not rely on `tone` alone to say a number is bad; add a `caption` that says why ("over budget"). (checked: use-stat-tone)
- Do: Use the same period for `delta` on every tile in a row and name it nearby ("vs last week").

## Meter

Use: Use it to show an amount against a known limit, such as a budget, a quota or a goal.
Not for: Do not use it for the progress of a task that is running, or for a number with no limit.
Instead: `ProgressLine` when you are showing how far a running task or a flow has got
Instead: `StatTile` when the number has no limit to compare it with
Instead: `Breakdown` when you are showing how a total splits into parts

- Do: Set `label` to what is being measured ("Guest passes") and use `caption` for the period or reset date.
- Do: Pass `format` so both the amount and the limit carry their unit ("€9.50", "3.2 GB").
- Do: Set `more="better"` for a goal and leave the default for a budget or quota, so the colour means the right thing.
- Don't: Do not hide or restyle the "left" and "over" text; it tells the status to people who cannot see the colour.
- Do: Stack several meters in one column with the same `format`, so their bars can be compared by length.
- Don't: Do not pass a `max` of zero or an unknown limit; show the plain number in a StatTile instead. (checked: use-meter-max)

## Breakdown, seriesColors

Use: Use it to show how one total splits into a few parts that add up to the whole.
Not for: Do not use it for values that do not add up to a whole, for change over time, or for many small parts.
Instead: `Bars` when the values are compared with each other and do not form a whole
Instead: `LineChart` when you are showing change over time
Instead: `DataTable` when there are many categories or exact figures matter most

- Do: Pass only parts that add up to one whole, all in the same unit.
- Do: Keep to a handful of parts and merge the small ones into "Other"; thin slices and near colours are hard to read.
- Do: Set `label` to say what is split and by what ("Time by class type"); it names the chart for screen readers.
- Do: Pass `format` so each amount shows its unit ("12 h"); the share is added for you.
- Don't: Do not refer to a part by its colour in nearby text ("the blue part"); use its label.
- Do: Use the same part labels in every Breakdown of the same data, so people can carry what they learned across.

## FilterBar

Use: Use it above a list to narrow it by one property, where exactly one option is chosen at a time.
Not for: Do not use it to switch between different views, to choose several values at once, or for settings.
Instead: `Segmented` when there are two to five fixed options that switch the view
Instead: `ChipGroup` when people can choose several values at once
Instead: `Select` when the choice is a form field, not a filter on a list

- Do: Place the bar directly above the list it filters, so the chosen filter stays in view with the results.
- Do: Include an "All" option as the first entry, so there is always a one-tap way to clear the filter.
- Do: Order `options` by how often they are used; only the first `max` show before the More chip.
- Do: Keep each option label to one or two words, so several chips fit whole on a phone line.
- Do: Set `label` to the property being filtered ("Class type"); it titles the sheet and names the group.
- Don't: Do not use filter chips to run actions or open pages; a chip only refines the content shown.

## WeekStrip

Use: Use it to show one week of activity at a glance and to let people pick a day to filter the content below.
Not for: Do not use it to enter a date in a form or to browse dates outside the current week.
Instead: `Calendar` when people need a whole month or to move between weeks
Instead: `Field` when a date is being entered in a form
Instead: `Bars` when the amount per day matters more than picking a day

- Do: Use it to filter content by day, such as sessions or tasks; use a picker for entering a date in a form.
- Do: Pass exactly seven consecutive days in `days`, starting on the weekday the user's locale starts with. (checked: use-week-days)
- Do: Set `today: true` on the current date and track the picked day in `selected`, since they are different states.
- Do: Say near the strip what the dot or count stands for ("sessions"), since a mark with no legend has no meaning.
- Do: Pass `onSelect` only when picking a day changes the content below; leave it out for a read-only summary.
- Don't: Do not shrink the strip below full width; seven days side by side need all of it to stay easy to tap. (checked: touch-target)

## Timeline

Use: Use it for three or more separate events that happen at different times, such as a day's plan or a history.
Not for: Do not use it for steps the user must work through, for items with no time, or for long text.
Instead: `StepIndicator` when you are showing progress through a flow
Instead: `List` when the items have no times or share the same time
Instead: `Calendar` when the events spread over many days

- Do: Keep `items` in one time order from first to last; never mix orders or place an item out of sequence.
- Do: Give each item a short, distinct `title` that names the event, and keep `detail` to one brief line.
- Don't: Do not put full event details in an item; pass `onPress` to open a page with the rest.
- Don't: Do not use it as a progress indicator or as a list of tasks the user must complete.
- Do: Write every `time` in one format ("07:00", not "7am" beside "18:00"), so the column scans cleanly.
- Do: Add "done" in `detail` for finished items when it matters; the filled dot is the only visual sign.

## EmptyState

Use: Use it where a list, search or section has finished loading and has nothing to show, to say why and what to do next.
Not for: Do not show it while content is still loading or when the load failed.
Instead: `Skeleton` when the content is still loading
Instead: `Banner` when something went wrong and the user needs to know about the error

- Don't: Do not leave the area blank: say that nothing is there, so people do not think it is loading or broken.
- Don't: Do not show the empty state while data is still loading; show progress and switch only when the result is empty.
- Do: Use `body` to say how the area gets filled ("Star a class to see it here"), in one sentence.
- Do: Pass `action` and `onAction` with the one next step ("Show all", "Log a workout") so the screen is not a dead end. (checked: use-empty-action)
- Do: Keep `title` short and phrase it positively where you can: "Start by logging a workout", not "You have no workouts".
- Don't: Do not joke or use internal terms in `title` or `body`; use plain, direct words.

## PhotoHero

Use: Use it once at the top of a screen to feature one item with a photo, a short title and one action.
Not for: Do not use it for several competing promotions, for long text, or with a photo that carries needed information.
Instead: `Card` when the item has no photo or needs more than a title and one line of detail
Instead: `Carousel` when several featured items share the same place
Instead: `Shelf` when you are listing several items with pictures

- Do: Keep `title` to a few words that fit in two lines; text over a photo should stay minimal.
- Do: Test with the lightest, busiest photo you expect; hero text must still reach 4.5:1, or 3:1 when large. (checked: on-media-contrast)
- Don't: Do not pick photos with the subject or with detail where the text sits; the scrim darkens that area.
- Don't: Do not use a photo that contains words or facts people need; the photo is hidden from screen readers.
- Do: Set `cta` to a verb for what the tap does ("Start"), and always pass `onPress` with it. (checked: use-hero-cta)
- Do: Use `meta` for one short fact ("45 min"); it is cut off after one line.

## Shelf

Use: Use a shelf for a short set of closely related cards that people browse sideways, such as programs or recent items.
Not for: Do not use it for long lists, for unrelated items, or for content people must not miss.
Instead: `List` when there are many items or people need to scan and compare them all
Instead: `Grid` when all the cards should be visible at once
Instead: `Carousel` when one full-width card shows at a time with a pager

- Do: Keep the shelf short enough to reach the last card in 3 to 4 swipes; show longer sets as a list. (checked: use-shelf-length)
- Do: Put the most interesting card first, since the first card sets what people expect from the rest.
- Do: Keep all cards in one shelf of the same kind, so people can predict what is off screen.
- Do: Let the cut-off next card show that the row scrolls; do not rely on dots, which people often miss. (checked: shelf-shows-more)
- Don't: Do not put content people must see only in a shelf; make it reachable another way, such as `action` "See all".
- Do: Set `title` to name the group ("Programs"), so the cards have a heading and `action` has a clear target.

## Sheet

Use: Use a sheet for a short task or a few choices that belong to the screen behind it, such as filters or a quick form.
Not for: Do not use it for long or multi-step work, for moving between pages, or for a yes or no decision.
Instead: `Dialog` when the user must confirm or cancel one decision
Instead: `ActionSheet` when the content is only a list of actions on one item
Instead: `Menu` when a few commands should open next to the control that was tapped

- Do: Keep the task short: if the content needs several steps or a lot of reading, push a full screen instead.
- Don't: Do not open a sheet from inside a sheet; close the first one before showing the next.
- Don't: Do not use a sheet to move between pages of the app; it is for a brief side step from the current screen.
- Do: Give the sheet a visible close button as well as the grabber, since a swipe down is easy to miss and hard for some people.
- Do: Set `title` to the task in a few words ("Filter classes"), since it is also the name screen readers announce.
- Do: Pair a button that saves ("Apply", "Done") with a way to leave without saving, so finishing is not the only exit.

## Dialog

Use: Use a dialog to make the user confirm an uncommon action with serious results, such as losing data that cannot be restored.
Not for: Do not use it for routine or undoable actions, for plain information, or when the app starts.
Instead: `Snackbar` when the action can be undone, so a short message with Undo is enough
Instead: `Banner` when you only need to tell the user something and no decision is needed
Instead: `ActionSheet` when the user must pick between more than two ways to go on

- Do: Confirm only uncommon actions that cannot be undone; frequent dialogs teach people to tap through without reading.
- Don't: Do not show a dialog just to give information; put it in the page where it applies.
- Do: Make `title` restate the specific action ("End this workout?"), never "Are you sure?" or "Error". (checked: use-dialog-wording)
- Do: Set `confirm` to a one or two word verb for the outcome ("Delete plan"), never "OK" or "Yes".
- Do: Use `body` only to state what will be lost, in one short sentence, and keep `title` to two lines at most.
- Do: Set `destructive` when confirming loses data, and keep the Cancel button so there is always a safe way out.

## Fab, AppNav

Use: Use it for the one most common, constructive action of a screen, such as creating or logging something.
Not for: Do not use it for destructive, minor or unclear actions, or on a screen whose main action is simply tapping the content.
Instead: `Button` when the action belongs to one card or form, not to the whole screen
Instead: `FabMenu` when the main action splits into a few related choices
Instead: `IconButton` when the action is secondary and can sit in the top bar

- Do: Show at most one Fab per screen, for the action most people come to that screen to do.
- Don't: Do not use a Fab for destructive or minor actions such as delete, archive or settings.
- Don't: Do not add a Fab to every screen; leave it out when no single action stands above the rest.
- Don't: Do not attach a Fab to each item in a list; it acts for the whole screen.
- Do: Write `label` as verb plus object ("Log a workout"), since it is the spoken name even when only the icon shows.
- Do: Pick an `icon` people already link with the action, such as plus for create, because it may show with no label.

## Link

Use: Use a link for a piece of text that takes the user to another screen or page.
Not for: Do not use it for an action that changes or submits something, or as the main action of a screen.
Instead: `Button` when tapping does something (save, delete, start) instead of going somewhere
Instead: `ListRow` when the whole row opens a screen

- Do: Write link text that names what opens ("See the class rules"), so it makes sense when read on its own.
- Don't: Do not use "Click here", "Learn more" or "Read more" as the whole link text.
- Do: Put the most informative words first and drop any word that does not help describe the destination.
- Do: Use the same text for links to the same place and different text for links to different places.
- Don't: Do not rely on colour alone to mark a link inside a sentence; keep the underline, or reach 3:1 against the text around it.
- Do: Make the link open exactly what its text promises, with no extra step such as a form in between.

## Rating

Use: Use it to show a score out of five, or to let people give one, for things like a class or a session.
Not for: Do not use it for a yes or no opinion, for a precise amount, or as a like button.
Instead: `IconToggle` when people mark something as a favourite, on or off
Instead: `Slider` when the value is an amount on a wide range
Instead: `Segmented` when the choices are a few named options, not a score

- Do: Show the number of ratings beside an average score ("4.6 (128)"); an average alone is not trusted.
- Do: Let people rate in place by passing `onChange`, without sending them to a separate screen.
- Do: Set `label` to what is being rated ("Rate this class"), since it is the only name a screen reader hears.
- Do: Keep the star for scores; use the heart glyph only where its meaning as a score is clear.
- Don't: Do not change `max` between screens; keep one scale so scores can be compared.
- Do: Pass whole numbers when the user sets a rating; keep fractions for read-only averages.

## NumberTicker

Use: Use it for one number that changes as a result of something the user just did, such as a new total or a streak.
Not for: Do not use it for numbers that never change on screen or that update on their own all the time.
Instead: `Txt` when the number does not change while the screen is open
Instead: `StatTile` when the number needs a label and its change shown
Instead: `Price` when the number is an amount of money

- Do: Animate only a number that changes because of a user action; show a static number as plain text.
- Don't: Do not use it for values that keep updating by themselves, such as a timer; each change is announced.
- Do: Pass `format` so the unit is part of the text ("1,640 kg"); the whole string is what gets announced.
- Do: Use at most one ticker per result, so a single action does not set several numbers moving.
- Do: Make `format` round to the precision you show, so the count does not flicker through decimals.
- Don't: Do not use the count to delay a result people are waiting for; the final value should be readable at once.

## NumberStepper

Use: Use it for a small count that people nudge up or down a few steps from a sensible starting value, such as guests, reps or sets.
Not for: Do not use it for wide ranges or exact values people already know, such as age, price or a body weight far from the default.
Instead: `Slider` when the range is wide and the exact value matters less than the rough position
Instead: `TextField` when people know the exact number and typing it is quicker than tapping

- Do: Start `value` at the most common answer (1 guest, 2 diners), so most people tap once or not at all.
- Don't: Do not use a stepper when reaching a likely value takes many taps; use a slider or a typed field. (checked: wide-range-slides)
- Do: Set `min` and `max` to the real limits, so minus and plus grey out when a limit is reached. (checked: use-stepper-limits)
- Do: Keep `step` at 1 unless the task needs another (2.5 kg plates), and name the unit in `unit`.
- Do: Write `label` as the thing counted ("Guests", "Weight"), since each button reads it out as its name.
- Don't: Do not set `labelHidden` unless the row beside the stepper already names what it counts. (checked: field-label)

## OtpInput

Use: Use it to ask for a short numeric code that was just sent by text message or email.
Not for: Do not use it for passwords, PINs people choose themselves, or codes that contain letters.
Instead: `TextField` when the code has letters, varies in length, or is a password

- Do: Set `length` to the exact number of digits you send, and say that number in the message and in `error`.
- Do: Write `label` so it says where the code is: "Code from the text message", not "Code".
- Do: Write `error` as what is wrong and what to do: "The code must be 6 numbers", "That code has expired. We sent a new one".
- Do: Put a way to get a new code next to the field ("Not received a text message?").
- Don't: Do not wrap it in anything that blocks paste or autofill; nobody should have to retype a code by hand.

## Select

Use: Use it to pick one option from a list too long to show on the page, about six to fifteen options.
Not for: Do not use it for five options or fewer, for choosing several things, or for values people can type faster than they can find.
Instead: `RadioGroup` when there are five options or fewer and they fit on the page
Instead: `Combobox` when the list is long and people know what they are looking for
Instead: `ChipGroup` when people may choose more than one

- Don't: Do not hide five options or fewer in a Select; show them as radio buttons or a segmented control. (checked: few-options-visible)
- Do: Order `options` in a way people can predict: most common first, alphabetical, or in number or date order.
- Do: Preselect `value` when one answer suits most people; leave it null only when there is no fair default.
- Don't: Do not use a Select for things people know by heart, such as a birth year or a country; let them type.
- Don't: Do not make the options of one Select depend on another Select on the same screen.
- Do: Write `label` as the question's noun ("Main goal"); it stays visible as the sheet title while the list is open. (checked: field-label)

## ChipGroup

Use: Use it to let people narrow a list by switching a handful of short filters on and off, with the result showing at once.
Not for: Do not use it for settings, for actions, or for more options than fit in a line or two.
Instead: `Checkbox` when there are more than about eight choices, or the labels are longer than two words
Instead: `Segmented` when exactly one of two to five options is always on and it switches the view
Instead: `Switch` when the choice is a setting that turns something on or off

- Do: Use chips to refine the content shown beside them; each chip turns one filter on or off.
- Don't: Do not show more than about eight chips; a longer set of choices reads better as a list of checkboxes. (checked: chip-wall)
- Don't: Do not use a chip for a setting that is saved; use a switch or a checkbox. (checked: settings-switch)
- Do: Set `single` when only one choice can hold, so the chips read out as radio buttons and a tap replaces the choice.
- Do: Order chips by how often they are used or in their natural order (sizes, times), not at random.

## AvatarGroup

Use: Use it to show at a glance who is in something, such as a class, a squad or a shared plan.
Not for: Do not use it when people need to read every name, pick a person, or see each person's status.
Instead: `Avatar` when there is one person
Instead: `List` when every person must be named, tapped or shown with a status

- Do: Keep `max` at 5 or fewer faces; the rest are counted, not drawn. (checked: use-avatars-max)
- Do: Pass every person in `names`, not only the ones shown, so the count and the spoken list are exact.
- Do: Use full names ("Alex Moreno"); they make the initials and are read out as the group's description.
- Do: Put the same people in a List one tap away when the group is long; nobody can read names off initials.
- Don't: Do not use the group as the only place a fact is shown, such as who booked or who is the coach.

## Calendar

Use: Use it to pick a day close to today when seeing the weekday and which days are busy helps, such as booking a class.
Not for: Do not use it for dates people know by heart or dates far from today, such as a date of birth.
Instead: `TextField` when the date is known and far away, such as a birth date or an expiry date
Instead: `WeekStrip` when the choice is among the next few days only
Instead: `ChipGroup` when only a handful of dates are on offer

- Do: Use a calendar for dates within about a year of today; beyond that, let people type the date.
- Don't: Do not ask for a date of birth or another memorised date with a calendar.
- Do: Ask for a date once; carry the chosen day forward instead of showing the calendar again later in the flow.
- Do: When only a few dates are valid, list those dates instead of showing a whole month.
- Do: Explain what a dot from `marks` means in text near the calendar ("Days with classes"); a dot alone says nothing.
- Do: Show the calendar on the page or right under its field, not on a separate screen.

## ActionSheet

Use: Use it to offer a few choices that follow from something the person just did to one item, such as tapping Cancel on a draft.
Not for: Do not use it for navigation, for settings, or to tell people about a problem they did not cause.
Instead: `Menu` when the person opens the list of actions themselves from a "more" button
Instead: `Dialog` when you only need a yes or no before a risky action, or must report a problem
Instead: `Sheet` when the content is a form or more than a list of actions

- Do: Keep `actions` few enough that the sheet never scrolls; move the rest to the item's own screen. (checked: use-action-sheet)
- Do: Mark an action that deletes or discards with `destructive` and list it first, where it is noticed.
- Do: Keep `title` to one line that names the thing acted on ("Leg day"), not a question or a sentence.
- Do: Label each action with a verb that says the outcome ("Delete draft", "Save draft"), never "OK" or "Yes".
- Don't: Do not open an action sheet unless the person asked for it by acting; it interrupts the task.
- Don't: Do not rename `cancel` to something that acts; it must close the sheet and change nothing. (checked: platform-action-sheet)

## SideNav, AppNav

Use: Use it on wide screens to move between many pages that fall into a few groups, such as docs or a dashboard.
Not for: Do not use it on a phone or for five sections or fewer, where a tab bar leaves more room for content.
Instead: `TabBar` when the app has two to five main sections, or the screen is narrow
Instead: `NavRail` when a wide screen has a few top level sections that need icons, not a long list
Instead: `Tabs` when the pages are a few views of one thing

- Do: Keep it to two levels: `groups` and their items. Deeper pages belong on the page itself.
- Do: Give each group a short `title` of one to three words, and leave out words like "the" and "all".
- Do: Reach for a tab bar first; choose a side menu only when there are more areas than a tab bar holds.
- Don't: Do not put the most important page or action last in a long menu; it can fall below the screen edge.
- Do: Give each side menu on a screen its own `label` ("Docs", "Account"), so the landmarks can be told apart.
- Do: Set `value` to the open page on every page, so the current entry is marked and read out as selected. (checked: nav-current-marked)

## PageIndex

Use: Use it for a set of long reading pages that belong together, such as docs, a handbook or a help area.
Not for: Do not use it for steps people must finish in order, or for a handful of short pages.
Instead: `SideNav` when you need only the menu, without sections or a pager
Instead: `StepIndicator` when the pages are steps of one task, such as a form
Instead: `Tabs` when there are a few short pages on one topic

- Do: Make each `sections` label match its heading on the page word for word.
- Do: List every heading of the page in `sections`, including the first; never only the lower ones.
- Do: Keep headings short, so the "On this page" list can be scanned and does not wrap.
- Do: Set `prev` and `next` labels to the titles of those pages, not a bare "Previous" and "Next".
- Don't: Do not split one piece of content over several pages unless it gets easier to use or faster to load.
- Don't: Do not use the pager for a form or checkout; use a Continue button and a back link.

## Menu

Use: Use it to tuck the less used actions for one item or screen behind a "more" button.
Not for: Do not use it to hide the main action of a screen, to navigate between sections, or to pick a value in a form.
Instead: `Button` when the action is the main one on the screen and should stay visible
Instead: `Select` when the list is a set of values to choose from, not actions
Instead: `ActionSheet` when the choices follow from an action the person just took, such as confirming a delete

- Do: Start each item `label` with a verb that says what it does: "Share", "Add to calendar", "Cancel booking".
- Do: List the most used items first; people read a menu from the top and stop when they find theirs.
- Do: Give every item an `icon` or give none; do not mix items with and without icons in one menu. (checked: use-menu-icons)
- Don't: Do not add an `icon` that does not clearly show the action; a wrong icon is worse than no icon.
- Do: Keep the menu short enough to read at a glance; split a long one or move items onto the screen.
- Do: Write the trigger `label` as what the menu is about ("Class options"), not "More" or "Menu". (checked: a11y-name)

## FabMenu

Use: Use it when the main thing to do on a screen comes in two to six closely related kinds, such as logging a workout, a meal or a check-in.
Not for: Do not use it for a single action, for unrelated actions, or for destructive or rarely used ones.
Instead: `Fab` when the screen has one main action
Instead: `Menu` when the actions are secondary or apply to one item, not the whole screen

- Do: Give `actions` two to six entries; with one, use a Fab, and with more, move some to a Menu. (checked: use-fab-menu-count)
- Do: Keep every action a variant of the one thing `label` names (Log: Workout, Meal, Check-in).
- Don't: Do not stack several small floating buttons or a speed dial beside it; the FAB menu replaces them.
- Don't: Do not pair a FAB menu with an extended (labelled) main button.
- Do: Keep action labels to one or two words that complete the main label: "Workout", not "Log a new workout".

## TimePicker

Use: Use it to ask for a time of day, such as a class start or a reminder.
Not for: Do not use it for a length of time, or when only a few fixed times can be chosen and they are not passed as `slots`.
Instead: `NumberStepper` when you are asking how long, in minutes or rounds, not when
Instead: `Select` when the times on offer are a long fixed list with labels

- Do: Pass `slots` when only certain times can be booked, so people choose from what exists.
- Do: Keep `slots` in clock order and to about ten; split a longer day into morning, afternoon and evening. (checked: use-time-slots)
- Do: Offer minutes in steps that divide an hour (5, 15, 30) when the exact minute does not matter.
- Do: Show the picker in the page or right under its field, not on a separate screen. (checked: typed-time-inline)
- Do: Write `label` as what the time is for ("Reminder time", "Class starts"), not "Time". (checked: field-label)
- Do: For a typed time, say in the error what is wrong and the format expected ("Enter a time like 18:30").

## RefreshScroll

Use: Use it on a list or feed that changes on the server, so people can pull down to fetch the newest content.
Not for: Do not use it on forms, on content that updates by itself, or on screens that never change.
Instead: `Button` when reloading is the main way forward, such as "Try again" after an error
Instead: `Skeleton` when the screen is loading for the first time and no pull started it

- Do: Also offer a visible reload control, such as a "Refresh" item in a Menu, that calls the same `onRefresh`.
- Do: Set `refreshing` to true when a reload starts from a button too, so the same spinner shows.
- Do: Set `refreshing` back to false as soon as the load ends, whether it worked or failed.

## SwipeRow

Use: Use it as a shortcut for one or two frequent actions on a list row, mainly removing or archiving it.
Not for: Do not use it as the only way to reach an action, or on rows inside something that already swipes sideways.
Instead: `Menu` when the row has more than two actions or they are not worth a gesture
Instead: `ListRow` when the row only opens a detail screen

- Do: Offer every swipe action again in a visible place, such as a Menu on the row or on its detail screen.
- Do: Keep swipe actions to what people expect behind a swipe: Delete, Remove, Archive.
- Do: After a `destructive` action runs, ask to confirm or show a Snackbar with Undo.
- Do: Give the same `actions` in the same order to every row of a list, whatever the row's state.
- Don't: Do not put swipe rows inside a carousel, pager or tabs that also swipe sideways.

## ChatThread

Use: Use it to show a back and forth conversation between the person and one other party, such as a coach or an assistant.
Not for: Do not use it for notifications, comments under content, or a history of events.
Instead: `Timeline` when the entries are events over time, not messages between two parties
Instead: `List` when you are listing conversations to open, not showing one
Instead: `Banner` when it is a single message from the system

- Do: Give every message from the other side a `name`, so each turn is shown and read out with who said it. (checked: chat-plain-needs-sender)
- Do: When the other side is a bot, say so in its first message along with what it can help with.
- Do: Keep messages short; put long detail behind an Accordion or on its own screen instead of one tall bubble.
- Don't: Do not jump to the end of a long new reply; keep its first line in view so people read from the start.
- Do: Write `label` as who the talk is with ("Chat with Coach Sam"), so the log region is named. (checked: a11y-name)
- Don't: Do not move focus to a new message; the log announces it while the person keeps typing.

## Carousel

Use: Use it to let people swipe through a few similar cards or photos, one at a time, when seeing them all is optional.
Not for: Do not put anything people must see or act on in a later page, because most people never swipe that far.
Instead: `Shelf` when the cards are a browsable row that scrolls freely instead of snapping one page at a time
Instead: `PhotoHero` when there is one image or message that matters most
Instead: `List` when people need to compare or scan all the items

- Do: Pass at most 5 `items`; people rarely go past the first few and longer sets are hard to revisit. (checked: use-carousel-count)
- Don't: Do not make the carousel advance by itself; this component only moves when swiped, so do not add a timer around it.
- Do: Repeat anything important from a later page elsewhere on the screen, so it is not lost to people who never swipe.
- Do: Keep each page to one image and a short line of text; do not pack dense content into a page.
- Do: Make `label` name the set ("Coaches"), not the widget ("Carousel"), so the region is announced by its content.
- Do: Give every page a route by keyboard and screen reader to its content, for example a pressable card inside `renderItem`.

## DataTable

Use: Use it to show records that share the same fields, so people can find a row and compare values down a column.
Not for: Do not use it to lay out a screen, or for a simple list where each item has one or two facts.
Instead: `ListGroup` when each item has a title and one or two details and nobody compares columns
Instead: `StatTile` when there are only a few headline numbers
Instead: `Breakdown` when the rows are parts of one whole

- Do: Put a name people recognise in the first column (member name, not a generated id); it titles each card on narrow screens.
- Do: Order `columns` by importance and keep related columns next to each other.
- Do: Set `maxHeight` on a table taller than the screen so the header row stays in view while rows scroll.
- Do: Mark number columns `numeric: true` so they line up at the end in tabular figures and are easy to compare.
- Do: Make `label` state what the table holds ("Members", "Payments this month"); it is the table's caption for screen readers.
- Don't: Do not use DataTable to line things up on a page; table roles tell screen readers the content is data.

## CommandPalette

Use: Use it as a quick way for frequent users to jump to any page or run any action by typing its name.
Not for: Do not make it the only way to reach a page or action, and do not use it to pick a value in a form.
Instead: `Combobox` when the person is choosing a value for a field
Instead: `SearchField` when the person is searching content, not pages and actions
Instead: `Menu` when there are only a few actions and they belong to one thing on screen

- Do: Give every command another visible route (a menu item, a button, a nav entry); the palette is a shortcut, not the feature.
- Do: Show a visible way to open the palette, such as a search button, since a keyboard shortcut is hidden and absent on touch.
- Do: Write each command `label` as a clear name people would type: the page name ("Members") or verb and object ("New class").
- Do: Set `group` on related commands so they sit under one title ("Pages", "Actions"), and reuse the same few group names.
- Don't: Do not put emoji in command labels; use the `icon` prop for a visual cue. (checked: use-command-emoji)
- Don't: Do not bind the open shortcut to a key the platform already uses, such as copy, paste or find.

## NavRail

Use: Use it for the app's 3 to 7 main sections on tablets and wider windows, in place of the bottom tab bar.
Not for: Do not use it on a phone, for actions, or for secondary pages inside a section.
Instead: `TabBar` when the window is phone width
Instead: `SideNav` when there are more than 7 destinations or they need groups
Instead: `AppNav` when you want the library to pick tab bar, rail or side menu for the platform and width

- Do: Pass 3 to 7 `items`; with fewer than 3 use tabs, with more than 7 use a side menu. (checked: use-rail-count)
- Do: Use the rail only on medium and wider windows; on a compact phone window use the tab bar.
- Do: Give every item both an `icon` and a short `label` of one or two words; do not rely on the icon alone.
- Do: Keep the rail in the same place with the same items on every top-level screen.
- Don't: Do not put actions (Add, Share) in `items`; items are destinations, and the one main action goes in `action`.
- Do: List only top-level destinations that must be reachable from anywhere in the app.

## Tooltip

Use: Use it to add a short optional hint to a control, most often to name an icon button.
Not for: Do not use it for anything people need in order to finish the task, or for content with links or buttons.
Instead: `Field` when the hint is an instruction or requirement for an input; show it under the field
Instead: `Banner` when the message is important and must stay visible
Instead: `Sheet` when the explanation is long or contains links or actions

- Don't: Do not put instructions, field requirements or errors in `label`; a tooltip disappears, so task-critical text stays on screen.
- Do: Keep `label` to a few words on one line; it is cut after one line. (checked: use-tooltip-length)
- Don't: Do not repeat the visible text of the control in `label`; if there is nothing useful to add, leave the tooltip out.
- Do: Wrap a focusable control (IconButton, Button), not plain text, so keyboard users get the hint on focus as well as hover.
- Do: Use tooltips the same way across the app, for example on every icon-only button in a toolbar, not on a few.
- Don't: Do not place a tooltip where it would cover content people need while reading it; it cannot be dismissed without moving away.

## IconToggle

Use: Use it for a single on or off state on one item that takes effect at once, such as save, follow or mute.
Not for: Do not use it for a one-off action, for a setting in a form, or to choose between several options.
Instead: `IconButton` when pressing it does something once and leaves no state behind
Instead: `Switch` when it is a setting in a list or form and has room for a text label
Instead: `Segmented` when the person picks one of several options

- Do: Keep `label` the same in both states and name the thing it toggles ("Mute", "Save class"); the pressed state is announced for you.
- Don't: Do not swap `label` between "Mute" and "Unmute" while also reporting pressed; that reads as "Unmute, pressed".
- Do: Use only for two states; for an action that runs once (share, delete) use IconButton.
- Do: Pick an icon people already know for the state (heart, bookmark, bell) and add a Tooltip if it could be misread.

## Breadcrumb

Use: Use it on pages three or more levels deep, to show where the page sits and let people step up a level.
Not for: Do not use it on flat apps with one or two levels, in step-by-step flows, or as the only navigation.
Instead: `BackButton` when a phone screen only needs to go up one level
Instead: `StepIndicator` when the trail would show steps in a linear flow
Instead: `SideNav` when people need to move between sections, not up the hierarchy

- Do: List the page's place in the site structure, from the top level down; never the pages the person happened to visit.
- Do: Put the current page last and give it no `onPress`; every earlier item gets an `onPress` that opens a real page. (checked: use-breadcrumb-trail)
- Don't: Do not include category names that have no page of their own.
- Do: Start the trail at the top level (Home or the section root) and use each page's own title as its `label`.
- Do: On a phone pass only the last one or two levels, so the trail stays on one line.
- Don't: Do not drop the main navigation because a breadcrumb is present; it adds to navigation, it does not replace it.

## Pagination

Use: Use it to split a long list or table into pages when showing everything at once would be slow or overwhelming.
Not for: Do not use it for steps in a form or flow, or when everything fits on one page.
Instead: `StepIndicator` when the pages are steps of one task
Instead: `Button` when a linear journey needs Continue and Back
Instead: `Carousel` when people swipe through a few cards

- Don't: Do not render Pagination when `count` is 1. (checked: use-pagination)
- Don't: Do not use it to move through a form or other linear journey; use a Continue button and a back link.
- Do: Split into pages only when it makes the list faster or easier to use, and most people need only the first page or two.
- Do: Say the page in the screen title too ("Members, page 2 of 9"), so people know the content changed.
- Do: If the list shrinks and `page` is past `count`, send people back to page 1.

## ButtonGroup

Use: Use it for two or three related actions of equal weight that act on the same thing, such as player or toolbar controls.
Not for: Do not use it to choose between options, to navigate, or to hold the screen's main action.
Instead: `Segmented` when the buttons select one option and it stays selected
Instead: `Menu` when there are more than three actions
Instead: `Button` when one action is the main one and needs `kind="primary"`

- Do: Pass 2 or 3 `buttons`; move further actions into a Menu. (checked: use-button-group)
- Do: Write each button `label` as a verb or verb and noun ("Pause", "Skip set"), in sentence case.
- Do: Keep labels short and of similar length so the buttons look like one set.
- Don't: Do not put the screen's main action in the group; every button here is secondary, so the main one stands outside as a primary Button.

## Combobox

Use: Use it to pick one or several values from a long list by typing part of the name.
Not for: Do not use it for short lists, for free text, or for searching content.
Instead: `RadioGroup` when there are 5 or fewer options and one is picked; keep them all visible
Instead: `Select` when there are roughly 6 to 15 options and no need to type
Instead: `SearchField` when any text is allowed and nothing is picked from a set list

- Don't: Do not use a combobox for 5 or fewer options; show them all as radios or checkboxes. (checked: few-options-visible)
- Do: Use it when the list is long (more than about 15) and people know the name of what they want. (checked: use-combobox-few)
- Do: Use it only when the value must come from `options`; for free text use a text field.
- Do: Give it a visible `label` naming what is chosen ("Exercise"), not an instruction ("Type here").
- Do: Set `multiple` only when several values really apply; for a single choice leave it off so picking closes the list.

## TabBar, AppNav, useMainAction

Use: Use it for moving between the 3 to 5 top-level sections of a phone app.
Not for: Do not use it for actions, for views of the same content, or for sections deeper in the app.
Instead: `AppNav` when you want the right navigation for the platform and width; prefer it over using TabBar directly
Instead: `Tabs` when switching between views inside one screen
Instead: `NavRail` when the window is tablet width or wider

- Do: Pass 3 to 5 `items`; two sections are a segmented control, and more than five hide destinations. (checked: tab-count)
- Don't: Do not put actions (Add, Scan) in `items`; tabs only navigate, and the one main action goes in `center` or the top bar.
- Don't: Do not remove or disable a tab when its section is empty; keep it and explain the empty state in the section.
- Do: Keep the tab bar visible on every screen of a section; hide it only under a modal.
- Do: Give every tab a `label` of one word where possible ("Home", "Classes"), alongside its icon.
- Do: Set `badge` only for information that needs attention, and set `badgeLabel` so it is read as "2 items", not "2".

## TopBar, Brandmark

Use: Use it at the top of a screen to say where the person is, with a way back and the few actions for that screen.
Not for: Do not use it to move between sections or to hold more than a few controls.
Instead: `TabBar` when the controls switch between top-level sections
Instead: `ScreenTitle` when the screen needs a heading in the content and no bar actions
Instead: `Menu` when extra actions do not fit; put them behind one More button in `trailing`

- Do: Keep `title` under 15 characters: a word or short phrase naming this screen. (checked: use-top-title)
- Don't: Do not use the app name as `title`; it says nothing about where the person is. Show the Brandmark in `leading` on the home screen.
- Do: Put back or the brandmark in `leading` and all actions in `trailing`. (checked: bar-actions-trailing)
- Do: Keep `trailing` to the few actions people use most on this screen and move the rest into a More menu. (checked: crowded-bar)
- Do: Use plain icon buttons with a `label` in the bar, at most one emphasised action, and place it last. (checked: bar-filled-action)
- Do: Use BackButton for going back; do not draw a custom control or label it "Back".
