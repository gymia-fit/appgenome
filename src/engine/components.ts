import type { DesignIntent } from './design-rules';
import { BEHAVIOURS, BEHAVIOUR_FIT, BEHAVIOUR_RULES } from './behaviour';
import { hashString } from './vector';
import { nativeOptions, PLATFORM_GENOME_RULES, platformRuleFor, type DesignPlatform } from './platform';

/**
 * The component genome.
 *
 * Every UI component has genes: a small set of named variants (a card's fill, a
 * button's shape, a list row's divider). Atoms have only their own genes.
 * Molecules and organisms also *use* other components, and their code includes
 * the codes of what they use, so changing a button changes the code of every
 * hero and sheet built from it.
 *
 * A genome is valid when every gene fits the brand's design intent and every
 * link rule between components holds. Sampling picks atoms first, then the
 * components that use them, filtering each choice through the rules, so a
 * shuffled genome is valid by construction. `checkGenome` re-checks it.
 */

export type Level = 'atom' | 'molecule' | 'organism';

export type ComponentDef = {
  id: string;
  /** Two-letter code prefix, shown in the studio. */
  code: string;
  label: string;
  level: Level;
  /** Components this one is built from. Their codes feed into this one's. */
  uses: readonly string[];
  /** Gene name → options, in the order the default genome prefers them. */
  genes: Readonly<Record<string, readonly string[]>>;
};

export type Genome = Record<string, Record<string, string>>;

