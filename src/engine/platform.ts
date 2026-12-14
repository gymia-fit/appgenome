import type { DesignIntent } from './design-rules';
import type { Genome, GenomeRule } from './components';

/**
 * Platforms.
 *
 * One brand, three native looks. The brand decides colour, type, shape and
 * mood; the platform decides the conventions people already know there: iOS
 * people expect a tab bar with labels and filled icons, a back chevron with
 * the previous screen's name and a grabber on every sheet; Android people a
 * Material navigation bar with a pill, a floating action button and a ripple
 * under the finger; web visitors underlined links, labels above fields and a
 * side menu on a wide window.
 *
 * Each rule names one part of one component and, per platform, the options
 * that are native there (the first is the platform's own). Where the rule is
 * `only` on a platform, nothing else is allowed there: it is stronger than
 * brand fit and every genome for that platform keeps it (its title says so).
 * Elsewhere the native options are tried first and the brand's design rules
 * still decide.
 */

export const PLATFORMS = ['ios', 'android', 'web'] as const;
export type DesignPlatform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Readonly<Record<DesignPlatform, string>> = { ios: 'iOS', android: 'Android', web: 'Web' };

/** A platform from anything `Platform.OS` can be: macOS and Windows builds follow the web's desktop conventions. */
export const platformOf = (os: string | undefined): DesignPlatform => (os === 'ios' || os === 'android' ? os : 'web');

export type PlatformRule = {
  id: string;
  title: string;
  source: string;
  component: string;
  gene: string;
  /** Per platform: its native options, the first one being the platform's own. Absent: the platform has no say. */
  native: Partial<Record<DesignPlatform, readonly string[]>>;
  /** Platforms where only the native options are allowed (stronger than brand fit). */
  only?: readonly DesignPlatform[];
};

const HIG = 'https://developer.apple.com/design/human-interface-guidelines/';
const M3 = 'https://m3.material.io/components/';

/** Said in the title of every rule that forbids options somewhere. */
const STRONG = ' (stronger than brand fit)';

const rule = (r: PlatformRule): PlatformRule => ({ ...r, title: r.only?.length ? `${r.title}${STRONG}` : r.title });

