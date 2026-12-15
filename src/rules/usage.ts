import type { ResolvedRules, RuleMeta } from './types';

/**
 * Usage rules: how a component is meant to be used (src/docs/guidance.ts),
 * checked at runtime from its props. Each library component reports a few
 * facts as it renders (useUsageReport); these checks turn them into findings
 * for the design check: the overlay and console in development, on iOS and
 * Android too, and the screen scripts (check-app, design-check) on the web.
 *
 * Only rules a prop can show are here: a count, a missing handler, a generic
 * word. Each one is the automated half of a researched guideline; that
 * guideline's entry names it in `checkedBy`.
 */

type Facts = Readonly<Record<string, number | string>>;
type UsageRule = RuleMeta & {
  /** The component's docs page (COMPONENT_DOCS id). */
  component: string;
  check: (f: Facts, r: ResolvedRules | null) => string | null;
};

const HIG = 'https://developer.apple.com/design/human-interface-guidelines';
const NNG = 'https://www.nngroup.com/articles';
const GOVUK = 'https://design-system.service.gov.uk/components';

/** Words that name no outcome: a button or a confirm that says one of these says nothing. */
const GENERIC = /^(ok|okay|yes|no|submit|click here|go|send it)$/i;
const str = (v: number | string | undefined) => String(v ?? '');
const num = (v: number | string | undefined) => Number(v ?? 0);
const q = (s: string) => `'${s}'`;

/** A rule's parameter: the app's value if it set one, else the rule's default (read here, not from config, to keep the rulebook free of cycles). */
const paramOf = <T extends number>(r: ResolvedRules | null, id: string, name: string): T =>
  (r?.rules[id]?.params[name] ?? (USAGE_RULES as Record<string, RuleMeta>)[id]?.params?.[name]?.default) as T;

const rule = (
  component: string,
  meta: Omit<RuleMeta, 'where'>,
  check: UsageRule['check'],
): UsageRule => ({ ...meta, where: ['tree'], component, check });