export const COMPONENTS: readonly ComponentDef[] = [
  // Atoms: the building blocks. Their genes decide shape, fill and stroke.
  { id: 'surface', code: 'SF', label: 'Surface', level: 'atom', uses: [], genes: { fill: ['outlined', 'tonal', 'raised', 'flat'], corner: ['lg', 'md', 'xl', 'sm'] } },
  { id: 'button', code: 'BT', label: 'Button', level: 'atom', uses: [], genes: { shape: ['rounded', 'pill', 'square'], icon: ['leading', 'none'] } },
  { id: 'icon-tile', code: 'IT', label: 'Icon tile', level: 'atom', uses: [], genes: { shape: ['squircle', 'circle', 'square'], fill: ['soft', 'solid', 'outline'] } },
  { id: 'chip', code: 'CH', label: 'Chip', level: 'atom', uses: [], genes: { shape: ['rounded', 'pill', 'square'], fill: ['tonal', 'outline'] } },
  { id: 'text', code: 'TX', label: 'Section label', level: 'atom', uses: [], genes: { label: ['caps', 'title'] } },
  // Elementary controls every UI kit ships (Material 3, Apple HIG, shadcn/ui, gluestack, React Native Paper):
  // selection, input, communication and containment. Each has the genes those kits vary on.
  { id: 'switch', code: 'SW', label: 'Switch', level: 'atom', uses: [], genes: { track: ['pill', 'rounded'], thumb: ['plain', 'icon'] } },
  { id: 'checkbox', code: 'CB', label: 'Checkbox', level: 'atom', uses: [], genes: { shape: ['rounded', 'square', 'circle'], mark: ['check', 'fill'] } },
  { id: 'radio', code: 'RD', label: 'Radio', level: 'atom', uses: [], genes: { style: ['dot', 'ring'] } },
  { id: 'slider', code: 'SL', label: 'Slider', level: 'atom', uses: [], genes: { track: ['thin', 'thick'], thumb: ['round', 'bar'] } },
  { id: 'progress', code: 'PB', label: 'Progress bar', level: 'atom', uses: [], genes: { track: ['thin', 'thick'], ends: ['round', 'square'] } },
  { id: 'spinner', code: 'SP', label: 'Spinner', level: 'atom', uses: [], genes: { style: ['ring', 'dots'] } },
  {
    id: 'text-field',
    code: 'TF',
    label: 'Text field',
    level: 'atom',
    uses: [],
    genes: {
      style: ['outlined', 'filled', 'underline'],
      label: ['above', 'inside'],
      /** A unit ("kg", "min") inside the box after the value, or set after the box as its own word. */
      unit: ['inside', 'outside'],
    },
  },
  { id: 'badge', code: 'BD', label: 'Badge', level: 'atom', uses: [], genes: { fill: ['soft', 'solid'], shape: ['pill', 'rounded', 'square'] } },
  { id: 'avatar', code: 'AV', label: 'Avatar', level: 'atom', uses: [], genes: { shape: ['circle', 'squircle', 'square'], fallback: ['initials', 'icon'] } },
  { id: 'divider', code: 'DV', label: 'Divider', level: 'atom', uses: [], genes: { style: ['hairline', 'inset', 'space'] } },
  // The scrollbar (web; native platforms draw their own over the content): thickness, thumb colour, track and ends.
  { id: 'scrollbar', code: 'SC', label: 'Scrollbar', level: 'atom', uses: [], genes: { width: ['thin', 'auto'], thumb: ['muted', 'accent'], track: ['none', 'tinted'], shape: ['round', 'square'] } },
  {
    id: 'skeleton',
    code: 'SK',
    label: 'Skeleton',
    level: 'atom',
    // Its bars end the way progress bars do (rule skeleton-ends-agree).
    uses: ['progress'],
    genes: {
      /** Placeholders breathe (a slow pulse), or hold still. */
      shimmer: ['pulse', 'still'],
      /** Text bars with round ends, or square ones. */
      ends: ['round', 'square'],
    },
  },
  {
    id: 'step-indicator',
    code: 'SI',
    label: 'Step indicator (pager)',
    level: 'atom',
    // Decided after the controls whose selection language it borrows (rule pager-selection-language).
    uses: ['radio', 'tabs'],
    genes: {
      /** Round dots, square-ended dashes, one segmented bar, or "Step 2 of 4" in words. */
      style: ['dots', 'dashes', 'bar', 'numbers'],
      /**
       * How the current step stands out: stretched into a pill, grown larger, ringed,
       * a short bar under it (sub), or only its colour. With `numbers` the marker sits
       * at the left of the words (a dot, a ring, a short pill, an underline).
       */
      marker: ['stretch', 'grow', 'ring', 'sub', 'solid'],
      /** Steps already done keep the accent (fill) or fade back (current only). */
      trail: ['fill', 'current'],
      /** A "2/4" count beside the marks, or none. */
      caption: ['none', 'count'],
    },
  },
  // Added after a survey of shadcn/ui, HeroUI, Mantine, gluestack, Tamagui, React Native Paper and
  // React Native Elements: the mobile components two or more of them ship that this genome lacked.
  {
    id: 'fab',
    code: 'FB',
    label: 'Floating action button',
    level: 'atom',
    uses: [],
    genes: {
      shape: ['circle', 'squircle', 'square'],
      label: ['icon', 'extended'],
      /** Floating over the content (M3 FAB), or set in the page and the top bar like any main button (iOS). */
      place: ['float', 'inline'],
    },
  },
  { id: 'link', code: 'LK', label: 'Link', level: 'atom', uses: [], genes: { underline: ['always', 'pressed'] } },
  { id: 'rating', code: 'RT', label: 'Rating', level: 'atom', uses: [], genes: { glyph: ['star', 'heart'], empty: ['outline', 'muted'] } },
  { id: 'number-ticker', code: 'NT', label: 'Number ticker', level: 'atom', uses: [], genes: { change: ['count', 'fade'] } },
  // Added from docs/research/component-gaps.md: what Flutter (Material 3, Cupertino), Apple HIG
  // and shadcn/ui ship that a gym app, its dashboard and its docs need.
  { id: 'tooltip', code: 'TT', label: 'Tooltip', level: 'atom', uses: ['snackbar'], genes: { tone: ['inverse', 'surface'] } },
  { id: 'toggle', code: 'TG', label: 'Icon toggle', level: 'atom', uses: [], genes: { on: ['tonal', 'solid'] } },
  { id: 'breadcrumb', code: 'BC', label: 'Breadcrumb', level: 'atom', uses: ['text'], genes: { separator: ['chevron', 'slash', 'dot'] } },
  { id: 'refresh', code: 'RF', label: 'Pull to refresh', level: 'atom', uses: ['spinner'], genes: { tint: ['accent', 'muted'] } },
  { id: 'button-group', code: 'BG', label: 'Button group', level: 'molecule', uses: ['button'], genes: { join: ['spaced', 'connected'] } },
  { id: 'pagination', code: 'PG', label: 'Pagination', level: 'molecule', uses: ['tabs', 'button'], genes: { style: ['numbers', 'prev-next'] } },
  {
    id: 'time-picker',
    code: 'TM',
    label: 'Time picker',
    level: 'molecule',
    uses: ['text-field', 'chip-group', 'sheet'],
    genes: {
      /** Spinning wheels (iOS, M3 scroll fields), a typed field, or chips of the times on offer. */
      style: ['wheel', 'field', 'slots'],
      /** In the page, or in a sheet opened from a field. */
      present: ['inline', 'sheet'],
    },
  },
  {
    id: 'swipe-row',
    code: 'SR',
    label: 'Swipe actions',
    level: 'molecule',
    uses: ['list-row'],
    genes: {
      /** What a revealed action shows: its glyph and word, the glyph, or the word. */
      reveal: ['icon-label', 'icon', 'label'],
      /** Full-colour actions (iOS), or tinted ones. */
      fill: ['solid', 'tonal'],
    },
  },
  {
    id: 'combobox',
    code: 'CO',
    label: 'Combobox',
    level: 'molecule',
    uses: ['search', 'chip', 'list-row', 'sheet'],
    genes: {
      /** Matches listed under the field, or in a sheet. */
      results: ['inline', 'sheet'],
      /** Several picked: each as a chip, or a count. */
      multi: ['chips', 'count'],
    },
  },
  {
    id: 'fab-menu',
    code: 'FM',
    label: 'FAB menu',
    level: 'molecule',
    uses: ['fab', 'list-row'],
    genes: {
      /** Each action as a labelled pill (M3 FAB menu), or a small round icon with the label beside it. */
      items: ['pills', 'icons'],
    },
  },
  // Molecules: atoms put together.
  { id: 'card', code: 'CD', label: 'Card', level: 'molecule', uses: ['surface', 'text'], genes: { header: ['inline', 'stacked'] } },
  {
    id: 'list-row',
    code: 'LR',
    label: 'List row',
    level: 'molecule',
    uses: ['icon-tile', 'surface'],
    genes: {
      divider: ['inset', 'full', 'none'],
      trailing: ['chevron', 'none'],
      /** A group of rows: edge to edge (M3 lists), or a rounded card inset from the edges (iOS inset grouped). */
      group: ['plain', 'inset'],
    },
  },
  { id: 'date-tile', code: 'DT', label: 'Date tile', level: 'molecule', uses: ['surface'], genes: { layout: ['stacked', 'badge'] } },
  { id: 'section-header', code: 'SH', label: 'Section header', level: 'molecule', uses: ['text', 'button'], genes: { action: ['link', 'chevron'] } },
  {
    id: 'segmented',
    code: 'SG',
    label: 'Segmented control',
    level: 'molecule',
    uses: ['chip', 'surface', 'tabs'],
    genes: {
      /** iOS sliding thumb, M3 outlined buttons, text over an underline, or an accent-filled segment. */
      style: ['sliding', 'outlined', 'underline', 'solid'],
      /** A mark before the selected label: a check (M3), a dot, or none. */
      mark: ['none', 'check', 'dot'],
    },
  },
  { id: 'search', code: 'SB', label: 'Search field', level: 'molecule', uses: ['text-field', 'icon-tile'], genes: { shape: ['field', 'pill'], clear: ['icon', 'text'] } },
  {
    id: 'tabs',
    code: 'TS',
    label: 'In-page tabs',
    level: 'molecule',
    uses: ['text', 'badge'],
    genes: {
      /**
       * The selected tab: a full underline, a short bar under its label (sub), a dot
       * at the left of its label, a pill (accent, tinted or outlined), or (iOS only)
       * a segmented control with a sliding thumb.
       */
      indicator: ['underline', 'pill', 'sub', 'dot', 'tonal', 'outline', 'segment'],
      width: ['fill', 'hug'],
      /** A hairline baseline under the whole row, or none. */
      track: ['line', 'none'],
    },
  },
  { id: 'banner', code: 'BN', label: 'Banner', level: 'molecule', uses: ['surface', 'icon-tile', 'button'], genes: { style: ['tonal', 'bar', 'outlined'] } },
  {
    id: 'snackbar',
    code: 'SN',
    label: 'Snackbar / toast',
    level: 'molecule',
    uses: ['surface', 'button'],
    genes: {
      tone: ['inverse', 'surface'],
      action: ['text', 'button'],
      /** Where it floats in: the bottom (M3 snackbar), the top (iOS-style banner), or a bottom corner (desktop toast). */
      place: ['bottom', 'top', 'corner'],
      /** A second message while one shows: it replaces the first (M3), or waits its turn (a queue). */
      many: ['replace', 'queue'],
      /** A status glyph (check, warning) before the words, or words alone. */
      status: ['icon', 'none'],
    },
  },
  { id: 'accordion', code: 'AC', label: 'Accordion', level: 'molecule', uses: ['list-row', 'divider'], genes: { icon: ['chevron', 'plus'], open: ['one', 'many'] } },
  {
    id: 'chart',
    code: 'CA',
    label: 'Chart',
    level: 'molecule',
    // Rings and gauges cap their arcs like progress bars; grid lines follow the dividers.
    uses: ['progress', 'divider'],
    genes: {
      /** The line: a smooth curve, or straight segments between points. */
      line: ['smooth', 'straight'],
      /** A soft area under the line, or the line alone. */
      fill: ['area', 'none'],
      /** Horizontal guide lines behind the data, or none. */
      grid: ['none', 'lines'],
      /** Dots on every point, on the latest one only, or none. */
      dots: ['last', 'all', 'none'],
    },
  },
  { id: 'stat-tile', code: 'ST', label: 'Stat tile', level: 'molecule', uses: ['surface', 'text'], genes: { layout: ['stacked', 'inline'], trend: ['arrow', 'spark', 'none'] } },
  { id: 'week-strip', code: 'WS', label: 'Week strip', level: 'molecule', uses: ['surface', 'text'], genes: { today: ['fill', 'ring'], marks: ['dot', 'count'] } },
  { id: 'timeline', code: 'TL', label: 'Timeline', level: 'molecule', uses: ['text', 'divider'], genes: { rail: ['line', 'dots'], time: ['leading', 'above'] } },
  { id: 'empty-state', code: 'ES', label: 'Empty state', level: 'molecule', uses: ['icon-tile', 'button', 'text'], genes: { align: ['center', 'start'] } },
  { id: 'number-stepper', code: 'NS', label: 'Number stepper', level: 'molecule', uses: ['button', 'text'], genes: { layout: ['inline', 'split'], buttons: ['tonal', 'outline'] } },
  { id: 'otp-input', code: 'OT', label: 'Code input', level: 'molecule', uses: ['text-field'], genes: { cell: ['box', 'underline'], group: ['none', 'split'] } },
  { id: 'select', code: 'SE', label: 'Select', level: 'molecule', uses: ['text-field', 'sheet', 'list-row'], genes: { trigger: ['field', 'chip'], mark: ['check', 'radio'] } },
  { id: 'chip-group', code: 'CG', label: 'Chip group', level: 'molecule', uses: ['chip'], genes: { layout: ['wrap', 'scroll'], selected: ['fill', 'check'] } },
  // Data patterns: their state (over, nearly, met) and colours come from the theme, so they have no genes of their own.
  { id: 'meter', code: 'MT', label: 'Meter', level: 'molecule', uses: ['progress', 'text'], genes: {} },
  { id: 'breakdown', code: 'BD', label: 'Breakdown', level: 'molecule', uses: ['progress', 'text'], genes: {} },
  { id: 'filter-bar', code: 'FB', label: 'Filter bar', level: 'molecule', uses: ['chip', 'sheet'], genes: {} },
  { id: 'avatar-group', code: 'AG', label: 'Avatar group', level: 'molecule', uses: ['avatar'], genes: { overlap: ['stack', 'spaced'], overflow: ['count', 'none'] } },
  // Organisms: whole regions of a screen.
  { id: 'calendar', code: 'CL', label: 'Calendar', level: 'organism', uses: ['date-tile', 'surface', 'button'], genes: { selected: ['fill', 'ring'], weekdays: ['letter', 'short'] } },
  { id: 'action-sheet', code: 'AS', label: 'Action sheet', level: 'organism', uses: ['sheet', 'list-row', 'icon-tile'], genes: { layout: ['list', 'grid'], cancel: ['separate', 'inline'] } },
  { id: 'photo-hero', code: 'PH', label: 'Photo hero', level: 'organism', uses: ['button', 'chip', 'surface'], genes: { align: ['bottom', 'center'], scrim: ['gradient', 'band'], aspect: ['wide', 'tall'] } },
  {
    id: 'tab-bar',
    code: 'TB',
    label: 'Tab bar',
    level: 'organism',
    uses: ['icon-tile', 'button', 'tabs'],
    genes: {
      /**
       * Tinted pill behind the icon, a line under it, a dot, a line on the bar's top
       * edge, an accent disc, or (iOS only) colour with a filled icon and no shape.
       */
      indicator: ['pill', 'underline', 'dot', 'topline', 'solid', 'tint'],
      labels: ['always', 'active'],
      /** The active icon stays a line drawing, or is filled in (SF Symbols style). */
      icon: ['outline', 'fill-active'],
      /** Docked to the screen's bottom edge, or floating: an inset, rounded, raised bar over the page (iOS 26). */
      place: ['docked', 'floating'],
    },
  },
  {
    id: 'side-nav',
    code: 'NV',
    label: 'Side navigation',
    level: 'organism',
    uses: ['text', 'tabs', 'tab-bar'],
    genes: {
      /**
       * The current page: a filled pill, a tinted pill, a bar on its left edge,
       * a dot before its label, a short bar under it (sub), or only bold text.
       */
      indicator: ['pill', 'tonal', 'bar', 'dot', 'sub', 'bold'],
      /** Group titles: small capitals, a plain title, or quiet small text. */
      header: ['caps', 'title', 'muted'],
      /** A hairline down the edge between the menu and the page, or none. */
      rail: ['line', 'none'],
    },
  },
  {
    id: 'menu',
    code: 'MN',
    label: 'Menu',
    level: 'organism',
    uses: ['surface', 'list-row', 'divider', 'sheet'],
    genes: {
      /** A popover under its trigger (M3 menu, iOS pull-down, web dropdown), or a bottom sheet. */
      surface: ['popover', 'sheet'],
      /** Icons before the items, after them (iOS), or none. */
      icons: ['leading', 'trailing', 'none'],
      /** A destructive item in its own group after a divider, or only in red, last. */
      destructive: ['grouped', 'red'],
    },
  },
  {
    id: 'chat',
    code: 'CT',
    label: 'Chat',
    level: 'organism',
    uses: ['surface', 'avatar'],
    genes: {
      /** Bubbles: rounded, rounded with a tail on the speaker's side, or squared cards. */
      bubble: ['rounded', 'tail', 'square'],
      /** The member's own messages: accent filled, or tinted. */
      mine: ['tonal', 'solid'],
      /** The other side (coach, bot): a surface bubble, or plain text (as AI chat apps do). */
      theirs: ['surface', 'plain'],
      /** Who speaks: an avatar at each turn, a name over it, or nothing (one-to-one). */
      sender: ['avatar', 'name', 'none'],
    },
  },
  {
    id: 'carousel',
    code: 'CR',
    label: 'Carousel',
    level: 'organism',
    uses: ['card', 'step-indicator'],
    genes: {
      /** Pages that show part of the next one, or one full-width page at a time. */
      layout: ['peek', 'full'],
      /** The step indicator under it, or none. */
      pager: ['steps', 'none'],
    },
  },
  {
    id: 'table',
    code: 'TA',
    label: 'Data table',
    level: 'organism',
    uses: ['surface', 'divider', 'text'],
    genes: {
      /** Rows divided by lines, by alternating tone, or by space alone. */
      rows: ['lines', 'striped', 'plain'],
      /** The column titles stay on screen while rows scroll, or scroll away. */
      header: ['sticky', 'plain'],
      /**
       * When the columns do not fit (a phone): each row becomes a small card of
       * label and value pairs (stack, shadcn and most mobile admin UIs), or the
       * table keeps its columns and scrolls sideways (scroll, dense data).
       */
      narrow: ['stack', 'scroll'],
    },
  },
  {
    id: 'command',
    code: 'CM',
    label: 'Command palette',
    level: 'organism',
    uses: ['dialog', 'search', 'list-row', 'side-nav'],
    genes: {
      /** Opens near the top of the window (Spotlight, VS Code), or in its middle. */
      place: ['top', 'center'],
      /** Results under group titles (styled like the side menu's), or one list. */
      groups: ['headers', 'none'],
    },
  },
  {
    id: 'nav-rail',
    code: 'NR',
    label: 'Navigation rail',
    level: 'organism',
    uses: ['tab-bar', 'side-nav'],
    genes: {
      /** Labels under each icon, or under the current one only. */
      labels: ['always', 'active'],
      /** A floating action at its top (M3), or none. */
      action: ['none', 'fab'],
    },
  },
  {
    id: 'top-bar',
    code: 'TP',
    label: 'Top bar',
    level: 'organism',
    uses: ['icon-tile', 'text'],
    genes: {
      brand: ['logo-name', 'name'],
      /** The screen title: in the bar at the left, a large title under the bar (iOS), or centred in the bar. */
      title: ['inline', 'large', 'center'],
      /** The way back: a chevron with the word (iOS), or the arrow alone (Android). */
      back: ['label', 'icon'],
    },
  },
  { id: 'shelf', code: 'SV', label: 'Shelf', level: 'organism', uses: ['card', 'section-header'], genes: { peek: ['edge', 'inset'], card: ['wide', 'tall'] } },
  { id: 'sheet', code: 'BS', label: 'Bottom sheet', level: 'organism', uses: ['surface', 'button', 'text'], genes: { handle: ['bar', 'none'], header: ['title', 'title-close'] } },
  { id: 'dialog', code: 'DG', label: 'Dialog', level: 'organism', uses: ['surface', 'button', 'text'], genes: { actions: ['inline', 'stacked'], align: ['start', 'center'] } },
  {
    id: 'page-index',
    code: 'PX',
    label: 'Index page',
    level: 'organism',
    uses: ['side-nav', 'sheet', 'chip', 'card', 'text'],
    genes: {
      /**
       * On a phone: a menu button over the page opens the index in a sheet
       * (drawer, shadcn), the open page's group as chips with the index one tap
       * away (chips), or the index after the page (stacked).
       */
      narrow: ['drawer', 'chips', 'stacked'],
      /** "On this page": a column beside the page when there is room, folded at the top of the page, or none. */
      toc: ['aside', 'top', 'none'],
      /** On to the next page: two cards (previous, next), or plain links. */
      pager: ['cards', 'links'],
    },
  },
];