export const PLATFORM_RULES: readonly PlatformRule[] = [
  /* ------------------------------- Atoms ------------------------------- */
  rule({
    id: 'platform-surface-fill',
    title: 'Cards sit like the platform’s own: grouped tone on iOS, M3 filled or elevated cards on Android, outlined panels on the web',
    source: `${HIG}layout; ${M3}cards/guidelines`,
    component: 'surface',
    gene: 'fill',
    native: { ios: ['tonal', 'flat'], android: ['tonal', 'raised', 'outlined'], web: ['outlined', 'raised'] },
  }),
  rule({
    id: 'platform-surface-corner',
    title: 'Corners: large on iOS, M3 medium (12 dp) on Android, small to medium on the web',
    source: `${HIG}layout; https://m3.material.io/styles/shape/corner-radius-scale`,
    component: 'surface',
    gene: 'corner',
    native: { ios: ['lg', 'xl'], android: ['md', 'lg'], web: ['md', 'sm'] },
  }),
  rule({
    id: 'platform-button-shape',
    title: 'Buttons: rounded rectangles or capsules on iOS, full pills on Android (M3, unless the brand is sharp); the web has no one shape, so the brand decides',
    source: `${HIG}buttons; ${M3}buttons/specs`,
    component: 'button',
    gene: 'shape',
    native: { ios: ['rounded', 'pill'], android: ['pill'] },
  }),
  rule({
    id: 'platform-icon-tile',
    title: 'Icon tiles: rounded squares on iOS (Settings), circles on Android (M3 list leading icons); the web leaves it to the brand',
    source: `${HIG}app-icons; ${M3}lists/specs`,
    component: 'icon-tile',
    gene: 'shape',
    native: { ios: ['squircle'], android: ['circle'] },
  }),
  rule({
    id: 'platform-chip-shape',
    title: 'Chips: capsules or rounded on iOS; on Android the M3 chip keeps its small rounded corners, even beside pill buttons; the web leaves it to the brand',
    source: `${M3}chips/specs; ${HIG}token-fields`,
    component: 'chip',
    gene: 'shape',
    native: { ios: ['pill', 'rounded'], android: ['rounded'] },
  }),
  rule({
    id: 'platform-chip-fill',
    title: 'Chips: tinted on iOS, outlined at rest on Android (M3 filter chips) and on the web',
    source: `${HIG}buttons; ${M3}chips/specs`,
    component: 'chip',
    gene: 'fill',
    native: { ios: ['tonal'], android: ['outline'], web: ['outline'] },
  }),
  rule({
    id: 'platform-section-label',
    title: 'Section labels: small capitals over iOS grouped lists, sentence-case titles on Android and the web',
    source: `${HIG}lists-and-tables; ${M3}lists/guidelines`,
    component: 'text',
    gene: 'label',
    native: { ios: ['caps'], android: ['title'], web: ['title'] },
  }),
  rule({
    id: 'platform-switch-track',
    title: 'Switches are capsules on iOS and Android; only the web may square them off',
    source: `${HIG}toggles; ${M3}switch/specs`,
    component: 'switch',
    gene: 'track',
    native: { ios: ['pill'], android: ['pill'], web: ['pill', 'rounded'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-switch-thumb',
    title: 'iOS switches have a plain thumb; Android’s M3 switch may show a check in it',
    source: `${HIG}toggles; ${M3}switch/specs`,
    component: 'switch',
    gene: 'thumb',
    native: { ios: ['plain'], android: ['icon', 'plain'], web: ['plain'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-checkbox',
    title: 'Checks: round on iOS (Reminders, Mail); a box on Android (M3) and the web, where a round one reads as a radio button',
    source: `${HIG}toggles; ${M3}checkbox/specs; https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/`,
    component: 'checkbox',
    gene: 'shape',
    native: { ios: ['circle'], android: ['rounded', 'square'], web: ['square', 'rounded'] },
    only: ['android', 'web'],
  }),
  rule({
    id: 'platform-radio',
    title: 'Radios: a ring with a dot on Android (M3) and the web; iOS has none, so a quiet ring stands in',
    source: `${M3}radio-button/specs; https://html.spec.whatwg.org/multipage/input.html#radio-button-state-(type=radio)`,
    component: 'radio',
    gene: 'style',
    native: { ios: ['ring'], android: ['dot'], web: ['dot'] },
    only: ['android', 'web'],
  }),
  rule({
    id: 'platform-slider-track',
    title: 'iOS sliders run on a thin track (the system slider); Android and the web leave the weight to the brand',
    source: `${HIG}sliders`,
    component: 'slider',
    gene: 'track',
    native: { ios: ['thin'] },
  }),
  rule({
    id: 'platform-slider-thumb',
    title: 'Slider thumbs are round on iOS; Android’s M3 slider uses a bar handle',
    source: `${HIG}sliders; ${M3}sliders/specs`,
    component: 'slider',
    gene: 'thumb',
    native: { ios: ['round'], android: ['bar', 'round'], web: ['round'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-progress-track',
    title: 'iOS progress bars are thin (the system progress view); Android and the web leave the weight to the brand',
    source: `${HIG}progress-indicators`,
    component: 'progress',
    gene: 'track',
    native: { ios: ['thin'] },
  }),
  rule({
    id: 'platform-progress-ends',
    title: 'Progress bars have round ends on iOS and Android',
    source: `${HIG}progress-indicators; ${M3}progress-indicators/specs`,
    component: 'progress',
    gene: 'ends',
    native: { ios: ['round'], android: ['round'], web: ['round', 'square'] },
  }),
  rule({
    id: 'platform-spinner',
    title: 'Loading is a spinning ring on iOS and Android (activity indicator, M3 circular indicator)',
    source: `${HIG}progress-indicators; ${M3}progress-indicators/guidelines`,
    component: 'spinner',
    gene: 'style',
    native: { ios: ['ring'], android: ['ring'], web: ['ring', 'dots'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-text-field-style',
    title: 'Android fields are M3 filled or outlined, never the old underline',
    source: `${M3}text-fields/guidelines`,
    component: 'text-field',
    gene: 'style',
    native: { ios: ['filled', 'outlined'], android: ['filled', 'outlined'], web: ['outlined'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-text-field-label',
    title: 'On the web, labels sit above fields, never inside them',
    source: 'https://www.nngroup.com/articles/form-design-placeholders/',
    component: 'text-field',
    gene: 'label',
    native: { ios: ['inside', 'above'], android: ['inside'], web: ['above'] },
    only: ['web'],
  }),
  rule({
    id: 'platform-badge',
    title: 'Badges are capsules on iOS and Android (the app icon badge, the M3 badge)',
    source: `${HIG}notifications; ${M3}badges/specs`,
    component: 'badge',
    gene: 'shape',
    native: { ios: ['pill'], android: ['pill'], web: ['pill', 'rounded'] },
  }),
  rule({
    id: 'platform-avatar',
    title: 'People are round on iOS and Android (Contacts, M3 avatars); the web leaves it to the brand',
    source: `${HIG}images; ${M3}lists/specs`,
    component: 'avatar',
    gene: 'shape',
    native: { ios: ['circle'], android: ['circle'] },
  }),
  rule({
    id: 'platform-divider',
    title: 'Lists: inset separators on iOS, full-width lines or space on Android and the web',
    source: `${HIG}lists-and-tables; ${M3}divider/guidelines`,
    component: 'divider',
    gene: 'style',
    native: { ios: ['inset'], android: ['hairline', 'space'], web: ['hairline'] },
  }),
  rule({
    id: 'platform-pager',
    title: 'Pagers: dots on iOS (page control) and Android, words ("Step 2 of 4") on the web',
    source: `${HIG}page-controls; https://www.nngroup.com/articles/progress-indicators/`,
    component: 'step-indicator',
    gene: 'style',
    native: { ios: ['dots'], android: ['dots', 'dashes', 'bar'], web: ['numbers', 'bar'] },
  }),
  rule({
    id: 'platform-fab-place',
    title: 'iOS has no floating button: the main action is a plain glyph in the top bar or a button on the screen. Android always floats it (M3 FAB), never in the top app bar',
    source: `${HIG}toolbars; ${M3}floating-action-button/guidelines; ${M3}app-bars/guidelines`,
    component: 'fab',
    gene: 'place',
    native: { ios: ['inline'], android: ['float'], web: ['inline', 'float'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-fab-shape',
    title: 'The M3 FAB is a rounded square',
    source: `${M3}floating-action-button/specs`,
    component: 'fab',
    gene: 'shape',
    native: { android: ['squircle', 'square'] },
  }),
  rule({
    id: 'platform-link',
    title: 'Web links are underlined, so colour is never the only sign; apps tint them',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html',
    component: 'link',
    gene: 'underline',
    native: { ios: ['pressed'], android: ['pressed'], web: ['always'] },
    only: ['web'],
  }),
  rule({
    id: 'platform-rating',
    title: 'Empty stars: grey on iOS (App Store), outlined on Android (Material icons) and the web',
    source: `${HIG}ratings-and-reviews; https://m3.material.io/styles/icons/overview`,
    component: 'rating',
    gene: 'empty',
    native: { ios: ['muted'], android: ['outline'], web: ['outline'] },
  }),
  rule({
    id: 'platform-number-ticker',
    title: 'Numbers roll on iOS (numeric text transition); Android and the web leave it to the brand',
    source: `${HIG}motion`,
    component: 'number-ticker',
    gene: 'change',
    native: { ios: ['count'] },
  }),

  /* ----------------------------- Molecules ----------------------------- */
  rule({
    id: 'platform-row-chevron',
    title: 'iOS rows that open a screen show a chevron; Android rows go without (M3 lists)',
    source: `${HIG}lists-and-tables; ${M3}lists/guidelines`,
    component: 'list-row',
    gene: 'trailing',
    native: { ios: ['chevron'], android: ['none'], web: ['chevron', 'none'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-row-divider',
    title: 'iOS row separators start after the icon',
    source: `${HIG}lists-and-tables`,
    component: 'list-row',
    gene: 'divider',
    native: { ios: ['inset', 'none'], android: ['full', 'none'], web: ['full', 'inset'] },
  }),
  rule({
    id: 'platform-section-action',
    title: 'Section actions: "See all" in words on iOS and the web, an arrow on Android',
    source: `${HIG}buttons; ${M3}lists/guidelines`,
    component: 'section-header',
    gene: 'action',
    native: { ios: ['link'], android: ['chevron'], web: ['link'] },
  }),
  rule({
    id: 'platform-segmented-style',
    title: 'Segmented controls slide on iOS; on Android they are M3 outlined segmented buttons',
    source: `${HIG}segmented-controls; ${M3}segmented-buttons/specs`,
    component: 'segmented',
    gene: 'style',
    native: { ios: ['sliding'], android: ['outlined'], web: ['outlined', 'sliding', 'underline'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-segmented-mark',
    title: 'M3 segmented buttons mark the chosen one with a check',
    source: `${M3}segmented-buttons/guidelines`,
    component: 'segmented',
    gene: 'mark',
    native: { ios: ['none'], android: ['check'], web: ['none', 'check'] },
  }),
  rule({
    id: 'platform-search-shape',
    title: 'The M3 search bar is a full pill; iOS and the web leave the search field’s shape to the brand',
    source: `${M3}search/specs`,
    component: 'search',
    gene: 'shape',
    native: { android: ['pill'] },
  }),
  rule({
    id: 'platform-search',
    title: 'Search: "Cancel" in words on iOS, a clear icon on Android and the web',
    source: `${HIG}search-fields; ${M3}search/guidelines`,
    component: 'search',
    gene: 'clear',
    native: { ios: ['text'], android: ['icon'], web: ['icon'] },
  }),
  rule({
    id: 'platform-tabs-indicator',
    title: 'iOS switches views with a segmented control, not pill tabs; Android tabs are underlined (M3)',
    source: `${HIG}segmented-controls; ${M3}tabs/guidelines`,
    component: 'tabs',
    gene: 'indicator',
    native: { ios: ['segment'], android: ['sub', 'underline'], web: ['underline', 'sub'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-tabs-width',
    title: 'Phone tabs share the width (M3 fixed tabs); web tabs hug their labels',
    source: `${M3}tabs/guidelines`,
    component: 'tabs',
    gene: 'width',
    native: { ios: ['fill'], android: ['fill'], web: ['hug'] },
  }),
  rule({
    id: 'platform-tabs-track',
    title: 'M3 tabs sit on a full-width line; iOS uses a segmented control, which has its own track',
    source: `${M3}tabs/specs`,
    component: 'tabs',
    gene: 'track',
    native: { android: ['line'], web: ['line', 'none'] },
  }),
  rule({
    id: 'platform-banner',
    title: 'Messages in the page: tinted on iOS and Android, a coloured bar at the side on the web',
    source: `${M3}banners/guidelines; https://www.w3.org/WAI/ARIA/apg/patterns/alert/`,
    component: 'banner',
    gene: 'style',
    native: { ios: ['tonal'], android: ['tonal'], web: ['bar', 'outlined'] },
  }),
  rule({
    id: 'platform-snackbar-tone',
    title: 'Android snackbars are dark on light (M3 inverse surface)',
    source: `${M3}snackbar/specs`,
    component: 'snackbar',
    gene: 'tone',
    native: { ios: ['surface', 'inverse'], android: ['inverse'], web: ['inverse'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-snackbar-action',
    title: 'An M3 snackbar’s action is a text button',
    source: `${M3}snackbar/specs`,
    component: 'snackbar',
    gene: 'action',
    native: { android: ['text'], web: ['text', 'button'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-accordion',
    title: 'Expanding rows: a chevron on Android (M3 expand icon); a plus on iOS, where a chevron at the end of a row opens a screen; either on the web',
    source: `${M3}lists/guidelines; ${HIG}disclosure-controls; https://www.nngroup.com/articles/accordion-icons/`,
    component: 'accordion',
    gene: 'icon',
    native: { ios: ['plus'], android: ['chevron'], web: ['chevron', 'plus'] },
  }),
  rule({
    id: 'platform-stat-tile',
    title: 'Stats: number over label on iOS and Android (Health, Fit), side by side on wide web pages',
    source: `${HIG}charts; https://www.nngroup.com/articles/dashboards-preattentive/`,
    component: 'stat-tile',
    gene: 'layout',
    native: { ios: ['stacked'], android: ['stacked'], web: ['inline', 'stacked'] },
  }),
  rule({
    id: 'platform-week-strip',
    title: 'Today is a filled circle on iOS (Calendar), a ring on Android (M3 date picker)',
    source: `${HIG}date-pickers; ${M3}date-pickers/specs`,
    component: 'week-strip',
    gene: 'today',
    native: { ios: ['fill'], android: ['ring'], web: ['ring', 'fill'] },
  }),
  rule({
    id: 'platform-timeline',
    title: 'Times sit above entries on a phone, beside them on a wide web page',
    source: 'https://www.nngroup.com/articles/mobile-content/',
    component: 'timeline',
    gene: 'time',
    native: { ios: ['above', 'leading'], android: ['leading', 'above'], web: ['leading'] },
  }),
  rule({
    id: 'platform-empty-state',
    title: 'Empty screens are centred on iOS and Android; web pages keep the text column',
    source: `${HIG}content-unavailable-views; ${M3}lists/guidelines`,
    component: 'empty-state',
    gene: 'align',
    native: { ios: ['center'], android: ['center'], web: ['start', 'center'] },
  }),
  rule({
    id: 'platform-stepper',
    title: 'iOS steppers are one grey capsule of − and +; Android and web buttons are outlined',
    source: `${HIG}steppers; ${M3}buttons/guidelines`,
    component: 'number-stepper',
    gene: 'buttons',
    native: { ios: ['tonal'], android: ['outline'], web: ['outline'] },
  }),
  rule({
    id: 'platform-otp',
    title: 'Codes: one row of boxes on a phone (autofill fills them), split in two on the web for reading',
    source: `${HIG}text-fields; https://www.nngroup.com/articles/chunking/`,
    component: 'otp-input',
    gene: 'group',
    native: { ios: ['none'], android: ['none'], web: ['split', 'none'] },
  }),
  rule({
    id: 'platform-select-trigger',
    title: 'On the web a choice from a list is a field, like a browser select',
    source: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
    component: 'select',
    gene: 'trigger',
    native: { ios: ['field', 'chip'], android: ['field'], web: ['field'] },
    only: ['web'],
  }),
  rule({
    id: 'platform-select-mark',
    title: 'iOS menus mark the chosen item with a check, never a radio',
    source: `${HIG}menus`,
    component: 'select',
    gene: 'mark',
    native: { ios: ['check'], android: ['radio', 'check'], web: ['check'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-chip-group',
    title: 'Chips wrap on the web: a mouse cannot swipe a row sideways',
    source: 'https://www.nngroup.com/articles/horizontal-scrolling/',
    component: 'chip-group',
    gene: 'layout',
    native: { ios: ['scroll', 'wrap'], android: ['scroll', 'wrap'], web: ['wrap'] },
    only: ['web'],
  }),
  rule({
    id: 'platform-chip-selected',
    title: 'M3 filter chips show a check when chosen',
    source: `${M3}chips/guidelines`,
    component: 'chip-group',
    gene: 'selected',
    native: { ios: ['fill'], android: ['check'], web: ['check', 'fill'] },
  }),
  rule({
    id: 'platform-avatar-group',
    title: 'Groups of people show how many more there are',
    source: `${HIG}images; ${M3}lists/specs`,
    component: 'avatar-group',
    gene: 'overflow',
    native: { ios: ['count', 'none'], android: ['count', 'none'], web: ['count'] },
  }),

  /* ----------------------------- Organisms ----------------------------- */
  rule({
    id: 'platform-calendar-selected',
    title: 'The chosen day is a filled circle on iOS and Android (Calendar, M3 date picker); a ring marks today there',
    source: `${HIG}date-pickers; ${M3}date-pickers/specs`,
    component: 'calendar',
    gene: 'selected',
    native: { ios: ['fill'], android: ['fill'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-calendar',
    title: 'Weekday heads: one letter on iOS and Android (Calendar, M3 date picker), short names on the web',
    source: `${HIG}date-pickers; ${M3}date-pickers/specs`,
    component: 'calendar',
    gene: 'weekdays',
    native: { ios: ['letter'], android: ['letter'], web: ['short'] },
  }),
  rule({
    id: 'platform-action-sheet-layout',
    title: 'iOS action sheets are a list of buttons; a grid of icons is the share sheet, something else',
    source: `${HIG}action-sheets; ${HIG}activity-views`,
    component: 'action-sheet',
    gene: 'layout',
    native: { ios: ['list'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-action-sheet',
    title: 'iOS action sheets keep Cancel apart at the bottom',
    source: `${HIG}action-sheets`,
    component: 'action-sheet',
    gene: 'cancel',
    native: { ios: ['separate'], android: ['inline'], web: ['inline'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-photo-hero',
    title: 'Heroes: tall on iPhone screens, wide on Android and wide windows',
    source: `${HIG}layout; ${M3}carousel/guidelines`,
    component: 'photo-hero',
    gene: 'aspect',
    native: { ios: ['tall', 'wide'], android: ['wide'], web: ['wide'] },
  }),
  rule({
    id: 'platform-tab-bar-indicator',
    title: 'The iOS tab bar marks the tab by colour and a filled icon; the Android navigation bar by a pill (M3)',
    source: `${HIG}tab-bars; ${M3}navigation-bar/specs`,
    component: 'tab-bar',
    gene: 'indicator',
    native: { ios: ['tint'], android: ['pill'], web: ['underline', 'topline', 'dot'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-tab-bar-labels',
    title: 'Tab labels always show on iOS and the web',
    source: `${HIG}tab-bars; https://www.nngroup.com/articles/icon-usability/`,
    component: 'tab-bar',
    gene: 'labels',
    native: { ios: ['always'], android: ['always', 'active'], web: ['always'] },
    only: ['ios', 'web'],
  }),
  rule({
    id: 'platform-tab-bar-icon',
    title: 'The active tab shows its filled icon on iOS (SF Symbols fill variant) and Android (M3 navigation bar); the web leaves it to the brand',
    source: `${HIG}tab-bars; ${M3}navigation-bar/specs`,
    component: 'tab-bar',
    gene: 'icon',
    native: { ios: ['fill-active'], android: ['fill-active'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-tab-bar-place',
    title: 'The Android navigation bar is docked to the bottom edge (M3); iOS 26 floats its tab bar, and the web leaves it to the brand',
    source: `${HIG}tab-bars; ${M3}navigation-bar/specs`,
    component: 'tab-bar',
    gene: 'place',
    native: { ios: ['floating', 'docked'], android: ['docked'] },
  }),
  rule({
    id: 'platform-side-nav',
    title: 'Side menus: a tinted pill on Android (M3 navigation drawer), a tinted row on iPad, a bar or tint on the web',
    source: `${M3}navigation-drawer/specs; ${HIG}sidebars`,
    component: 'side-nav',
    gene: 'indicator',
    native: { ios: ['tonal', 'pill'], android: ['tonal'], web: ['tonal', 'bar', 'pill'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-top-bar-title',
    title: 'iOS screens open with a large title; Android has the M3 small top app bar; the web a plain heading',
    source: `${HIG}navigation-bars; ${M3}top-app-bar/guidelines`,
    component: 'top-bar',
    gene: 'title',
    native: { ios: ['large'], android: ['inline', 'center'], web: ['inline'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-top-bar-back',
    title: 'Going back: a chevron with the previous screen’s name on iOS, an arrow alone on Android',
    source: `${HIG}navigation-bars; ${M3}top-app-bar/specs`,
    component: 'top-bar',
    gene: 'back',
    native: { ios: ['label'], android: ['icon'], web: ['label'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-shelf',
    title: 'Shelves show the edge of the next card, so they read as scrollable on a touch screen',
    source: `${HIG}collections; https://www.nngroup.com/articles/mobile-carousels/`,
    component: 'shelf',
    gene: 'peek',
    native: { ios: ['edge'], android: ['edge'], web: ['inset', 'edge'] },
  }),
  rule({
    id: 'platform-sheet-handle',
    title: 'iOS sheets have a grabber; on the web there is nothing to drag, so no grabber',
    source: `${HIG}sheets; ${M3}bottom-sheets/specs`,
    component: 'sheet',
    gene: 'handle',
    native: { ios: ['bar'], android: ['bar'], web: ['none'] },
    only: ['ios', 'web'],
  }),
  rule({
    id: 'platform-sheet-header',
    title: 'Web sheets always have a close button',
    source: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/',
    component: 'sheet',
    gene: 'header',
    native: { ios: ['title', 'title-close'], android: ['title'], web: ['title-close'] },
    only: ['web'],
  }),
  rule({
    id: 'platform-dialog-align',
    title: 'iOS alerts are centred; M3 dialogs start at the left',
    source: `${HIG}alerts; ${M3}dialogs/specs`,
    component: 'dialog',
    gene: 'align',
    native: { ios: ['center'], android: ['start'], web: ['start'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-dialog-actions',
    title: 'M3 dialog buttons sit in one row at the end',
    source: `${M3}dialogs/specs`,
    component: 'dialog',
    gene: 'actions',
    native: { ios: ['inline', 'stacked'], android: ['inline'], web: ['inline'] },
    only: ['android'],
  }),

  /* ----------------------------- Behaviour ----------------------------- */
  rule({
    id: 'platform-field-toggle',
    title: 'Yes or no: a switch on iOS (iOS has no checkbox), a checkbox in web forms',
    source: `${HIG}toggles; https://www.nngroup.com/articles/toggle-switch-guidelines/`,
    component: 'field',
    gene: 'toggle',
    native: { ios: ['switch'], android: ['switch', 'checkbox'], web: ['checkbox', 'switch'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-field-pick',
    title: 'One of a few: segments on iOS, radios on Android and the web',
    source: `${HIG}segmented-controls; ${M3}radio-button/guidelines`,
    component: 'field',
    gene: 'pick',
    native: { ios: ['segmented'], android: ['radio', 'segmented'], web: ['radio', 'select'] },
  }),
  rule({
    id: 'platform-motion-press',
    title: 'Android answers a touch with a ripple (M3 state layer); iOS dims or shrinks what you touch; the web leaves the press to the brand (hover and focus follow it anyway)',
    source: `https://m3.material.io/foundations/interaction/states/state-layers; ${HIG}buttons`,
    component: 'motion',
    gene: 'press',
    native: { ios: ['dim', 'shrink'], android: ['ripple'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-motion-overlay',
    title: 'Sheets always rise from the bottom. Alerts grow in on iOS; M3 dialogs fade in and snackbars slide up; web dialogs fade or grow in',
    source: `${HIG}alerts; ${HIG}sheets; https://m3.material.io/styles/motion/transitions/transition-patterns`,
    component: 'motion',
    gene: 'overlay',
    native: { ios: ['scale', 'fade'], android: ['fade', 'rise'], web: ['fade', 'scale'] },
  }),
  rule({
    id: 'platform-icon-ends',
    title: 'iOS icons are SF-style line drawings with round ends',
    source: `${HIG}sf-symbols`,
    component: 'icon',
    gene: 'ends',
    native: { ios: ['round'], android: ['round', 'square'], web: ['round', 'square'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-icon-family',
    title: 'Icons are open line drawings on iOS and Android (SF Symbols, Material Symbols)',
    source: `${HIG}sf-symbols; https://m3.material.io/styles/icons/overview`,
    component: 'icon',
    gene: 'family',
    native: { ios: ['plain'], android: ['plain'], web: ['plain', 'round', 'square'] },
  }),
  rule({
    id: 'platform-glyph-arrows',
    title: 'Back is a chevron on iOS and an arrow on Android',
    source: `${HIG}sf-symbols; https://m3.material.io/styles/icons/overview`,
    component: 'glyph',
    gene: 'arrows',
    native: { ios: ['chevron'], android: ['arrow'], web: ['chevron', 'arrow'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-glyph-more',
    title: '"More" is an ellipsis on iOS and three stacked dots on Android',
    source: `${HIG}pull-down-buttons; ${M3}top-app-bar/specs`,
    component: 'glyph',
    gene: 'more',
    native: { ios: ['dots', 'circle'], android: ['vertical'], web: ['dots', 'vertical'] },
    only: ['ios', 'android'],
  }),
  /* ------------------- From the component-gaps survey ------------------- */
  rule({
    id: 'platform-toast-place',
    title: 'Messages float in where the platform puts them: the bottom on Android (M3 snackbar), the top on iOS (like a banner), a bottom corner on a wide web page',
    source: `${HIG}notifications; ${M3}snackbar/guidelines`,
    component: 'snackbar',
    gene: 'place',
    native: { ios: ['top'], android: ['bottom'], web: ['corner', 'bottom'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-toast-many',
    title: 'Android shows one snackbar at a time (M3); the web may queue toasts',
    source: `${M3}snackbar/guidelines; https://ui.shadcn.com/docs/components/sonner`,
    component: 'snackbar',
    gene: 'many',
    native: { ios: ['replace'], android: ['replace'], web: ['queue', 'replace'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-toast-status',
    title: 'M3 snackbars carry words only; iOS banners and web toasts may lead with a status glyph',
    source: `${M3}snackbar/specs; https://ui.shadcn.com/docs/components/sonner`,
    component: 'snackbar',
    gene: 'status',
    native: { ios: ['icon', 'none'], android: ['none'], web: ['icon', 'none'] },
    only: ['android'],
  }),
  rule({
    id: 'platform-row-group',
    title: 'Groups of rows: inset grouped on iOS (Settings), edge to edge on Android (M3 lists)',
    source: `${HIG}lists-and-tables; ${M3}lists/guidelines`,
    component: 'list-row',
    gene: 'group',
    native: { ios: ['inset'], android: ['plain'], web: ['plain', 'inset'] },
  }),
  rule({
    id: 'platform-field-unit',
    title: 'Units sit inside the field on phones (M3 suffix text); the web may set them after the box',
    source: `${M3}text-fields/specs; ${HIG}text-fields`,
    component: 'text-field',
    gene: 'unit',
    native: { ios: ['inside'], android: ['inside'], web: ['inside', 'outside'] },
  }),
  rule({
    id: 'platform-skeleton-ends',
    title: 'Placeholder bars are rounded on iOS and Android, as their system placeholders are',
    source: `${HIG}progress-indicators; ${M3}progress-indicators/specs`,
    component: 'skeleton',
    gene: 'ends',
    native: { ios: ['round'], android: ['round'], web: ['round', 'square'] },
  }),
  rule({
    id: 'platform-chart-grid',
    title: 'Charts keep their guide lines on iOS (Swift Charts) and the web; Android charts may drop them',
    source: `${HIG}charts; https://m3.material.io/foundations/data-visualization`,
    component: 'chart',
    gene: 'grid',
    native: { ios: ['lines'], android: ['none', 'lines'], web: ['lines', 'none'] },
  }),
  rule({
    id: 'platform-tooltip-tone',
    title: 'Tooltips: the inverse plain tooltip on Android (M3), a surface hint on iOS, either on the web',
    source: `${M3}tooltips/specs; ${HIG}popovers`,
    component: 'tooltip',
    gene: 'tone',
    native: { ios: ['surface'], android: ['inverse'], web: ['inverse', 'surface'] },
  }),
  rule({
    id: 'platform-toggle-on',
    title: 'Icon toggles turn tinted when on (M3 tonal toggle); iOS and the web may fill them',
    source: `${M3}icon-buttons/specs; ${HIG}toggles`,
    component: 'toggle',
    gene: 'on',
    native: { ios: ['tonal', 'solid'], android: ['tonal'], web: ['tonal', 'solid'] },
  }),
  rule({
    id: 'platform-breadcrumb',
    title: 'Breadcrumbs are a web pattern: chevrons or slashes there, chevrons (path controls) elsewhere',
    source: `https://ui.shadcn.com/docs/components/breadcrumb; ${HIG}path-controls`,
    component: 'breadcrumb',
    gene: 'separator',
    native: { ios: ['chevron'], android: ['chevron'], web: ['chevron', 'slash'] },
  }),
  rule({
    id: 'platform-refresh-tint',
    title: 'Pull to refresh: the grey system spinner on iOS, the accent disc on Android (M3); a mouse does not pull, so the web leaves it to the brand',
    source: `${HIG}progress-indicators; ${M3}progress-indicators/guidelines`,
    component: 'refresh',
    gene: 'tint',
    native: { ios: ['muted'], android: ['accent'] },
  }),
  rule({
    id: 'platform-button-group',
    title: 'Connected button groups are M3 and web toolbars; iOS spaces its buttons apart',
    source: `${M3}button-groups/guidelines; ${HIG}buttons`,
    component: 'button-group',
    gene: 'join',
    native: { ios: ['spaced'], android: ['connected', 'spaced'], web: ['connected', 'spaced'] },
  }),
  rule({
    id: 'platform-pagination',
    title: 'Page numbers are for the web; phones say "Page 2 of 9" and step or scroll',
    source: `https://ui.shadcn.com/docs/components/pagination; https://www.nngroup.com/articles/item-list-view-all/`,
    component: 'pagination',
    gene: 'style',
    native: { ios: ['prev-next'], android: ['prev-next'], web: ['numbers'] },
  }),
  rule({
    id: 'platform-time-style',
    title: 'Times: wheels on iOS, a typed time or scroll fields on Android (M3), a field or the timetable’s slots on the web',
    source: `${HIG}pickers; ${M3}time-pickers/guidelines; ${M3}scroll-fields`,
    component: 'time-picker',
    gene: 'style',
    native: { ios: ['wheel'], android: ['field', 'wheel'], web: ['field', 'slots'] },
  }),
  rule({
    id: 'platform-time-present',
    title: 'Time pickers open in a modal on Android (M3), inline or compact on iOS, in place on the web',
    source: `${M3}time-pickers/guidelines; ${HIG}pickers`,
    component: 'time-picker',
    gene: 'present',
    native: { ios: ['inline', 'sheet'], android: ['sheet'], web: ['inline'] },
  }),
  rule({
    id: 'platform-swipe-reveal',
    title: 'Swipe actions show words or glyph and word on iOS, a glyph on Android',
    source: `${HIG}lists-and-tables; ${M3}lists/guidelines`,
    component: 'swipe-row',
    gene: 'reveal',
    native: { ios: ['icon-label', 'label'], android: ['icon'], web: ['icon-label'] },
  }),
  rule({
    id: 'platform-swipe-fill',
    title: 'iOS swipe actions are full colour; Android and the web may tint them',
    source: `${HIG}lists-and-tables; ${M3}lists/guidelines`,
    component: 'swipe-row',
    gene: 'fill',
    native: { ios: ['solid'], android: ['tonal', 'solid'], web: ['tonal'] },
  }),
  rule({
    id: 'platform-combobox',
    title: 'Matches drop under the field on the web and Android (M3 exposed dropdown), in a sheet on iOS',
    source: `${M3}menus/guidelines; ${HIG}combo-boxes; https://ui.shadcn.com/docs/components/combobox`,
    component: 'combobox',
    gene: 'results',
    native: { ios: ['sheet'], android: ['inline', 'sheet'], web: ['inline'] },
  }),
  rule({
    id: 'platform-fab-menu',
    title: 'The M3 FAB menu lists its actions as labelled pills',
    source: `${M3}fab-menu/guidelines`,
    component: 'fab-menu',
    gene: 'items',
    native: { ios: ['pills', 'icons'], android: ['pills'], web: ['pills', 'icons'] },
  }),
  rule({
    id: 'platform-menu-icons',
    title: 'Menu icons trail the label on iOS (pull-down menus) and lead it on Android and the web',
    source: `${HIG}menus; ${M3}menus/specs`,
    component: 'menu',
    gene: 'icons',
    native: { ios: ['trailing', 'none'], android: ['leading', 'none'], web: ['leading', 'none'] },
  }),
  rule({
    id: 'platform-menu-surface',
    title: 'Menus open as popovers (iOS pull-down, web dropdown); Android may also use the M3 bottom sheet in their place',
    source: `${HIG}pull-down-buttons; ${M3}menus/guidelines; ${M3}bottom-sheets/guidelines`,
    component: 'menu',
    gene: 'surface',
    native: { ios: ['popover'], android: ['popover', 'sheet'], web: ['popover'] },
  }),
  rule({
    id: 'platform-menu-destructive',
    title: 'iOS menus show a destructive item in red (the system does it)',
    source: `${HIG}menus`,
    component: 'menu',
    gene: 'destructive',
    native: { ios: ['red'], web: ['red', 'grouped'] },
    only: ['ios'],
  }),
  rule({
    id: 'platform-chat-bubble',
    title: 'iOS chat bubbles have tails (Messages); Android and the web round them',
    source: `${HIG}lists-and-tables; ${M3}cards/guidelines`,
    component: 'chat',
    gene: 'bubble',
    native: { ios: ['tail', 'rounded'], android: ['rounded'], web: ['rounded', 'square'] },
  }),
  rule({
    id: 'platform-carousel',
    title: 'Carousels: M3 shows part of the next item; iOS pages one at a time with a page control',
    source: `${M3}carousel/guidelines; ${HIG}page-controls`,
    component: 'carousel',
    gene: 'layout',
    native: { ios: ['full', 'peek'], android: ['peek'], web: ['peek', 'full'] },
  }),
  rule({
    id: 'platform-table',
    title: 'Tables are a web and dashboard pattern: lines or stripes there, plain rows on phones',
    source: `https://ui.shadcn.com/docs/components/data-table; ${HIG}lists-and-tables`,
    component: 'table',
    gene: 'rows',
    native: { ios: ['plain', 'lines'], android: ['lines', 'plain'], web: ['lines', 'striped'] },
  }),
  rule({
    id: 'platform-command',
    title: 'On a phone a command palette opens at the top, above the keyboard (like Spotlight); on the web near the top or in the middle (⌘K)',
    source: `https://ui.shadcn.com/docs/components/command; ${HIG}search-fields; ${HIG}virtual-keyboards`,
    component: 'command',
    gene: 'place',
    native: { ios: ['top'], android: ['top'], web: ['top', 'center'] },
    only: ['ios', 'android'],
  }),
  rule({
    id: 'platform-nav-rail',
    title: 'Navigation rails are M3 (tablets, foldables) and the web; iOS uses a sidebar instead',
    source: `${M3}navigation-rail/guidelines; ${HIG}sidebars`,
    component: 'nav-rail',
    gene: 'action',
    native: { ios: ['none'], android: ['fab', 'none'], web: ['none'] },
  }),
];

/**
 * The parts no platform has a say in, each with the reason: here the brand
 * decides on iOS, Android and the web alike. Together with PLATFORM_RULES this
 * names every gene once, so a new gene has to be placed on one side or the
 * other (a test checks it). A rule that covers only some platforms leaves the
 * others to the brand in the same way.
 */
const STYLE = 'Neither the HIG nor Material 3 fixes it: a style choice, so the brand decides';
const CHART = 'Swift Charts and M3 data visualisation allow both: the brand decides';
const MOTION = 'Both platforms ask for motion that is quick and follows the content, not one movement: the brand decides';
const GLYPH = 'SF Symbols and Material Symbols both draw this idea in several ways: the brand decides';
const CONTENT = 'Depends on the content more than the platform: the brand decides';

/** Why the scrollbar's genes are the brand's everywhere. */
const SCROLLBAR = 'iOS and Android never show a scrollbar (a screen drawn for them hides it: rule phone-scrollbar); on the web the page styles it (CSS Scrollbars), so it is the brand’s';

export const PLATFORM_OPEN: Readonly<Record<string, string>> = {
  'button.icon': 'Both platforms allow a button with or without an icon',
  // iOS and Android draw their own overlay scroll indicators; on the web CSS Scrollbars (scrollbar-width, scrollbar-color) hands them to the page.
  'scrollbar.width': SCROLLBAR,
  'scrollbar.thumb': SCROLLBAR,
  'scrollbar.track': SCROLLBAR,
  'scrollbar.shape': SCROLLBAR,
  'icon-tile.fill': STYLE,
  'checkbox.mark': STYLE,
  'badge.fill': 'Badges here carry labels as well as counts; how loud they are is the brand’s accent budget',
  'avatar.fallback': 'Contacts and M3 both show initials or a person glyph',
  'skeleton.shimmer': 'Neither the HIG nor Material 3 has a placeholder animation of its own',
  'step-indicator.marker': STYLE,
  'step-indicator.trail': STYLE,
  'step-indicator.caption': CONTENT,
  'fab.label': 'M3 has the plain and the extended (labelled) floating button; on iOS it is an ordinary button',
  'rating.glyph': CONTENT,
  'combobox.multi': STYLE,
  'card.header': 'Neither the HIG nor M3 cards fix where the title sits beside the action',
  'date-tile.layout': 'No platform has a date tile of its own',
  'accordion.open': CONTENT,
  'chart.line': CHART,
  'chart.fill': CHART,
  'chart.dots': CHART,
  'stat-tile.trend': CONTENT,
  'week-strip.marks': STYLE,
  'timeline.rail': STYLE,
  'number-stepper.layout': STYLE,
  'otp-input.cell': 'Digit entry on iOS and code fields on Android come in both looks',
  'avatar-group.overlap': STYLE,
  'photo-hero.align': CONTENT,
  'photo-hero.scrim': 'A legibility choice the contrast rules make, not the platform',
  // No platform has an index page of its own: docs sites differ (shadcn's drawer, Apple's chips, MDN's index after the page).
  'page-index.narrow': 'iOS and Android have no index page pattern; docs sites differ (a drawer, chips, or the index after the page)',
  'page-index.toc': 'An "On this page" list is a web docs convention, not a platform one',
  'page-index.pager': STYLE,
  'side-nav.header': STYLE,
  'side-nav.rail': STYLE,
  'chat.mine': 'Messages and M3 both tint your own messages; how strongly is the brand’s accent budget',
  'chat.theirs': STYLE,
  'chat.sender': CONTENT,
  'carousel.pager': 'Whether a pager shows follows the carousel layout (rule carousel-full-needs-pager), not the platform',
  'table.header': CONTENT,
  // Neither platform has data tables; on a narrow screen, cards (stack) or a sideways scroll both read.
  'table.narrow': 'iOS and Android have no data table; a narrow one becomes cards or scrolls sideways, as the brand decides',
  'command.groups': CONTENT,
  'nav-rail.labels': 'M3 rails show labels always or only for the chosen place; iOS has no rail',
  'top-bar.brand': 'Brand identity, not platform convention',
  'shelf.card': CONTENT,
  'field.multi': 'Both platforms allow checks or chips for several choices',
  'field.amount': 'Both platforms have steppers and sliders: the size of the range decides',
  'motion.enter': MOTION,
  'motion.select': MOTION,
  'motion.expand': MOTION,
  'motion.stagger': MOTION,
  'icon.weight': 'SF Symbols and Material Symbols both come in several weights, matched to the text',
  'glyph.chat': GLYPH,
  'glyph.profile': GLYPH,
  'glyph.people': GLYPH,
  'glyph.home': GLYPH,
  'glyph.progress': GLYPH,
  'glyph.shop': GLYPH,
  'glyph.classes': GLYPH,
  'glyph.play': GLYPH,
  'glyph.close': GLYPH,
  'glyph.alerts': GLYPH,
  'glyph.settings': GLYPH,
  'glyph.delete': GLYPH,
  'glyph.news': GLYPH,
  'glyph.nutrition': GLYPH,
};

/** Why a platform has no say in a gene: its own reason when no rule names that platform. */
export const openReason = (component: string, gene: string): string | undefined => PLATFORM_OPEN[`${component}.${gene}`];

/**
 * Options that exist on one platform only: the iOS segmented look for tabs and
 * its colour-and-fill tab bar, the Android ripple. Never chosen anywhere else,
 * and never for a genome made without a platform.
 */
export const PLATFORM_ONLY_OPTIONS: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, readonly DesignPlatform[]>>>>>> = {
  tabs: { indicator: { segment: ['ios'] } },
  'tab-bar': { indicator: { tint: ['ios'] } },
  motion: { press: { ripple: ['android'] } },
};

const geneName = (component: string, gene: string) => `${component}.${gene}`;

/** The checks: every `only` rule, plus the platform-only options. Without a platform they all hold, except that platform-only options stay unused. */
export const PLATFORM_GENOME_RULES: readonly GenomeRule[] = [
  {
    id: 'platform-only-options',
    title: 'Options made for one platform stay there: a segmented tab look and a colour-and-fill tab bar on iOS, a ripple on Android',
    source: `${HIG}tab-bars; https://m3.material.io/foundations/interaction/states/state-layers`,
    check: (g, intent) => {
      const off: string[] = [];
      for (const [id, genes] of Object.entries(PLATFORM_ONLY_OPTIONS))
        for (const [gene, options] of Object.entries(genes)) {
          const v = g[id]?.[gene];
          const where = v === undefined ? undefined : options[v];
          if (where && !(intent.platform && where.includes(intent.platform))) off.push(`${v} ${geneName(id, gene)}`);
        }
      if (off.length === 0) return null;
      return `${off.join(', ')} ${intent.platform ? `on ${PLATFORM_LABEL[intent.platform]}` : 'without a platform'}`;
    },
  },
  ...PLATFORM_RULES.filter((r) => r.only?.length).map(
    (r): GenomeRule => ({
      id: r.id,
      title: r.title,
      source: r.source,
      check: (g: Genome, intent: DesignIntent) => {
        const p = intent.platform;
        if (!p || !r.only!.includes(p)) return null;
        const v = g[r.component]?.[r.gene];
        return v === undefined || r.native[p]!.includes(v) ? null : `${v} ${geneName(r.component, r.gene)} on ${PLATFORM_LABEL[p]}`;
      },
    }),
  ),
];

const byGene = new Map(PLATFORM_RULES.map((r) => [geneName(r.component, r.gene), r]));

/** The platform's native options for a gene, its own first (empty when the platform has no say). */
export const nativeOptions = (component: string, gene: string, platform: DesignPlatform): readonly string[] => byGene.get(geneName(component, gene))?.native[platform] ?? [];

/** The platform rule for a gene, if it has one. */
export const platformRuleFor = (component: string, gene: string): PlatformRule | undefined => byGene.get(geneName(component, gene));

export type PlatformOption = { option: string; status: 'native' | 'allowed' | 'never' };

/**
 * What a platform does with each option of a gene, for the docs: `native`
 * (the platform's own), `allowed` (the brand may pick it) or `never` (a rule
 * stronger than brand fit, or an option made for another platform). Rules that
 * link two components (one selection language) can still rule out more.
 */
export const platformOptions = (component: string, gene: string, options: readonly string[], platform: DesignPlatform): PlatformOption[] => {
  const r = byGene.get(geneName(component, gene));
  const native = r?.native[platform] ?? [];
  const strict = r?.only?.includes(platform) ?? false;
  const only = PLATFORM_ONLY_OPTIONS[component]?.[gene] ?? {};
  return options.map((option) => {
    const elsewhere = only[option] !== undefined && !only[option]!.includes(platform);
    const status = elsewhere || (strict && !native.includes(option)) ? 'never' : native.includes(option) ? 'native' : 'allowed';
    return { option, status };
  });
};

/** What does not live in the genome but follows the platform when the app runs, for the docs. */
export const PLATFORM_CONVENTIONS: readonly { platform: DesignPlatform; title: string; source: string }[] = [
  { platform: 'web', title: 'Things you can press answer the mouse: a pointer cursor and a light shade on hover', source: 'https://m3.material.io/foundations/interaction/states/state-layers' },
  { platform: 'web', title: 'A visible focus ring when you move with the keyboard', source: 'https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html' },
  { platform: 'web', title: 'On a wide window the tabs become a side menu: no bottom tab bar on a desktop', source: 'https://m3.material.io/foundations/layout/applying-layout/window-size-classes' },
  { platform: 'android', title: 'A ripple spreads from your finger on everything you press', source: 'https://m3.material.io/foundations/interaction/states/state-layers' },
  { platform: 'android', title: 'The system back gesture closes the open sheet or dialog first', source: 'https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture' },
  { platform: 'web', title: 'Escape closes the open sheet or dialog, and the keyboard stays inside it while it is open', source: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/' },
  { platform: 'ios', title: 'The main action sits in the top bar instead of floating over the screen', source: `${HIG}toolbars` },
];