export const USAGE_RULES = {
  'use-button-label': rule('button', {
    category: 'copy', severity: 'warn',
    title: 'A button label that names no outcome',
    why: 'People read the label to know what will happen; "OK" or "Submit" makes them read the whole screen first.',
    fix: 'Start the label with a verb and name the outcome: "Save changes", "Delete plant".',
    source: `${HIG}/buttons`,
  }, (f) => (GENERIC.test(str(f.label).trim()) ? `A button is labelled ${q(str(f.label))}, which names no outcome` : null)),

  'use-chip-label': rule('chip', {
    category: 'copy', severity: 'warn',
    title: 'A chip label too long for one line',
    why: 'A chip is one or two words; a long label wraps or is cut, and a row of them stops scanning.',
    fix: 'Shorten the label to one or two words, under 20 characters.',
    source: 'https://carbondesignsystem.com/components/tag/usage/',
    params: { max: { default: 20, min: 12, max: 32 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-chip-label', 'max');
    return str(f.label).length > max ? `The chip ${q(str(f.label))} has ${str(f.label).length} characters; it holds ${max}` : null;
  }),

  'use-switch-label': rule('switch', {
    category: 'copy', severity: 'warn',
    title: 'A switch label worded as a negative or a question',
    why: 'On must mean the thing is on: "Disable sounds" switched on turns sounds off, and a question does not read with on and off.',
    fix: 'Name the feature that is on, keyword first: "Sounds", "Workout reminders".',
    source: `${NNG}/toggle-switch-guidelines/`,
  }, (f) => {
    const l = str(f.label).trim();
    if (/\?$/.test(l)) return `The switch ${q(l)} is a question; name the thing that is on`;
    return /^(disable|don'?t|do not|turn off|hide|stop|no)\b/i.test(l) ? `The switch ${q(l)} is worded as a negative; on must mean on` : null;
  }),

  'use-checkbox-label': rule('checkbox', {
    category: 'copy', severity: 'warn',
    title: 'A checkbox label worded as a negative',
    why: 'Checked should mean yes; "Do not email me" makes people work out a double negative.',
    fix: 'Word it so checked means yes: "Email me class changes".',
    source: `${NNG}/checkboxes-vs-radio-buttons/`,
  }, (f) => (/^(do not|don'?t|never|no)\b/i.test(str(f.label).trim()) ? `The checkbox ${q(str(f.label))} is worded as a negative` : null)),

  'use-slider-steps': rule('slider', {
    category: 'touch', severity: 'warn',
    title: 'A slider with more values than a thumb can land on',
    why: 'On a phone a thumb can pick about 20 positions on a track; more and the exact value becomes luck.',
    fix: 'Raise `step` so min to max holds about 20 values, or use NumberStepper or a TextField for an exact number.',
    source: `${NNG}/gui-slider-controls/`,
    params: { max: { default: 20, min: 10, max: 50 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-slider-steps', 'max');
    const values = Math.round((num(f.max) - num(f.min)) / (num(f.step) || 1)) + 1;
    return values > max ? `The slider ${q(str(f.label))} has ${values} values; a thumb can pick about ${max}` : null;
  }),

  'use-spinner-label': rule('spinner', {
    category: 'copy', severity: 'info',
    title: 'A spinner that does not say what is loading',
    why: '"Loading" tells nobody what they are waiting for or whether it is worth waiting.',
    fix: 'Set `label` to what is happening: "Saving workout", "Finding classes".',
    source: `${NNG}/progress-indicators/`,
  }, (f) => (/^loading[.…]*$/i.test(str(f.label).trim()) || str(f.label).trim() === '' ? 'A spinner says only "Loading"' : null)),

  'use-field-error': rule('text-field', {
    category: 'copy', severity: 'warn',
    title: 'A field error that does not say how to fix it',
    why: '"Invalid" or "Required" says something is wrong but not what to type instead.',
    fix: 'Say what went wrong and how to fix it, in the label\'s words: "Enter an email address with an @".',
    source: `${GOVUK}/error-message/`,
  }, (f) => {
    const e = str(f.error);
    return /\b(invalid|required|please|oops|error)\b/i.test(e) ? `The ${q(str(f.label))} field says ${q(e)}; say what to type instead` : null;
  }),

  'use-avatar-name': rule('avatar', {
    category: 'a11y', severity: 'error', protected: true,
    title: 'An avatar without a name',
    why: 'The name gives the initials and is what screen readers say; without it the avatar is a blank circle.',
    fix: 'Pass the person\'s full display name as `name`.',
    source: 'https://www.w3.org/WAI/tutorials/images/informative/',
  }, (f) => (str(f.name).trim() === '' ? 'An avatar has no name' : null)),

  'use-steps-count': rule('step-indicator', {
    category: 'navigation', severity: 'warn',
    title: 'A step indicator with too few or too many steps',
    why: 'Two steps need no indicator, and more than about ten marks cannot be counted at a glance.',
    fix: 'Use it for 3 to 10 steps; leave it out for two, and split a longer flow into stages.',
    source: `${HIG}/page-controls`,
    params: { min: { default: 3, min: 2, max: 3 }, max: { default: 10, min: 6, max: 15 } },
  }, (f, r) => {
    const lo = paramOf<number>(r, 'use-steps-count', 'min');
    const hi = paramOf<number>(r, 'use-steps-count', 'max');
    const n = num(f.count);
    return n < lo || n > hi ? `A step indicator has ${n} steps; it suits ${lo} to ${hi}` : null;
  }),

  'use-tab-labels': rule('tabs', {
    category: 'copy', severity: 'warn',
    title: 'Tab labels in capitals or longer than two words',
    why: 'Tabs are scanned as a row: one or two plain words each, never all capitals, which read slower.',
    fix: 'Shorten each tab to one or two words in sentence case: "All", "Mine".',
    source: `${NNG}/tabs-used-right/`,
  }, (f) => {
    const bad = str(f.labels).split('\n').filter((l) => (/[A-Z]{2}/.test(l) && l === l.toUpperCase()) || l.trim().split(/\s+/).length > 2);
    return bad.length ? `Tabs ${bad.map(q).join(', ')} are in capitals or longer than two words` : null;
  }),

  'use-banner-action': rule('banner', {
    category: 'copy', severity: 'warn',
    title: 'A banner whose action says "OK", or an action that does nothing',
    why: 'The action is the one thing the banner asks for; it must name it and do it.',
    fix: 'Name the action for what it does ("Update payment") and pass `onAction` with it.',
    source: 'https://carbondesignsystem.com/components/notification/usage/',
  }, (f) => {
    if (str(f.action) && !num(f.hasAction)) return `The banner action ${q(str(f.action))} has no onAction`;
    return GENERIC.test(str(f.action).trim()) ? `The banner action is ${q(str(f.action))}; name what it does` : null;
  }),

  'use-accordion-count': rule('accordion', {
    category: 'anatomy', severity: 'info',
    title: 'An accordion with only one or two items',
    why: 'Hiding one or two short answers behind a tap costs more than showing them.',
    fix: 'Show the text openly; keep Accordion for three or more items.',
    source: `${NNG}/accordions-on-desktop/`,
  }, (f) => (num(f.count) < 3 ? `An accordion holds ${num(f.count)} item${num(f.count) === 1 ? '' : 's'}; show them openly` : null)),

  'use-stat-tone': rule('stat-tile', {
    category: 'colour', severity: 'warn',
    title: 'A stat tile that says good or bad by colour only',
    why: 'A coloured number means nothing to people who cannot see the colour (WCAG 1.4.1).',
    fix: 'Add a `caption` that says it in words ("over budget").',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html',
  }, (f) => (str(f.tone) && !str(f.caption) ? `The tile ${q(str(f.label))} is coloured ${str(f.tone)} with no caption saying why` : null)),

  'use-meter-max': rule('meter', {
    category: 'states', severity: 'error',
    title: 'A meter without a limit',
    why: 'A meter shows an amount against a limit; with a limit of zero there is nothing to fill.',
    fix: 'Pass the real limit as `max`, or show the plain number in a StatTile.',
    source: `${HIG}/gauges`,
  }, (f) => (num(f.max) <= 0 ? `The meter ${q(str(f.label))} has a max of ${num(f.max)}` : null)),

  'use-week-days': rule('week-strip', {
    category: 'anatomy', severity: 'warn',
    title: 'A week strip without seven days',
    why: 'A week strip is read as one week; more or fewer days breaks the weekday rhythm people scan by.',
    fix: 'Pass exactly seven consecutive days.',
    source: 'https://experience.sap.com/fiori-design-web/calendar/',
  }, (f) => (num(f.count) !== 7 ? `A week strip shows ${num(f.count)} days` : null)),

  'use-empty-action': rule('empty-state', {
    category: 'states', severity: 'error',
    title: 'An empty state whose action does nothing',
    why: 'The action is the way out of an empty screen; a button that does nothing is a dead end.',
    fix: 'Pass `action` and `onAction` together.',
    source: `${NNG}/empty-state-interface-design/`,
  }, (f) => (str(f.action) && !num(f.hasAction) ? `The empty state's ${q(str(f.action))} has no onAction` : null)),

  'use-hero-cta': rule('photo-hero', {
    category: 'states', severity: 'error',
    title: 'A photo hero button that does nothing',
    why: 'A button drawn on the photo promises a tap; without onPress it does nothing.',
    fix: 'Pass `onPress` with `cta`, or leave `cta` out.',
    source: `${NNG}/text-over-images/`,
  }, (f) => (str(f.cta) && !num(f.hasPress) ? `The hero's ${q(str(f.cta))} has no onPress` : null)),

  'use-shelf-length': rule('shelf', {
    category: 'navigation', severity: 'warn',
    title: 'A shelf too long to swipe to the end',
    why: 'People rarely swipe past the first few cards; what sits further along is not seen.',
    fix: 'Keep a shelf to about 10 cards and add `action` "See all" for the rest, or show a list.',
    source: `${NNG}/mobile-carousels/`,
    params: { max: { default: 10, min: 5, max: 20 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-shelf-length', 'max');
    return num(f.count) > max ? `A shelf${str(f.title) ? ` ${q(str(f.title))}` : ''} holds ${num(f.count)} cards; about ${max} are seen` : null;
  }),

  'use-dialog-wording': rule('dialog', {
    category: 'copy', severity: 'warn',
    title: 'A confirmation that asks "Are you sure?" or answers "OK"',
    why: 'People answer dialogs on autopilot; only a title that names the action and a button that names the outcome make them read.',
    fix: 'Title it with the action ("End this workout?") and label the button with the outcome ("End workout").',
    source: `${NNG}/confirmation-dialog/`,
  }, (f) => {
    if (/are you sure/i.test(str(f.title))) return `The dialog asks ${q(str(f.title))}; name the action instead`;
    return GENERIC.test(str(f.confirm).trim()) ? `The dialog's button says ${q(str(f.confirm))}; name the outcome` : null;
  }),

  'use-stepper-limits': rule('number-stepper', {
    category: 'forms', severity: 'info',
    title: 'A number stepper without real limits',
    why: 'Plus and minus grey out at the limits; without them people tap past any sensible value.',
    fix: 'Set `min` and `max` to the real limits of the answer.',
    source: `${NNG}/input-steppers/`,
  }, (f) => (!num(f.hasMax) ? `The stepper ${q(str(f.label))} has no max` : null)),

  'use-avatars-max': rule('avatar-group', {
    category: 'anatomy', severity: 'warn',
    title: 'Too many faces in an avatar group',
    why: 'Past about five overlapping faces nobody is recognisable; the rest read better as a count.',
    fix: 'Set `max` to 5 or fewer; the rest are counted.',
    source: 'https://fluent2.microsoft.design/components/web/react/core/avatargroup/usage',
    params: { max: { default: 5, min: 3, max: 8 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-avatars-max', 'max');
    return num(f.shown) > max ? `An avatar group draws ${num(f.shown)} faces; keep it to ${max}` : null;
  }),

  'use-action-sheet': rule('action-sheet', {
    category: 'anatomy', severity: 'warn',
    title: 'An action sheet that scrolls, or hides its destructive action',
    why: 'An action sheet should fit without scrolling, and an action that deletes belongs first, where it is noticed.',
    fix: 'Keep it to about six actions (move the rest to the item\'s screen) and list a destructive one first.',
    source: `${HIG}/action-sheets`,
    params: { max: { default: 6, min: 3, max: 8 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-action-sheet', 'max');
    if (num(f.count) > max) return `The action sheet ${q(str(f.title))} has ${num(f.count)} actions; it fits ${max}`;
    return num(f.destructiveAt) > 0 ? `The action sheet ${q(str(f.title))} lists its destructive action at place ${num(f.destructiveAt) + 1}; put it first` : null;
  }),

  'use-menu-icons': rule('menu', {
    category: 'anatomy', severity: 'warn',
    title: 'A menu mixing items with and without icons',
    why: 'Labels line up only when every item has an icon or none does; a mix looks broken.',
    fix: 'Give every item an icon, or remove them all.',
    source: `${HIG}/menus`,
  }, (f) => (num(f.withIcon) > 0 && num(f.withIcon) < num(f.count) ? `The menu ${q(str(f.label))} has icons on ${num(f.withIcon)} of ${num(f.count)} items` : null)),

  'use-fab-menu-count': rule('fab-menu', {
    category: 'anatomy', severity: 'warn',
    title: 'A FAB menu with one action or too many',
    why: 'One action needs no menu, and past six the fan of buttons covers the screen.',
    fix: 'Give it two to six actions: one is a Fab, more go in a Menu.',
    source: 'https://developer.android.com/develop/ui/compose/components/fab',
  }, (f) => (num(f.count) < 2 || num(f.count) > 6 ? `A FAB menu holds ${num(f.count)} action${num(f.count) === 1 ? '' : 's'}; it suits two to six` : null)),

  'use-time-slots': rule('time-picker', {
    category: 'forms', severity: 'warn',
    title: 'Time slots out of order or too many to scan',
    why: 'Slots are read like a clock: in order, and few enough to scan.',
    fix: 'Keep `slots` in clock order and to about ten; split a longer day into morning, afternoon and evening.',
    source: `${NNG}/date-input/`,
    params: { max: { default: 10, min: 6, max: 20 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-time-slots', 'max');
    if (!num(f.sorted)) return `The ${q(str(f.label))} time slots are not in clock order`;
    return num(f.count) > max ? `The ${q(str(f.label))} picker offers ${num(f.count)} slots; about ${max} scan` : null;
  }),

  'use-carousel-count': rule('carousel', {
    category: 'navigation', severity: 'warn',
    title: 'A carousel with more than five pages',
    why: 'People rarely look past the first few pages of a carousel, and later ones are hard to find again.',
    fix: 'Keep it to five items; show a longer set as a list or a Shelf with See all.',
    source: `${NNG}/mobile-carousels/`,
    params: { max: { default: 5, min: 3, max: 8 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-carousel-count', 'max');
    return num(f.count) > max ? `The carousel ${q(str(f.label))} has ${num(f.count)} pages; keep it to ${max}` : null;
  }),

  'use-rail-count': rule('nav-rail', {
    category: 'navigation', severity: 'warn',
    title: 'A navigation rail with too few or too many destinations',
    why: 'A rail holds three to seven destinations: fewer are tabs, more need a side menu.',
    fix: 'Use 3 to 7 items; use a tab bar for fewer and a SideNav for more.',
    source: 'https://m3.material.io/components/navigation-rail/guidelines',
  }, (f) => (num(f.count) < 3 || num(f.count) > 7 ? `The rail ${q(str(f.label))} has ${num(f.count)} items; it holds 3 to 7` : null)),

  'use-tooltip-length': rule('tooltip', {
    category: 'copy', severity: 'warn',
    title: 'A tooltip with a sentence in it',
    why: 'A tooltip is a few words that vanish; anything longer is cut after a line and gone when people need it.',
    fix: 'Keep it to a few words; put instructions on the screen itself.',
    source: `${NNG}/tooltip-guidelines/`,
    params: { max: { default: 40, min: 20, max: 80 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-tooltip-length', 'max');
    return str(f.label).length > max ? `A tooltip says ${str(f.label).length} characters; keep it to ${max}` : null;
  }),

  'use-breadcrumb-trail': rule('breadcrumb', {
    category: 'navigation', severity: 'warn',
    title: 'A breadcrumb whose current page is a link, or an earlier one is not',
    why: 'The last item is where you are, so it goes nowhere; every earlier one must open its page.',
    fix: 'Give every item but the last an `onPress`, and the last none.',
    source: `${NNG}/breadcrumbs/`,
  }, (f) => {
    if (num(f.lastPress)) return `The breadcrumb's last item ${q(str(f.last))} is a link; it is the current page`;
    return num(f.missingPress) > 0 ? `${num(f.missingPress)} earlier breadcrumb item${num(f.missingPress) === 1 ? '' : 's'} open nothing` : null;
  }),

  'use-pagination': rule('pagination', {
    category: 'navigation', severity: 'warn',
    title: 'Pagination with one page, or on a page that does not exist',
    why: 'With one page there is nothing to page through, and a page past the end shows nothing.',
    fix: 'Leave Pagination out when `count` is 1, and send people to page 1 when the list shrinks.',
    source: `${GOVUK}/pagination/`,
  }, (f) => {
    if (num(f.count) <= 1) return `Pagination ${q(str(f.label))} has ${num(f.count)} page`;
    return num(f.page) > num(f.count) || num(f.page) < 1 ? `Pagination ${q(str(f.label))} is on page ${num(f.page)} of ${num(f.count)}` : null;
  }),

  'use-button-group': rule('button-group', {
    category: 'anatomy', severity: 'warn',
    title: 'A button group with too many buttons, or two the same',
    why: 'Two or three related actions fit a group; more is a menu, and two equal labels are a mistake.',
    fix: 'Keep it to two or three buttons with different labels; move the rest into a Menu.',
    source: 'https://carbondesignsystem.com/components/button/usage/',
  }, (f) => {
    if (num(f.duplicates)) return `The button group ${q(str(f.label))} has two buttons with the same label`;
    return num(f.count) > 3 ? `The button group ${q(str(f.label))} has ${num(f.count)} buttons; keep it to three` : null;
  }),

  'use-combobox-few': rule('combobox', {
    category: 'forms', severity: 'info',
    title: 'A combobox with only a few options',
    why: 'Typing to find pays off in a long list; a short one is faster to pick from directly.',
    fix: 'For about 15 options or fewer use a Select, or radio buttons for five or fewer.',
    source: `${NNG}/listbox-dropdown/`,
    params: { min: { default: 15, min: 6, max: 30 } },
  }, (f, r) => {
    const min = paramOf<number>(r, 'use-combobox-few', 'min');
    return num(f.count) <= min ? `The ${q(str(f.label))} combobox has ${num(f.count)} options; a Select is quicker` : null;
  }),

  'use-top-title': rule('top-bar', {
    category: 'copy', severity: 'warn',
    title: 'A top bar title longer than it can show',
    why: 'Between the bar\'s buttons there is room for about 15 characters before the title is cut.',
    fix: 'Name the screen in a word or a short phrase under 15 characters.',
    source: `${HIG}/navigation-bars`,
    params: { max: { default: 15, min: 10, max: 30 } },
  }, (f, r) => {
    const max = paramOf<number>(r, 'use-top-title', 'max');
    return str(f.title).length > max ? `The top bar title ${q(str(f.title))} has ${str(f.title).length} characters; about ${max} fit` : null;
  }),

  'use-command-emoji': rule('command', {
    category: 'copy', severity: 'warn',
    title: 'Emoji in a command label',
    why: 'Commands are found by typing their name; emoji are not typed and read out oddly.',
    fix: 'Remove the emoji from `label`; use the command\'s `icon` for a visual cue.',
    source: 'https://code.visualstudio.com/api/ux-guidelines/command-palette',
  }, (f) => (num(f.emoji) > 0 ? `${num(f.emoji)} command label${num(f.emoji) === 1 ? '' : 's'} contain emoji` : null)),

  'use-section-title': rule('section-header', {
    category: 'copy', severity: 'info',
    title: 'A section title written as a sentence',
    why: 'A section title is a short noun phrase people scan, not a sentence.',
    fix: 'Write one to three words with no full stop: "Upcoming classes".',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html',
  }, (f) => (/\.$/.test(str(f.title).trim()) ? `The section title ${q(str(f.title))} ends with a full stop` : null)),

  'use-snackbar-message': rule('snackbar', {
    category: 'copy', severity: 'warn',
    title: 'A snackbar that says only "Success" or "Error"',
    why: 'A snackbar leaves on its own; in that time it has to say what happened.',
    fix: 'Say what happened: "Booked Vinyasa 60, 18:30", "Couldn\'t save; check your connection".',
    source: 'https://carbondesignsystem.com/components/notification/usage/',
  }, (f) => (/^(success|done|saved|error|failed|oops)[.!]*$/i.test(str(f.message).trim()) ? `A snackbar says only ${q(str(f.message))}` : null)),

  'use-ring-label': rule('chart', {
    category: 'a11y', severity: 'warn',
    title: 'A ring with no text for what it shows',
    why: 'Without a label the ring is a coloured arc with nothing to read, on screen or aloud.',
    fix: 'Pass `label` with the value ("70%"), and `sub` with what it is.',
    source: `${HIG}/charting-data`,
  }, (f) => (!str(f.label) ? 'A ring has no label' : null)),
} as const satisfies Record<string, UsageRule>;

export type UsageRuleId = keyof typeof USAGE_RULES;

/** The rules each component's facts are checked against. */
export const USAGE_RULES_OF: Readonly<Record<string, readonly UsageRuleId[]>> = (() => {
  const out: Record<string, UsageRuleId[]> = {};
  for (const [id, r] of Object.entries(USAGE_RULES) as [UsageRuleId, UsageRule][]) (out[r.component] ??= []).push(id);
  return out;
})();

/** The rules as rulebook entries (no check functions): merged into RUNTIME_RULES. */
export const USAGE_META: Readonly<Record<UsageRuleId, RuleMeta>> = Object.fromEntries(
  Object.entries(USAGE_RULES).map(([id, r]) => {
    const { component: _component, check: _check, ...meta } = r as UsageRule;
    return [id, meta];
  }),
) as Record<UsageRuleId, RuleMeta>;