/** Components plus the behaviour genes (field controls, motion styles): everything a genome holds. */
export const GENE_GROUPS: readonly ComponentDef[] = [...COMPONENTS, ...BEHAVIOURS];

const byId = new Map(GENE_GROUPS.map((c) => [c.id, c]));
export const componentDef = (id: string): ComponentDef | undefined => byId.get(id);

/** Shapes come in families: every rounded thing in an app agrees with every other. */
const SHAPE_FAMILY: Record<string, 'square' | 'rounded' | 'pill'> = {
  square: 'square',
  rounded: 'rounded',
  squircle: 'rounded',
  pill: 'pill',
  circle: 'pill',
  // Fields and tracks: a "field" search box is a rounded rectangle.
  field: 'rounded',
};

/** Which shape families a brand's shape intent allows. */
const FAMILIES_FOR: Record<DesignIntent['shape'], readonly string[]> = {
  sharp: ['square', 'rounded'],
  soft: ['rounded', 'pill'],
  round: ['pill', 'rounded'],
};

/** Which surface fills a brand's elevation intent allows (shadow and border never mix). */
const FILLS_FOR: Record<DesignIntent['elevation'], readonly string[]> = {
  border: ['outlined', 'flat', 'tonal'],
  tone: ['tonal', 'flat'],
  shadow: ['raised', 'tonal'],
};

const CORNERS_FOR: Record<DesignIntent['shape'], readonly string[]> = {
  sharp: ['lg', 'md', 'sm'],
  soft: ['lg', 'md', 'xl'],
  round: ['lg', 'xl'],
};

/** Components filled with the accent colour, beyond the one primary button. */
const ACCENT_FILLS = (g: Genome, intent?: DesignIntent): number =>
  // The M3 navigation bar's pill is the quiet secondary container, not the accent: on Android it is not counted.
  // A pill tab bar is drawn in the soft accent tint (the M3 secondary container), so it is not counted.
  [g['icon-tile']?.fill === 'solid', g['date-tile']?.layout === 'badge', g['tab-bar']?.indicator === 'solid', g.badge?.fill === 'solid', g.tabs?.indicator === 'pill' || g.segmented?.style === 'solid', g['week-strip']?.today === 'fill', g.chat?.mine === 'solid'].filter(Boolean).length;

/**
 * How a control marks its selected item, as a family: a filled shape behind it,
 * a line beside it, or a dot. Tabs, the tab bar and segmented controls of one
 * brand speak one family (rule one-selection-language).
 */
const SELECTION_FAMILY: Readonly<Record<string, 'fill' | 'line' | 'dot'>> = {
  pill: 'fill',
  tonal: 'fill',
  outline: 'fill',
  solid: 'fill',
  sliding: 'fill',
  outlined: 'fill',
  underline: 'line',
  sub: 'line',
  topline: 'line',
  dot: 'dot',
  bar: 'line',
  // Bold text alone is a quiet mark, like a dot: it sits with either family.
  bold: 'dot',
  // The iOS segmented look fills the chosen view; the iOS tab bar's colour and filled icon is as quiet as a dot.
  segment: 'fill',
  tint: 'dot',
};

/** Text field styles that suit how a brand separates surfaces (M3: filled on tonal UIs, outlined on bordered ones). */
const FIELDS_FOR: Record<DesignIntent['elevation'], readonly string[]> = {
  border: ['outlined', 'underline'],
  tone: ['filled', 'underline'],
  shadow: ['filled', 'outlined'],
};

export type GenomeRule = {
  id: string;
  title: string;
  source: string;
  /** null when the rule holds; otherwise what is wrong. Only reads genes already chosen. */
  check: (g: Genome, intent: DesignIntent) => string | null;
};

const has = (g: Genome, id: string, gene: string) => g[id]?.[gene] !== undefined;

