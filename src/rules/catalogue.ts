import type { RuleMeta } from './types';

/**
 * The rules checked on the rendered screen (dom), in the React tree (tree) and
 * in the source (static). The generation-time rules (tokens, genes, motion,
 * proportions) keep living next to the code that checks them and are added to
 * the rulebook in registry.ts.
 *
 * Severity: an error is mechanically reliable and always worth fixing; a
 * warning is a strong default a team may knowingly break; info is advice.
 */

const WCAG = 'https://www.w3.org/WAI/WCAG22/Understanding';
const HIG = 'https://developer.apple.com/design/human-interface-guidelines';

export const RUNTIME_RULES = {
  /* ------------------------------ layout ------------------------------ */
  offscreen: {
    category: 'layout',
    title: 'Content wider than the screen',
    why: 'Anything past the edge is cut off or makes the page scroll sideways.',
    fix: 'Let the row wrap or shrink (flexShrink / minWidth: 0) so it stays inside the screen.',
    severity: 'error',
    where: ['dom'],
  },
  'overflows-container': {
    category: 'layout',
    title: 'Content wider than the card it sits in',
    why: 'A control or label that runs past its card is cut off or pokes out of it; offscreen only sees the screen edges.',
    fix: 'Let the row wrap (flexWrap) or stack it, or let the part shrink (flexShrink / minWidth: 0), so everything stays inside its container.',
    severity: 'error',
    where: ['dom'],
    params: { tolerance: { default: 1, min: 0, max: 8 } },
    related: ['offscreen'],
  },
  'connector-hidden': {
    category: 'layout',
    title: 'A connecting line runs under a block',
    why: 'A line drawn beneath blocks shows only in the gaps between them: it reads as cut, and the link it stands for is lost.',
    fix: 'Route the line around the blocks (through the gaps between them, or around the column), or draw it above them.',
    severity: 'error',
    where: ['dom'],
    params: { minLength: { default: 48, min: 16, max: 400 }, maxHidden: { default: 8, min: 0, max: 64 } },
    related: ['text-overlap'],
  },
  'text-overlap': {
    category: 'layout',
    title: 'Text drawn over text',
    why: 'Two labels on top of each other are unreadable.',
    fix: 'Give the two pieces their own space (a row with gap, or stack them); nothing should sit on top of text.',
    severity: 'error',
    where: ['dom'],
    params: { minOverlap: { default: 4, min: 1, max: 24 } },
  },
  'edge-hug': {
    category: 'layout',
    title: 'Text touching the screen edge',
    why: 'Text needs a gutter; glyphs against the bezel look broken and are hard to read.',
    fix: 'Put the text inside a Page or give its container the gutter (theme.ui.space.gutter) as horizontal padding.',
    severity: 'error',
    where: ['dom'],
    params: { min: { default: 2, min: 1, max: 24 } },
  },
  'nested-scroll': {
    category: 'layout',
    title: 'A scrolling area inside another that scrolls the same way',
    why: 'Two vertical scrollers fight for the same swipe; the inner one traps the finger.',
    fix: 'Let the inner list grow with its content (no ScrollView), or make it scroll the other way (a shelf).',
    severity: 'warn',
    where: ['dom'],
  },
  'line-length': {
    category: 'layout',
    title: 'Lines of text too long to read',
    why: 'Past about 75 characters a line, the eye loses its place going back to the start of the next one.',
    fix: 'Cap the paragraph width (maxWidth in ems or a column) so lines stay around 45 to 75 characters.',
    source: 'https://www.w3.org/TR/WCAG22/#visual-presentation',
    severity: 'warn',
    where: ['dom'],
    params: { maxChars: { default: 75, min: 45, max: 120 } },
  },

  /* ------------------------------- type ------------------------------- */
  truncated: {
    category: 'type',
    title: 'Text cut off',
    why: 'A label that ends in an ellipsis hides what the control does.',
    fix: 'Shorten the text or let it wrap; a box fits its text, not the other way round.',
    severity: 'error',
    where: ['dom'],
  },
  'tiny-text': {
    category: 'type',
    title: 'Text under the smallest type role',
    why: 'Text under 12 px is too small to read for many people, and it ignores the type scale.',
    fix: 'Use a Txt variant (label, caption or micro is the smallest) instead of a custom font size.',
    severity: 'error',
    protected: true,
    where: ['dom'],
    params: { min: { default: 12, min: 11, max: 16 } },
    related: ['min-text'],
  },
  'split-figure': {
    category: 'type',
    title: 'Number split over two lines',
    why: 'A figure and its unit read as one value; broken over two lines they read as two.',
    fix: 'Keep a short figure on one line: give it room, or move the unit under it.',
    severity: 'warn',
    where: ['dom'],
    params: { maxLen: { default: 16, min: 4, max: 32 } },
  },
  'font-sizes': {
    category: 'type',
    title: 'Too many text sizes on one screen',
    why: 'Every extra size is another level of hierarchy to decode; six is plenty.',
    fix: 'Use the type roles (Txt variants) instead of custom sizes; one screen needs no more than six.',
    source: 'https://www.refactoringui.com/',
    severity: 'warn',
    where: ['dom'],
    params: { max: { default: 6, min: 3, max: 10 } },
  },
  'font-weights': {
    category: 'type',
    title: 'Too many font weights on one screen',
    why: 'Regular, a middle weight and bold carry all the emphasis a screen needs; more is noise.',
    fix: 'Use the theme weights (theme.ui.weight) and the Txt variants; drop the in-between weights.',
    severity: 'warn',
    where: ['dom'],
    params: { max: { default: 4, min: 2, max: 6 } },
  },
  'font-families': {
    category: 'type',
    title: 'Too many typefaces on one screen',
    why: 'A brand speaks in one or two faces; a third looks like a mistake.',
    fix: 'Use the theme fonts (display and body, plus mono for code) through Txt.',
    severity: 'warn',
    where: ['dom'],
    params: { max: { default: 2, min: 1, max: 4 } },
  },
  'caps-length': {
    category: 'type',
    title: 'Long text in capitals',
    why: 'All caps loses word shapes; past a few words it is slow to read.',
    fix: 'Keep capitals for short labels (an overline, a tag); write longer text in sentence case.',
    severity: 'warn',
    where: ['dom'],
    params: { maxChars: { default: 24, min: 8, max: 60 } },
  },
  'max-text-size': {
    category: 'type',
    title: 'Text larger than the display size',
    why: 'Past the display role, a phone shows a few words per line and the layout breaks.',
    fix: 'Use the display or number Txt variant; for a marketing page raise max in the app rules.',
    severity: 'warn',
    where: ['dom'],
    params: { max: { default: 48, min: 28, max: 120 } },
    related: ['display-fit'],
  },
  'no-font-scale-lock': {
    category: 'type',
    title: 'Text that ignores the reader’s text size',
    why: 'allowFontScaling={false} locks out people who need larger text.',
    fix: 'Remove allowFontScaling={false}; give the box room (or maxFontSizeMultiplier) instead.',
    source: `${WCAG}/resize-text.html`,
    severity: 'error',
    protected: true,
    where: ['static'],
  },

  /* ------------------------------ colour ------------------------------ */
  contrast: {
    category: 'colour',
    title: 'Text below WCAG AA contrast',
    why: 'Low-contrast text is hard to read in sunlight and for people with low vision.',
    fix: 'Use a theme text colour on its own surface (text / textMuted on bg or surface, onAccent on accent).',
    source: `${WCAG}/contrast-minimum.html`,
    severity: 'error',
    protected: true,
    where: ['dom'],
    params: { normal: { default: 4.5, min: 3, max: 7 }, large: { default: 3, min: 3, max: 4.5 } },
  },

  /* ----------------------------- hierarchy ---------------------------- */
  'crowded-bar': {
    category: 'hierarchy',
    title: 'Too many controls in one bar',
    why: 'A header or toolbar is read in one glance; past a handful of things to press, nothing in it stands out and people stop reading it.',
    fix: 'Keep the bar to the brand, the main links and at most one control; move the rest next to what they change.',
    source: `${HIG}/toolbars`,
    severity: 'warn',
    where: ['dom'],
    params: { max: { default: 7, min: 3, max: 12 } },
  },
  'bar-filled-action': {
    category: 'navigation',
    title: 'A filled button in the top bar',
    why: 'A top bar holds plain glyphs and text: iOS bar buttons and Material 3 app-bar icon buttons have no container. A filled accent circle there is a second main button on top of the screen, too big for the bar and foreign to the platform.',
    fix: 'Draw it as a plain glyph in the accent (IconButton tone="tint"; inside TopBar IconButton does it for you). On Android put the main action in a FAB; on the web give it a word.',
    source: `${HIG}/toolbars; https://m3.material.io/components/app-bars/guidelines`,
    severity: 'error',
    where: ['dom'],
    params: { webContrast: { default: 3, min: 1.5, max: 7 } },
    related: ['one-primary', 'crowded-bar'],
  },
  'phone-scrollbar': {
    category: 'layout',
    title: 'A scrollbar on a phone screen',
    why: 'iOS and Android never draw a scrollbar: the system flashes a thin indicator over the content while it scrolls. A permanent bar with a track (and its gutter) makes a phone screen look like a web page.',
    fix: 'Hide it on screens drawn for iOS or Android (scrollbar-width: none; AppgenomeProvider does it from the platform). Only a web design wears a scrollbar.',
    source: `${HIG}/scroll-views; https://developer.android.com/reference/android/view/View#attr_android:fadeScrollbars`,
    severity: 'error',
    where: ['dom'],
  },
  'one-primary': {
    category: 'hierarchy',
    title: 'More than one main button',
    why: 'One main action per screen tells people what to do next; two make them stop and choose.',
    fix: 'Keep one main action; make the others secondary or ghost.',
    severity: 'error',
    where: ['dom', 'tree'],
    params: { max: { default: 1, min: 1, max: 3 } },
  },

  /* ------------------------------- touch ------------------------------ */
  'tap-target': {
    category: 'touch',
    title: 'Tap target too small',
    why: 'Small targets are missed, especially one-handed and on the move.',
    fix: 'Wrap the control in Tap (or give it minWidth / minHeight ui.hit) so the touch area is at least 44 x 44.',
    source: `${HIG}/accessibility#Buttons-and-controls`,
    severity: 'error',
    protected: true,
    where: ['dom'],
    params: { min: { default: 44, token: 'ui.hit', min: 24, max: 64 } },
    related: ['touch-target', 'hit-area'],
  },
  'nested-pressable': {
    category: 'touch',
    title: 'A button inside a button',
    why: 'A tap lands on two controls at once, and screen readers announce only the outer one.',
    fix: 'Put the inner action next to the outer one (a row with a trailing IconButton), not inside it.',
    severity: 'error',
    where: ['dom'],
  },

  /* ------------------------------- copy ------------------------------- */
  'raw-value': {
    category: 'copy',
    title: 'A programming value shown to people',
    why: '"undefined", "NaN" or "[object Object]" on screen means data was missing and nothing caught it.',
    fix: 'Format the value before showing it, and show a dash or an empty state when there is none.',
    severity: 'error',
    where: ['dom'],
    params: { words: { default: ['undefined', 'NaN', 'null', '[object Object]', 'Invalid Date'] } },
  },
  'placeholder-copy': {
    category: 'copy',
    title: 'Placeholder text left in',
    why: 'Lorem ipsum and TODO tell people the app is unfinished.',
    fix: 'Write the real words, or hide the part until it has content.',
    severity: 'warn',
    where: ['dom', 'static'],
    params: { words: { default: ['lorem ipsum', 'TODO', 'FIXME', 'asdf', 'placeholder text'] } },
  },

  /* ----------------------------- anatomy ------------------------------ */
  anatomy: {
    category: 'anatomy',
    title: 'Control with the wrong parts',
    why: 'A compact control is one label and one icon; more and it stops reading as a control.',
    fix: 'A button, chip or tab has one label line and at most one icon (two with a trailing chevron); shorten the label or drop an icon.',
    severity: 'error',
    where: ['dom'],
    params: { maxIcons: { default: 2, min: 1, max: 3 } },
  },
  'badge-count': {
    category: 'anatomy',
    title: 'Badge with text too long for it',
    why: 'A badge is a dot-sized count; a long word or a four-digit figure breaks its shape.',
    fix: 'Pass a number (Badge shows "99+" past its max on its own) or a short tag; keep the full figure in the label.',
    severity: 'warn',
    where: ['tree'],
    params: { max: { default: 99, min: 9, max: 999 }, maxChars: { default: 4, min: 2, max: 8 } },
  },

  /* ------------------------------- forms ------------------------------ */
  'field-label': {
    category: 'forms',
    title: 'Input without a label',
    why: 'Without a label people forget what the field is for once they type, and screen readers say "edit text".',
    fix: 'Use TextField with label (a visible one), or give the input an accessibilityLabel.',
    source: `${WCAG}/labels-or-instructions.html`,
    severity: 'error',
    protected: true,
    where: ['dom'],
  },
  'input-font-16': {
    category: 'forms',
    title: 'Input text under 16 px',
    why: 'iOS Safari zooms the page into any input under 16 px, and the layout jumps.',
    fix: 'Give inputs the body type role (16 px or more).',
    severity: 'warn',
    where: ['dom'],
    params: { min: { default: 16, min: 12, max: 20 } },
  },

  /* ---------------------------- navigation ---------------------------- */
  'tab-count': {
    category: 'navigation',
    title: 'Tab bar with too few or too many tabs',
    why: 'Two tabs are a toggle, six are a menu; a tab bar holds three to five destinations.',
    fix: 'Put the extra destinations behind a More tab, or use a segmented control for two.',
    source: `${HIG}/tab-bars`,
    severity: 'error',
    where: ['dom', 'tree'],
    params: { min: { default: 3, min: 2, max: 3 }, max: { default: 5, min: 4, max: 6 } },
  },

  /* ------------------------------- a11y ------------------------------- */
  'a11y-name': {
    category: 'a11y',
    title: 'Control without a name',
    why: 'A screen reader announces it as "button" and nobody knows what it does.',
    fix: 'Give it visible text, or an accessibilityLabel that says what it does.',
    source: `${WCAG}/name-role-value.html`,
    severity: 'error',
    protected: true,
    where: ['dom'],
  },
  'image-alt': {
    category: 'a11y',
    title: 'Image neither described nor marked decorative',
    why: 'A screen reader reads the file name, or nothing, where the picture carries meaning.',
    fix: 'Give the image an accessibilityLabel, or hide it from screen readers when it is decoration.',
    source: `${WCAG}/non-text-content.html`,
    severity: 'error',
    protected: true,
    where: ['dom'],
  },
  'hidden-focusable': {
    category: 'a11y',
    title: 'Focusable control hidden from screen readers',
    why: 'Keyboard focus lands on something the screen reader says is not there.',
    fix: 'Do not hide interactive parts with aria-hidden; hide only decoration.',
    severity: 'error',
    protected: true,
    where: ['dom'],
  },
  'tabindex-positive': {
    category: 'a11y',
    title: 'Positive tab order',
    why: 'tabIndex above 0 pulls an element ahead of the reading order and the keyboard jumps around.',
    fix: 'Use tabIndex 0 (or none) and order the elements in the source the way they are read.',
    severity: 'error',
    protected: true,
    where: ['dom'],
  },
  'focus-visible': {
    category: 'a11y',
    title: 'Keyboard focus not shown',
    why: 'Without a focus ring, keyboard users cannot see where they are.',
    fix: 'Keep the browser focus outline, or draw one with the accent colour when the control is focused.',
    source: `${WCAG}/focus-visible.html`,
    severity: 'error',
    protected: true,
    deep: true,
    where: ['dom'],
    params: { sample: { default: 12, min: 1, max: 60 } },
  },

  /* ------------------------------ imagery ----------------------------- */
  'image-broken': {
    category: 'imagery',
    title: 'Image that did not load',
    why: 'An empty box where a picture should be looks broken.',
    fix: 'Check the source, and show the surface colour or an icon when the image fails.',
    severity: 'error',
    where: ['dom'],
  },
  'image-stretch': {
    category: 'imagery',
    title: 'Image stretched out of shape',
    why: 'A squashed photo is the fastest way to look amateur.',
    fix: 'Use resizeMode="cover" (crop) or "contain" (fit), never "stretch", or give the box the image’s aspect ratio.',
    severity: 'error',
    where: ['dom'],
    params: { tolerance: { default: 0.02, min: 0.005, max: 0.2 } },
  },

  /* ---------------------------- system code --------------------------- */
  'no-literals': {
    category: 'system',
    title: 'Hard-coded design value in a component',
    why: 'A literal size or colour ignores the brand; the theme derives every value and checks it against the rules.',
    fix: 'Read the value from the theme (theme.ui.space, theme.colors, theme.ui.radius…).',
    severity: 'error',
    where: ['static'],
    params: { allowed: { default: ['0', '1', '-1'] } },
  },
  'unknown-rule': {
    category: 'system',
    title: 'Rule id that does not exist',
    why: 'A typo in a rule id silently configures nothing.',
    fix: 'Use an id from the rulebook (RULEBOOK); the design check panel shows each rule’s id.',
    severity: 'error',
    where: ['static'],
  },
  'missing-reason': {
    category: 'system',
    title: 'Accessibility rule loosened without a reason',
    why: 'Accessibility floors protect real people; switching one off should be a decision someone can read later.',
    fix: 'Add reason: "…" next to the setting (the panel and the CI report print it).',
    severity: 'error',
    where: ['static'],
  },
  'refused-override': {
    category: 'system',
    title: 'Override refused',
    why: 'A brand may only tighten rules, a scope may not loosen a locked rule, and bounds hold even at the app root.',
    fix: 'Change the rule in the app root (appgenome.rules.ts), within its bounds, or unlock it there.',
    severity: 'warn',
    where: ['static'],
  },
} as const satisfies Record<string, RuleMeta>;

export type RuntimeRuleId = keyof typeof RUNTIME_RULES;

type ProtectedOf<T> = { [K in keyof T]: T[K] extends { protected: true } ? K : never }[keyof T];
/** The accessibility floors: loosening one needs a written reason. */
export type ProtectedRuleId = ProtectedOf<typeof RUNTIME_RULES>;

type ParamsOfMeta<M> = M extends { params: infer P } ? { [K in keyof P]: P[K] extends { default: infer D } ? (D extends readonly string[] ? readonly string[] : D extends number ? number : string) : never } : Record<string, never>;
/** The params a rule takes, by name, with their value types. */
export type RuntimeParams<K extends RuntimeRuleId> = ParamsOfMeta<(typeof RUNTIME_RULES)[K]>;