export const GENOME_RULES: readonly GenomeRule[] = [
  {
    id: 'shape-family',
    title: 'Buttons, chips and icon tiles share one shape family, and it fits the brand (a shape the platform itself sets, like M3 pill buttons beside rounded chips, is left out)',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => {
      const parts: readonly (readonly [string, string | undefined])[] = [
        ['button', g.button?.shape],
        ['chip', g.chip?.shape],
        ['icon-tile', g['icon-tile']?.shape],
        ['badge', g.badge?.shape],
        ['checkbox', g.checkbox?.shape === 'circle' ? undefined : g.checkbox?.shape],
        ['search', g.search?.shape],
      ];
      // The platform's own shapes mix the way the platform mixes them: M3 sets pill buttons beside 8 dp chips and boxes.
      const platformOwn = (id: string, v: string) => intent.platform !== undefined && nativeOptions(id, 'shape', intent.platform).includes(v);
      const shapes = parts.filter((p): p is readonly [string, string] => !!p[1]);
      const families = new Set(shapes.filter(([id, v]) => !platformOwn(id, v)).map(([, v]) => SHAPE_FAMILY[v]!));
      if (families.size > 1) return `mixed shapes ${[...families].join(' + ')}`;
      const family = shapes.map(([, v]) => SHAPE_FAMILY[v]!).find((f) => !FAMILIES_FOR[intent.shape].includes(f));
      return family ? `${family} shapes on a ${intent.shape} brand` : null;
    },
  },
  {
    id: 'surface-fits-elevation',
    title: 'Surfaces lift the way the brand does: borders, tone or shadow, never two at once',
    source: 'https://m3.material.io/styles/elevation/applying-elevation',
    check: (g, intent) => (has(g, 'surface', 'fill') && !FILLS_FOR[intent.elevation].includes(g.surface!.fill!) ? `${g.surface!.fill} surface on a ${intent.elevation} brand` : null),
  },
  {
    id: 'corner-fits-shape',
    title: 'Card corners follow the brand shape',
    source: 'https://m3.material.io/styles/shape/corner-radius-scale',
    check: (g, intent) => (has(g, 'surface', 'corner') && !CORNERS_FOR[intent.shape].includes(g.surface!.corner!) ? `${g.surface!.corner} corners on a ${intent.shape} brand` : null),
  },
  {
    id: 'accent-budget',
    title: 'Accent fills stay rare: one component besides the primary button, two on energetic (snappy) brands',
    source: 'https://www.refactoringui.com/ (60-30-10); Apple HIG, Color',
    check: (g, intent) => {
      const max = intent.motion === 'snappy' ? 2 : 1;
      const n = ACCENT_FILLS(g, intent);
      return n > max ? `${n} accent-filled components (at most ${max})` : null;
    },
  },
  {
    id: 'rows-need-grouping',
    title: 'Rows without dividers sit on a visible surface',
    source: 'https://www.nngroup.com/articles/gestalt-proximity/',
    check: (g) => (g['list-row']?.divider === 'none' && g.surface?.fill === 'flat' ? 'borderless rows on a flat surface' : null),
  },
  {
    id: 'quiet-labels',
    title: 'Tabs that hide inactive labels need a strong active indicator',
    source: 'https://m3.material.io/components/navigation-bar/guidelines',
    check: (g) => {
      const ind = g['tab-bar']?.indicator;
      return g['tab-bar']?.labels === 'active' && ind !== undefined && ind !== 'pill' && ind !== 'solid' ? 'hidden labels with a weak indicator' : null;
    },
  },
  {
    id: 'field-fits-elevation',
    title: 'Text fields separate the way surfaces do: outlined on bordered brands, filled on tonal ones',
    source: 'https://m3.material.io/components/text-fields/guidelines',
    check: (g, intent) => (g['text-field']?.style && !FIELDS_FOR[intent.elevation].includes(g['text-field'].style) ? `${g['text-field'].style} fields on a ${intent.elevation} brand` : null),
  },
  {
    id: 'one-selection-language',
    title: 'Segmented controls look like the chips beside them, and in-page tabs like the tab bar',
    source: 'https://developer.apple.com/design/human-interface-guidelines/segmented-controls; https://m3.material.io/components/tabs/guidelines',
    check: (g, intent) => {
      const seg = g.segmented?.style;
      if (seg === 'sliding' && g.chip?.fill === 'outline') return 'sliding segments next to outlined chips';
      if (seg === 'outlined' && g.chip?.fill === 'tonal') return 'outlined segments next to tonal chips';
      const bar = g['tab-bar']?.indicator;
      const tabs = g.tabs?.indicator;
      // Material 3 itself pairs a pill navigation bar and drawer with underlined tabs: on Android the platform wins.
      const m3 = intent.platform === 'android';
      // A dot is a quiet mark that sits with either family; fills go with fills and lines with lines.
      if (!m3 && tabs && bar && SELECTION_FAMILY[bar] !== 'dot' && SELECTION_FAMILY[tabs] !== 'dot' && SELECTION_FAMILY[tabs] !== SELECTION_FAMILY[bar]) return `${tabs} tabs under a ${bar} tab bar`;
      if (seg && tabs && seg === 'underline' && SELECTION_FAMILY[tabs] === 'fill') return `underlined segments beside ${tabs} tabs`;
      if (seg === 'solid' && tabs && tabs !== 'pill') return `accent segments beside ${tabs} tabs`;
      // Today in the week strip is marked like the selected tab: a fill goes with any but a line-marked tab bar.
      if (g['week-strip']?.today === 'fill' && bar && SELECTION_FAMILY[bar] === 'line') return `filled today under a ${bar} tab bar`;
      return null;
    },
  },
  {
    id: 'tabs-baseline',
    title: 'A full underline runs on a baseline; pills float without one',
    source: 'https://m3.material.io/components/tabs/specs',
    check: (g) => {
      const t = g.tabs;
      if (t?.indicator === 'underline' && t.track === 'none') return 'an underline with no baseline';
      return t?.track === 'line' && t.indicator && SELECTION_FAMILY[t.indicator] === 'fill' ? `${t.indicator} tabs on a baseline` : null;
    },
  },
  {
    id: 'selection-mark-shape',
    title: 'Selection marks follow the brand shape: no dots on sharp brands, no edge lines on round ones',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => {
      const dots = [g.tabs?.indicator === 'dot' && 'tabs', g['tab-bar']?.indicator === 'dot' && 'tab bar', g.segmented?.mark === 'dot' && 'segments', g['side-nav']?.indicator === 'dot' && 'side menu'].filter(Boolean);
      if (intent.shape === 'sharp' && dots.length > 0) return `dot marks (${dots.join(', ')}) on a sharp brand`;
      return intent.shape === 'round' && g['tab-bar']?.indicator === 'topline' ? 'an edge line on a round brand' : null;
    },
  },
  {
    id: 'segment-mark-fits-style',
    title: 'Only segments that look alike need a mark: a check on outlined segments, nothing on a sliding thumb or a solid fill',
    source: 'https://m3.material.io/components/segmented-buttons/guidelines',
    check: (g) => {
      const s = g.segmented;
      if (s?.mark === 'check' && s.style !== 'outlined') return `a check on ${s.style} segments`;
      return s?.mark !== undefined && s.mark !== 'none' && (s.style === 'sliding' || s.style === 'solid') ? `a ${s.mark} on ${s.style} segments` : null;
    },
  },
  {
    id: 'tab-bar-filled-icon',
    title: 'A filled active icon needs a clear background: not on a tinted pill or an accent disc (except Android’s own M3 navigation bar, whose quiet pill holds a filled icon)',
    source: 'https://developer.apple.com/design/human-interface-guidelines/tab-bars; https://m3.material.io/components/navigation-bar/specs',
    check: (g, intent) => {
      const b = g['tab-bar'];
      const m3 = intent.platform === 'android' && b?.indicator === 'pill';
      return b?.icon === 'fill-active' && !m3 && (b.indicator === 'pill' || b.indicator === 'solid') ? `filled icon on a ${b.indicator}` : null;
    },
  },
  {
    id: 'tint-needs-filled-icon',
    title: 'A tab bar that marks the tab by colour also fills its icon, so colour is never the only sign',
    source: 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html',
    check: (g) => (g['tab-bar']?.indicator === 'tint' && g['tab-bar']?.icon !== undefined && g['tab-bar'].icon !== 'fill-active' ? 'colour alone marks the tab' : null),
  },
  {
    id: 'side-nav-headers',
    title: 'Menu group titles look like the section labels: small capitals with capitals, titles with titles',
    source: 'https://developer.apple.com/design/human-interface-guidelines/consistency',
    check: (g) => {
      const h = g['side-nav']?.header;
      const label = g.text?.label;
      if (!h || !label || h === 'muted') return null;
      return h !== label ? `${h} menu groups beside ${label} section labels` : null;
    },
  },
  {
    id: 'side-nav-rail',
    title: 'A side menu is set apart the way surfaces are: a line on bordered and tonal brands, space on raised ones',
    source: 'https://m3.material.io/styles/elevation/applying-elevation',
    check: (g, intent) => (g['side-nav']?.rail === 'line' && intent.elevation === 'shadow' ? 'a rail line on a raised brand' : null),
  },
  {
    id: 'side-nav-current-unlike-title',
    title: 'In a side menu the current page never looks like a group title: bold alone marks it only under small-capital titles',
    source: 'https://www.nngroup.com/articles/visual-hierarchy-ux-definition/; https://m3.material.io/components/navigation-drawer/guidelines',
    check: (g) => {
      const n = g['side-nav'];
      // Bold text is what a title is: under a bold headline title, or a quiet one, nothing tells the two apart.
      return n?.indicator === 'bold' && n.header !== undefined && n.header !== 'caps' ? `bold current page under ${n.header} group titles` : null;
    },
  },
  {
    id: 'nav-levels-distinct',
    title: 'Two levels of navigation mark the current page in different ways: a filled top level, a line or dot in the side menu (or the reverse)',
    source: 'https://m3.material.io/components/navigation-drawer/guidelines; https://m3.material.io/components/tabs/guidelines',
    check: (g) => {
      // The header's links wear the tabs' mark (site and AppNav top bars); the side menu is the level under it.
      const side = g['side-nav']?.indicator;
      const top = g.tabs?.indicator;
      if (!side || !top || SELECTION_FAMILY[side] === 'dot' || SELECTION_FAMILY[top] === 'dot') return null;
      return SELECTION_FAMILY[side] === SELECTION_FAMILY[top] ? `${side} side menu under ${top} top-level links: both ${SELECTION_FAMILY[side] === 'fill' ? 'filled' : 'lined'}` : null;
    },
  },
  {
    id: 'one-track',
    title: 'Sliders and progress bars share one track weight',
    source: 'https://m3.material.io/components/sliders/specs; https://m3.material.io/components/progress-indicators/specs',
    check: (g) => (g.slider?.track && g.progress?.track && g.slider.track !== g.progress.track ? `${g.slider.track} slider, ${g.progress.track} progress` : null),
  },
  {
    id: 'check-not-radio',
    title: 'A round checkbox shows a check mark, so it never reads as a radio',
    source: 'https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/',
    check: (g) => (g.checkbox?.shape === 'circle' && g.checkbox.mark !== undefined && g.checkbox.mark !== 'check' ? 'filled round checkbox' : g.checkbox?.shape === 'circle' && g.radio?.style === 'dot' ? 'round checkbox beside dot radios' : null),
  },
  {
    id: 'people-not-icons',
    title: 'Avatars are round unless the icon tiles share their shape',
    source: 'https://developer.apple.com/design/human-interface-guidelines/images; https://m3.material.io/styles/shape/overview-principles',
    check: (g) => {
      const a = g.avatar?.shape;
      if (!a || a === 'circle') return null;
      return a === g['icon-tile']?.shape ? null : `${a} avatars beside ${g['icon-tile']?.shape} icon tiles`;
    },
  },
  {
    id: 'disclosure-vs-navigation',
    title: 'Expanding rows look different from rows that navigate: chevron rows mean plus/minus accordions',
    source: 'https://www.nngroup.com/articles/accordion-icons/',
    check: (g) => (g['list-row']?.trailing === 'chevron' && g.accordion?.icon === 'chevron' ? 'chevron accordions among chevron rows' : null),
  },
  {
    id: 'floating-message-separates',
    title: 'A snackbar on a flat or tonal page is inverse, so it reads as above the page',
    source: 'https://m3.material.io/components/snackbar/specs',
    check: (g) => (g.snackbar?.tone === 'surface' && (g.surface?.fill === 'flat' || g.surface?.fill === 'tonal') ? 'surface snackbar on a page without shadows or borders' : null),
  },
  {
    id: 'dismissible-sheet',
    title: 'A sheet without a grabber has a close button',
    source: 'https://developer.apple.com/design/human-interface-guidelines/sheets',
    check: (g) => (g.sheet?.handle === 'none' && g.sheet.header !== undefined && g.sheet.header !== 'title-close' ? 'sheet with no grabber and no close' : null),
  },
  {
    id: 'spacing-dividers-need-surface',
    title: 'Dividers made of space need a visible surface to group against',
    source: 'https://www.nngroup.com/articles/gestalt-proximity/',
    check: (g) => (g.divider?.style === 'space' && g.surface?.fill === 'flat' ? 'space dividers on a flat surface' : null),
  },
  {
    id: 'calm-motion-indicators',
    title: 'Still brands show a steady ring, not bouncing dots',
    source: 'https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (g, intent) => (intent.motion === 'still' && g.spinner?.style === 'dots' ? 'dots spinner on a still brand' : null),
  },
  {
    id: 'one-progress-language',
    title: 'Step indicators and progress bars agree: a bar of steps only where progress bars are thin',
    source: 'https://m3.material.io/components/progress-indicators/guidelines',
    check: (g) => (g['step-indicator']?.style === 'bar' && g.progress?.track === 'thick' ? 'step bar beside thick progress bars' : null),
  },
  {
    id: 'shelf-shows-more',
    title: 'A shelf always shows part of the next card, so it reads as scrollable; tall cards need the edge peek',
    source: 'https://www.nngroup.com/articles/mobile-carousels/',
    check: (g) => (g.shelf?.card === 'tall' && g.shelf.peek === 'inset' ? 'tall shelf cards with an inset peek' : null),
  },
  {
    id: 'timeline-continuity',
    title: 'Without line dividers, timeline entries are joined by a line (continuity)',
    source: 'https://www.nngroup.com/articles/principle-closure/',
    check: (g) => (g.divider?.style === 'space' && g.timeline?.rail === 'dots' ? 'dotted timeline among space dividers' : null),
  },
  {
    id: 'dense-numbers-inline',
    title: 'Compact brands put a stat beside its label; airy brands stack it',
    source: 'https://www.nngroup.com/articles/dashboards-preattentive/',
    check: (g, intent) =>
      g['stat-tile']?.layout === 'inline' && intent.density === 'airy' ? 'inline stat tiles on an airy brand' : g['stat-tile']?.layout === 'stacked' && g['stat-tile'].trend === 'spark' && intent.density === 'compact' ? 'sparklines under stacked stats on a compact brand' : null,
  },
  {
    id: 'calm-motion-steps',
    title: 'Still brands count steps in words, not animated dots',
    source: 'https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (g, intent) => (intent.motion === 'still' && g['step-indicator']?.style === 'dots' ? 'animated step dots on a still brand' : null),
  },
  {
    id: 'pager-shape',
    title: 'Pager marks follow the brand shape: no round dots on sharp brands, no square dashes on round ones',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => {
      const s = g['step-indicator']?.style;
      if (s === 'dots' && intent.shape === 'sharp') return 'round dots on a sharp brand';
      if (s === 'dashes' && intent.shape === 'round') return 'square dashes on a round brand';
      const m = g['step-indicator']?.marker;
      return (m === 'ring' || m === 'grow') && intent.shape === 'sharp' ? `${m} marker on a sharp brand` : null;
    },
  },
  {
    id: 'pager-marker-fits-style',
    title: 'The current step always stands out: a bar marks it by length or a bar beneath (never a ring), and a dot row never marks it by colour alone among filled steps',
    source: 'https://m3.material.io/components/progress-indicators/guidelines',
    check: (g) => {
      const p = g['step-indicator'];
      if (p?.style === 'bar' && p.marker === 'ring') return 'ringed segment';
      if (p?.style === 'bar' && p.trail === 'current') return 'a bar that forgets the steps done';
      // Same colour, same size as the steps done: the current one disappears among them.
      return (p?.style === 'dots' || p?.style === 'dashes') && p.marker === 'solid' && p.trail === 'fill' ? 'current step lost among the done ones' : null;
    },
  },
  {
    id: 'pager-still-steady',
    title: 'Still brands never stretch or grow the current step: only colour, a ring or a bar beneath moves',
    source: 'https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (g, intent) => {
      const m = g['step-indicator']?.marker;
      return intent.motion === 'still' && (m === 'stretch' || m === 'grow') ? `${m} marker on a still brand` : null;
    },
  },
  {
    id: 'pager-selection-language',
    title: 'One selection language: the pager marks its step the way tabs and radios mark theirs',
    source: 'https://developer.apple.com/design/human-interface-guidelines/consistency',
    check: (g) => {
      const m = g['step-indicator']?.marker;
      if (m === 'sub' && g.tabs?.indicator !== undefined && SELECTION_FAMILY[g.tabs.indicator] !== 'line') return `underlined step beside ${g.tabs.indicator} tabs`;
      return m === 'ring' && g.radio?.style !== undefined && g.radio.style !== 'ring' ? `ringed step beside ${g.radio.style} radios` : null;
    },
  },
  {
    id: 'pager-no-double-count',
    title: 'Say the count once: words already count, and a solid dot row needs it least',
    source: 'https://www.nngroup.com/articles/progress-indicators/',
    check: (g, intent) => {
      const p = g['step-indicator'];
      if (p?.caption === 'count' && p.style === 'numbers') return 'a count beside words that count';
      return p?.caption === 'count' && intent.density === 'airy' ? 'a count on an airy brand' : null;
    },
  },
  {
    id: 'centered-hero-band',
    title: 'Centred hero text sits on a band, not a fading gradient',
    source: 'https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell',
    check: (g) => (g['photo-hero']?.align === 'center' && g['photo-hero']?.scrim !== undefined && g['photo-hero'].scrim !== 'band' ? 'centred text over a gradient' : null),
  },
  {
    id: 'toast-enters-from-its-edge',
    title: 'A message slides in from its own edge: a message at the top never rises from below',
    source: 'https://m3.material.io/styles/motion/transitions/transition-patterns; https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (g) => (g.snackbar?.place === 'top' && g.motion?.overlay === 'rise' ? 'a top message that rises from below' : null),
  },
  {
    id: 'toast-queue-needs-time',
    title: 'Queued messages carry no buttons: a second message waits only as long as the first lasts',
    source: 'https://m3.material.io/components/snackbar/guidelines',
    check: (g) => (g.snackbar?.many === 'queue' && g.snackbar.action === 'button' ? 'queued messages with action buttons' : null),
  },
  {
    id: 'inset-groups-need-tone',
    title: 'Inset groups float on a page of a different tone: never on flat surfaces',
    source: 'https://developer.apple.com/design/human-interface-guidelines/lists-and-tables',
    check: (g) => (g['list-row']?.group === 'inset' && g.surface?.fill === 'flat' ? 'inset groups on a flat surface' : null),
  },
  {
    id: 'inset-groups-inset-dividers',
    title: 'Rows in an inset group are divided under their text, not edge to edge',
    source: 'https://developer.apple.com/design/human-interface-guidelines/lists-and-tables',
    check: (g) => (g['list-row']?.group === 'inset' && g['list-row'].divider === 'full' ? 'full dividers inside an inset group' : null),
  },
  {
    id: 'unit-fits-field',
    title: 'A unit outside the field needs a box to sit beside: not after an underline',
    source: 'https://m3.material.io/components/text-fields/guidelines',
    check: (g) => (g['text-field']?.unit === 'outside' && g['text-field'].style === 'underline' ? 'a unit after an underline field' : null),
  },
  {
    id: 'skeleton-still',
    title: 'Still brands hold placeholders still instead of pulsing them',
    source: 'https://developer.apple.com/design/human-interface-guidelines/motion',
    check: (g, intent) => (intent.motion === 'still' && g.skeleton?.shimmer === 'pulse' ? 'pulsing placeholders on a still brand' : null),
  },
  {
    id: 'skeleton-ends-agree',
    title: 'Placeholder bars end the way progress bars do',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g) => (g.skeleton?.ends && g.progress?.ends && g.skeleton.ends !== g.progress.ends ? `${g.skeleton.ends} placeholders beside ${g.progress.ends} progress bars` : null),
  },
  {
    id: 'chart-line-fits-shape',
    title: 'Sharp brands draw straight lines between points; curves belong to soft and round ones',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => (intent.shape === 'sharp' && g.chart?.line === 'smooth' ? 'a smooth curve on a sharp brand' : null),
  },
  {
    id: 'chart-grid-fits-divider',
    title: 'Grid lines only where the brand draws lines: never among dividers made of space',
    source: 'https://www.nngroup.com/articles/gestalt-proximity/',
    check: (g) => (g.chart?.grid === 'lines' && g.divider?.style === 'space' ? 'grid lines among space dividers' : null),
  },
  {
    id: 'chart-ink-budget',
    title: 'Keep the ink on the data: grid lines, an area and a dot on every point never all at once',
    source: 'https://www.edwardtufte.com/ (data-ink ratio)',
    check: (g) => (g.chart?.grid === 'lines' && g.chart.fill === 'area' && g.chart.dots === 'all' ? 'grid, area and every dot together' : null),
  },
  {
    id: 'menu-sheet-leads-with-icons',
    title: 'A menu in a sheet lists its icons first, like an action sheet; trailing icons belong to popover menus',
    source: 'https://developer.apple.com/design/human-interface-guidelines/menus; https://m3.material.io/components/menus/specs',
    check: (g) => (g.menu?.surface === 'sheet' && g.menu.icons === 'trailing' ? 'trailing icons in a sheet menu' : null),
  },
  {
    id: 'menu-popover-lifts',
    title: 'A popover menu lifts off the page: never on flat, unlined surfaces',
    source: 'https://m3.material.io/styles/elevation/applying-elevation',
    check: (g) => (g.menu?.surface === 'popover' && g.surface?.fill === 'flat' ? 'a popover menu on a flat surface' : null),
  },
  {
    id: 'typed-time-inline',
    title: 'A typed time is typed in place: no sheet just to hold a field',
    source: 'https://m3.material.io/components/time-pickers/guidelines',
    check: (g) => (g['time-picker']?.style === 'field' && g['time-picker'].present === 'sheet' ? 'a sheet holding one time field' : null),
  },
  {
    id: 'bubble-shape-family',
    title: 'Chat bubbles keep the brand shape: no squared bubbles on round brands, no tails on sharp ones',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => {
      const b = g.chat?.bubble;
      if (b === 'square' && intent.shape === 'round') return 'squared bubbles on a round brand';
      return b === 'tail' && intent.shape === 'sharp' ? 'tailed bubbles on a sharp brand' : null;
    },
  },
  {
    id: 'chat-plain-needs-sender',
    title: 'Plain replies without a bubble need an avatar or name, so turns stay apart',
    source: 'https://www.nngroup.com/articles/gestalt-proximity/',
    check: (g) => (g.chat?.theirs === 'plain' && g.chat.sender === 'none' ? 'plain replies with no sender' : null),
  },
  {
    id: 'carousel-full-needs-pager',
    title: 'One page at a time needs a pager, or nothing says there is more',
    source: 'https://www.nngroup.com/articles/mobile-carousels/',
    check: (g) => (g.carousel?.layout === 'full' && g.carousel.pager === 'none' ? 'full pages with no pager' : null),
  },
  {
    id: 'tooltip-tone-agrees',
    title: 'Tooltips and messages float the same way: one tone for floating text',
    source: 'https://m3.material.io/components/tooltips/specs',
    check: (g) => (g.tooltip?.tone && g.snackbar?.tone && g.tooltip.tone !== g.snackbar.tone ? `${g.tooltip.tone} tooltips beside ${g.snackbar.tone} messages` : null),
  },
  {
    id: 'table-stripes-dense',
    title: 'Stripes are for dense tables: airy brands divide rows with lines or space',
    source: 'https://www.nngroup.com/articles/zebra-striping-tables/',
    check: (g, intent) => (g.table?.rows === 'striped' && intent.density === 'airy' ? 'striped rows on an airy brand' : null),
  },
  {
    id: 'table-lines-fit-divider',
    title: 'Table rows are divided like the rest of the app: no row lines among dividers made of space',
    source: 'https://www.nngroup.com/articles/gestalt-proximity/',
    check: (g) => (g.table?.rows === 'lines' && g.divider?.style === 'space' ? 'row lines among space dividers' : null),
  },
  {
    id: 'separator-fits-shape',
    title: 'Breadcrumb dots only on brands that use round marks: never on sharp ones',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => (g.breadcrumb?.separator === 'dot' && intent.shape === 'sharp' ? 'dot separators on a sharp brand' : null),
  },
  {
    id: 'rail-labels-like-tab-bar',
    title: 'The rail labels its icons the way the tab bar does: one navigation language at every width',
    source: 'https://m3.material.io/components/navigation-rail/guidelines',
    check: (g) => (g['nav-rail']?.labels && g['tab-bar']?.labels && g['nav-rail'].labels !== g['tab-bar'].labels ? `${g['nav-rail'].labels} rail labels beside ${g['tab-bar'].labels} tab bar labels` : null),
  },
  {
    id: 'connected-group-fits-shape',
    title: 'Connected button groups square their inner corners: only on brands whose buttons are not pills',
    source: 'https://m3.material.io/components/button-groups/guidelines',
    check: (g) => (g['button-group']?.join === 'connected' && g.button?.shape === 'pill' ? 'a connected group of pill buttons' : null),
  },
  ...BEHAVIOUR_RULES,
  ...PLATFORM_GENOME_RULES,
];

export const checkGenome = (g: Genome, intent: DesignIntent): string[] => {
  const out: string[] = [];
  for (const def of GENE_GROUPS) {
    for (const [gene, options] of Object.entries(def.genes)) {
      const v = g[def.id]?.[gene];
      if (v === undefined) out.push(`${def.id}.${gene} missing`);
      else if (!options.includes(v)) out.push(`${def.id}.${gene} = ${v} is not an option`);
    }
  }
  for (const rule of GENOME_RULES) {
    const m = rule.check(g, intent);
    if (m) out.push(`${rule.id}: ${m}`);
  }
  return out;
};

/** Atoms before the components that use them, so each choice can see its children. */
const ORDER: readonly ComponentDef[] = (() => {
  const done = new Set<string>();
  const out: ComponentDef[] = [];
  const visit = (c: ComponentDef) => {
    if (done.has(c.id)) return;
    done.add(c.id);
    c.uses.forEach((u) => visit(byId.get(u)!));
    out.push(c);
  };
  GENE_GROUPS.forEach(visit);
  return out;
})();

/**
 * Picks every gene, atoms first. Each option is tried against the rules with the
 * genes chosen so far; `random` null means "take the first allowed option", which
 * gives the brand's default genome.
 */
export const sampleGenome = (intent: DesignIntent, random: (() => number) | null, prefer = false): Genome => {
  // Rules link components chosen at different times (in-page tabs and the tab bar), so a
  // greedy pass can paint itself into a corner. Restart with seeded draws until it holds:
  // still deterministic, and every genome that comes out keeps every rule.
  const first = sampleOnce(intent, random, prefer);
  if (checkGenome(first, intent).length === 0) return first;
  for (let attempt = 1; attempt <= MAX_RESTARTS; attempt += 1) {
    const draw = seeded(attempt * RESTART_SEED + (random ? Math.floor(random() * RESTART_SEED) : 0));
    const g = sampleOnce(intent, draw, random === null || prefer);
    if (checkGenome(g, intent).length === 0) return g;
  }
  return first;
};

const MAX_RESTARTS = 200;
/** Redraws after which a rule broken on every one of them counts as broken by the stored genes. */
const STUCK_AFTER = 8;
/** The ids of the rules a check broke. */
const brokenRules = (issues: readonly string[]): Set<string> => new Set(issues.map((m) => m.split(':')[0]!));
const RESTART_SEED = 7919;

const UINT32 = 4294967296;
/** The draws for one gene: the genome's base seed mixed with the gene's own name. */
const geneDraw = (base: number, component: string, gene: string) => seeded((base ^ hashString(`${component}.${gene}`)) >>> 0);

/** mulberry32: a tiny seeded generator, so restarts are reproducible. */
const seeded = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Brand fit: for a gene, the option this brand's intents point at. The default
 * genome tries it first (the rules still decide), so a sharp, dense, bordered
 * brand gets square checkboxes, inside labels and outlined banners while a
 * round, airy, soft one gets pills, round checks and centred empty states.
 * Shuffles ignore it and explore every allowed option.
 */
const byShape = (sharp: string, soft: string, round: string) => (i: DesignIntent) => ({ sharp, soft, round })[i.shape];
const byDensity = (compact: string, regular: string, airy: string) => (i: DesignIntent) => ({ compact, regular, airy })[i.density];
const byElevation = (border: string, tone: string, shadow: string) => (i: DesignIntent) => ({ border, tone, shadow })[i.elevation];
const byMotion = (snappy: string, gentle: string, still: string) => (i: DesignIntent) => ({ snappy, gentle, still })[i.motion];

export const BRAND_FIT: Readonly<Record<string, Readonly<Record<string, (i: DesignIntent) => string>>>> = {
  surface: { fill: byElevation('outlined', 'tonal', 'raised'), corner: byShape('md', 'lg', 'xl') },
  button: { shape: byShape('square', 'rounded', 'pill'), icon: byMotion('leading', 'leading', 'none') },
  'icon-tile': { shape: byShape('square', 'squircle', 'circle'), fill: byElevation('outline', 'soft', 'soft') },
  chip: { shape: byShape('square', 'rounded', 'pill'), fill: byElevation('outline', 'tonal', 'tonal') },
  text: { label: byShape('caps', 'title', 'title') },
  switch: { track: byShape('rounded', 'pill', 'pill'), thumb: byMotion('icon', 'plain', 'plain') },
  checkbox: { shape: byShape('square', 'rounded', 'circle'), mark: byDensity('fill', 'check', 'check') },
  radio: { style: byShape('ring', 'dot', 'ring') },
  slider: { track: byDensity('thin', 'thin', 'thick'), thumb: byShape('bar', 'round', 'round') },
  progress: { track: byDensity('thin', 'thin', 'thick'), ends: byShape('square', 'round', 'round') },
  spinner: { style: byMotion('dots', 'ring', 'ring') },
  'text-field': { style: byElevation('outlined', 'filled', 'filled'), label: byDensity('inside', 'above', 'above'), unit: byDensity('inside', 'inside', 'outside') },
  badge: { fill: byMotion('solid', 'soft', 'soft'), shape: byShape('square', 'rounded', 'pill') },
  avatar: { shape: byShape('square', 'circle', 'circle'), fallback: byDensity('initials', 'initials', 'icon') },
  divider: { style: byDensity('hairline', 'inset', 'space') },
  // Quiet by default: thin and muted; an energetic brand colours the thumb, a bordered one shows the track, sharp corners stay square.
  scrollbar: { width: byDensity('thin', 'thin', 'auto'), thumb: byMotion('accent', 'muted', 'muted'), track: byElevation('tinted', 'none', 'none'), shape: byShape('square', 'round', 'round') },
  'step-indicator': {
    style: (i) => (i.motion === 'still' ? 'numbers' : i.shape === 'sharp' ? 'dashes' : i.motion === 'snappy' ? 'dots' : 'bar'),
    marker: (i) => (i.motion === 'still' ? 'solid' : i.shape === 'round' ? 'grow' : i.shape === 'sharp' && i.motion === 'gentle' ? 'sub' : 'stretch'),
    // A bar (gentle soft and round brands) always keeps the steps done.
    trail: (i) => (i.density === 'airy' && (i.motion !== 'gentle' || i.shape === 'sharp') ? 'current' : 'fill'),
    caption: byDensity('count', 'none', 'none'),
  },
  'stat-tile': { layout: byDensity('inline', 'stacked', 'stacked'), trend: byDensity('spark', 'arrow', 'none') },
  'week-strip': { today: byShape('ring', 'fill', 'fill'), marks: byDensity('count', 'dot', 'dot') },
  timeline: { rail: byShape('line', 'line', 'dots'), time: byDensity('leading', 'leading', 'above') },
  shelf: { peek: byDensity('inset', 'edge', 'edge'), card: byShape('wide', 'wide', 'tall') },
  'list-row': { divider: byDensity('full', 'inset', 'none'), trailing: byDensity('chevron', 'chevron', 'none'), group: byElevation('plain', 'inset', 'inset') },
  segmented: { style: byElevation('outlined', 'underline', 'sliding'), mark: byElevation('check', 'none', 'none') },
  search: { shape: byShape('field', 'field', 'pill'), clear: byMotion('icon', 'icon', 'text') },
  tabs: {
    // Agrees with the tab bar's preference (one selection language): pills with pills, lines with lines.
    indicator: byMotion('pill', 'underline', 'sub'),
    width: byDensity('hug', 'fill', 'fill'),
    track: byMotion('none', 'line', 'none'),
  },
  banner: { style: byElevation('outlined', 'tonal', 'bar') },
  snackbar: {
    tone: byElevation('surface', 'inverse', 'surface'),
    action: byShape('text', 'text', 'button'),
    place: () => 'bottom',
    many: byMotion('queue', 'replace', 'replace'),
    status: byDensity('icon', 'icon', 'none'),
  },
  skeleton: { shimmer: byMotion('pulse', 'pulse', 'still'), ends: byShape('square', 'round', 'round') },
  chart: { line: byShape('straight', 'smooth', 'smooth'), fill: byElevation('none', 'area', 'area'), grid: byDensity('lines', 'none', 'none'), dots: byDensity('none', 'last', 'last') },
  accordion: { icon: byShape('plus', 'chevron', 'chevron'), open: byDensity('many', 'one', 'one') },
  'empty-state': { align: byDensity('start', 'center', 'center') },
  sheet: { handle: byShape('none', 'bar', 'bar'), header: byShape('title-close', 'title', 'title') },
  dialog: { actions: byDensity('inline', 'inline', 'stacked'), align: byShape('start', 'start', 'center') },
  'side-nav': {
    indicator: (i) => (i.elevation === 'border' ? 'bar' : i.elevation === 'shadow' ? 'pill' : i.motion === 'still' ? 'bold' : 'tonal'),
    header: byShape('caps', 'title', 'muted'),
    rail: byElevation('line', 'line', 'none'),
  },
  'tab-bar': {
    indicator: (i) => (i.motion === 'snappy' ? 'pill' : i.motion === 'gentle' ? 'underline' : i.shape === 'sharp' ? 'topline' : 'dot'),
    labels: byDensity('active', 'always', 'always'),
    icon: (i) => (i.motion === 'gentle' && i.shape !== 'sharp' ? 'fill-active' : 'outline'),
    // A raised, rounded brand floats its bar; a flat or square one keeps it docked.
    place: (i) => (i.elevation === 'shadow' && i.shape !== 'sharp' ? 'floating' : 'docked'),
  },
  'photo-hero': { align: byShape('bottom', 'bottom', 'center'), scrim: byShape('gradient', 'gradient', 'band'), aspect: byDensity('wide', 'wide', 'tall') },
  tooltip: { tone: byElevation('surface', 'inverse', 'surface') },
  toggle: { on: byMotion('solid', 'tonal', 'tonal') },
  breadcrumb: { separator: byShape('slash', 'chevron', 'dot') },
  refresh: { tint: byMotion('accent', 'accent', 'muted') },
  'button-group': { join: byShape('connected', 'spaced', 'spaced') },
  pagination: { style: byDensity('numbers', 'numbers', 'prev-next') },
  'time-picker': { style: byDensity('field', 'wheel', 'slots'), present: byDensity('inline', 'sheet', 'sheet') },
  'swipe-row': { reveal: byDensity('icon', 'icon-label', 'icon-label'), fill: byElevation('tonal', 'solid', 'solid') },
  combobox: { results: byDensity('inline', 'inline', 'sheet'), multi: byDensity('count', 'chips', 'chips') },
  'fab-menu': { items: byShape('icons', 'pills', 'pills') },
  menu: { surface: byDensity('popover', 'popover', 'sheet'), icons: byDensity('none', 'leading', 'leading'), destructive: byElevation('red', 'grouped', 'grouped') },
  chat: { bubble: byShape('square', 'tail', 'rounded'), mine: byMotion('solid', 'tonal', 'tonal'), theirs: byDensity('plain', 'surface', 'surface'), sender: byDensity('name', 'avatar', 'avatar') },
  carousel: { layout: byShape('full', 'peek', 'peek'), pager: byDensity('steps', 'none', 'steps') },
  table: { rows: byDensity('striped', 'lines', 'plain'), header: byDensity('sticky', 'sticky', 'plain'), narrow: byDensity('scroll', 'stack', 'stack') },
  command: { place: byDensity('top', 'top', 'center'), groups: byDensity('headers', 'headers', 'none') },
  'page-index': { narrow: byDensity('chips', 'drawer', 'drawer'), toc: byDensity('aside', 'aside', 'top'), pager: byElevation('links', 'cards', 'cards') },
  'nav-rail': { labels: byDensity('active', 'always', 'always'), action: byMotion('fab', 'none', 'none') },
  ...BEHAVIOUR_FIT,
};

/** How often a brand-fit restart keeps the preferred option when it is allowed. */
const FIT_KEEP = 0.75;

/**
 * One greedy pass, atoms first. `random` null: the brand-fit option when the rules
 * allow it, else the first allowed. `prefer` with a random: mostly the brand-fit
 * option (used when the default needs a restart). Neither: uniform (a shuffle).
 */
const sampleOnce = (intent: DesignIntent, random: (() => number) | null, prefer = false): Genome => {
  const g: Genome = {};
  // One draw stream per gene, keyed by its name: adding a component to the library
  // never reshuffles the genes an existing brand already has.
  const base = random ? Math.floor(random() * UINT32) : 0;
  for (const def of ORDER) {
    g[def.id] = {};
    for (const [gene, options] of Object.entries(def.genes)) {
      const draw = random ? geneDraw(base, def.id, gene) : null;
      const allowed = options.filter((o) => {
        g[def.id]![gene] = o;
        return GENOME_RULES.every((r) => r.check(g, intent) === null);
      });
      const pool = allowed.length > 0 ? allowed : options;
      const want = BRAND_FIT[def.id]?.[gene]?.(intent);
      const fits = want !== undefined && pool.includes(want);
      g[def.id]![gene] = !draw
        ? fits ? want : pool[0]!
        : prefer && fits && draw() < FIT_KEEP
          ? want
          : pool[Math.floor(draw() * pool.length)]!;
    }
  }
  return g;
};

/**
 * Fills in genes a stored genome lacks (an app saved before a component existed),
 * keeping every gene it has. New genes take the first option the rules allow.
 */
export const completeGenome = (stored: Genome | undefined, intent: DesignIntent): Genome => {
  if (!stored) return defaultGenome(intent);
  const fill = (random: (() => number) | null): Genome => {
    const g: Genome = {};
    const base = random ? Math.floor(random() * UINT32) : 0;
    for (const def of ORDER) {
      g[def.id] = { ...(stored[def.id] ?? {}) };
      for (const [gene, options] of Object.entries(def.genes)) {
        if (stored[def.id]?.[gene] !== undefined) continue;
        const allowed = options.filter((o) => {
          g[def.id]![gene] = o;
          return GENOME_RULES.every((r) => r.check(g, intent) === null);
        });
        const pool = allowed.length > 0 ? allowed : options;
        g[def.id]![gene] = random ? pool[Math.floor(geneDraw(base, def.id, gene)() * pool.length)]! : pool[0]!;
      }
    }
    return g;
  };
  const first = fill(null);
  let always = brokenRules(checkGenome(first, intent));
  if (always.size === 0) return first;
  // A rule that breaks on every redraw is broken by the stored genes, which a
  // redraw never touches: stop early and let the caller (canaliseGenome) regrow
  // those components instead of burning every restart.
  for (let attempt = 1; attempt <= MAX_RESTARTS; attempt += 1) {
    const g = fill(seeded(attempt * RESTART_SEED));
    const broken = brokenRules(checkGenome(g, intent));
    if (broken.size === 0) return g;
    always = new Set([...always].filter((id) => broken.has(id)));
    if (attempt >= STUCK_AFTER && always.size > 0) break;
  }
  return first;
};

/**
 * Canalisation: when the design intents change under a genome ("no borders"),
 * development pulls it back to a valid form instead of failing. Genes that
 * still fit are kept; components whose brand-fit option moved are regrown
 * first, then any other component, one at a time, until every rule holds.
 */
export const canaliseGenome = (stored: Genome, intent: DesignIntent): Genome => {
  const whole = completeGenome(stored, intent);
  if (checkGenome(whole, intent).length === 0) return whole;
  const moved = ORDER.filter((def) => Object.entries(BRAND_FIT[def.id] ?? {}).some(([gene, fit]) => stored[def.id]?.[gene] !== undefined && stored[def.id]![gene] !== fit(intent)));
  const kept: Genome = { ...stored };
  for (const def of [...moved, ...ORDER.filter((d) => !moved.includes(d))]) {
    delete kept[def.id];
    const g = completeGenome(kept, intent);
    if (checkGenome(g, intent).length === 0) return g;
  }
  return defaultGenome(intent);
};

/** The genome an app without one gets: the first option the rules allow. */
export const defaultGenome = (intent: DesignIntent): Genome => sampleGenome(intent, null);

/**
 * A gym's own genome, like a person's: mostly what its design intents call for
 * (brand fit, kept three times in four), the rest drawn from its seed. Two gyms
 * with the same intents no longer share every component, and every gene still
 * keeps every link rule. Same seed, same genome.
 */
export const developGenome = (intent: DesignIntent, random: () => number): Genome => sampleGenome(intent, random, true);

/**
 * A component's code: its prefix, one letter per gene (the option's index), and a
 * short hash over its own genes plus the codes of everything it uses. Change a
 * button and every hero, sheet and tab bar built on it gets a new code.
 */
export const componentCode = (g: Genome, id: string, seen = new Map<string, string>()): string => {
  const cached = seen.get(id);
  if (cached) return cached;
  const def = byId.get(id);
  if (!def) return '??';
  const own = Object.entries(def.genes)
    .map(([gene, options]) => String.fromCharCode(97 + Math.max(0, options.indexOf(g[id]?.[gene] ?? ''))))
    .join('');
  const children = def.uses.map((u) => componentCode(g, u, seen));
  const code = children.length === 0 ? `${def.code}-${own}` : `${def.code}-${own}.${(hashString(`${own}|${children.join('|')}`) % 1296).toString(36).padStart(2, '0')}`;
  seen.set(id, code);
  return code;
};

/** One code for the whole genome, for comparing two apps at a glance. */
export const genomeCode = (g: Genome): string => {
  const seen = new Map<string, string>();
  return (hashString(GENE_GROUPS.map((c) => componentCode(g, c.id, seen)).join(' ')) >>> 0).toString(36).slice(0, 6);
};

/**
 * A brand's genome for one platform. Starts from the brand's own genome and
 * changes only what the platform asks for: each gene, atoms first, takes the
 * first option the rules allow from, in order, a pin, the brand's own choice
 * when the platform counts it native, the platform's native options, the
 * brand's own choice anyway, its brand fit, then any option. So a part the
 * platform has no say in keeps the brand's pick, and a rule stronger than
 * brand fit always wins. Deterministic: same genome and platform, same result.
 */
const PLATFORM_RESTARTS = 40;
/** How often a brand keeps its own pick where the platform only leans to other options. */
const PLATFORM_KEEP = 0.5;

export const platformGenome = (base: Genome, intent: DesignIntent, platform: DesignPlatform, pins?: Genome): Genome => {
  const pi: DesignIntent = { ...intent, platform };
  const brandKey = `${platform}:${genomeCode(base)}`;
  const pass = (draw: (() => number) | null): Genome => {
    const g: Genome = {};
    // Seeded by the brand, so each brand settles on its own native options instead of every brand on the first one.
    const brand = seeded(hashString(brandKey));
    const shuffle = (xs: readonly string[]) => xs.map((o) => [brand(), o] as const).sort((a, b) => a[0] - b[0]).map(([, o]) => o);
    for (const def of ORDER) {
      g[def.id] = {};
      for (const [gene, options] of Object.entries(def.genes)) {
        const own = base[def.id]?.[gene];
        const native = nativeOptions(def.id, gene, platform);
        const strict = platformRuleFor(def.id, gene)?.only?.includes(platform) ?? false;
        const ownNative = own !== undefined && native.includes(own);
        // A strict rule allows only native options; a lenient one leans to them, and the brand often keeps its own.
        // A redraw rolls this again, so a brand whose own picks clash on this platform still finds a way.
        const leanNative = native.length > 0 && !ownNative && (strict || (draw ?? brand)() >= PLATFORM_KEEP);
        // A redraw sometimes lets go of the brand's own pick, and tries the rest in a seeded order.
        const keepOwn = (!draw || draw() < FIT_KEEP) && !leanNative;
        const rest = draw ? options.map((o) => [draw(), o] as const).sort((a, b) => a[0] - b[0]).map(([, o]) => o) : options;
        const fit = BRAND_FIT[def.id]?.[gene]?.(pi);
        const natives = shuffle(native);
        const order = [pins?.[def.id]?.[gene], keepOwn ? own : undefined, ...(leanNative ? [fit !== undefined && native.includes(fit) ? fit : undefined, ...natives] : []), own, ...natives, fit, ...rest].filter(
          (o, i, all): o is string => o !== undefined && options.includes(o) && all.indexOf(o) === i,
        );
        // Rules already broken by earlier genes say nothing about this one.
        const before = new Set(GENOME_RULES.filter((r) => r.check(g, pi) !== null).map((r) => r.id));
        const fits = (o: string) => {
          g[def.id]![gene] = o;
          return GENOME_RULES.every((r) => before.has(r.id) || r.check(g, pi) === null);
        };
        g[def.id]![gene] = order.find(fits) ?? order[0]!;
      }
    }
    return g;
  };
  const first = pass(null);
  if (checkGenome(first, pi).length === 0) return first;
  for (let attempt = 1; attempt <= PLATFORM_RESTARTS; attempt += 1) {
    const g = pass(seeded(attempt * RESTART_SEED + hashString(platform)));
    if (checkGenome(g, pi).length === 0) return g;
  }
  // Nothing near the brand's genome holds on this platform: grow one for it from scratch.
  return sampleGenome(pi, seeded(hashString(`${platform}:${genomeCode(base)}`)), true);
};
