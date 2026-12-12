import type { DesignIntent } from './design-rules';
import { BEHAVIOURS, BEHAVIOUR_FIT, BEHAVIOUR_RULES } from './behaviour';
import { hashString } from './vector';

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
  { id: 'text-field', code: 'TF', label: 'Text field', level: 'atom', uses: [], genes: { style: ['outlined', 'filled', 'underline'], label: ['above', 'inside'] } },
  { id: 'badge', code: 'BD', label: 'Badge', level: 'atom', uses: [], genes: { fill: ['soft', 'solid'], shape: ['pill', 'rounded', 'square'] } },
  { id: 'avatar', code: 'AV', label: 'Avatar', level: 'atom', uses: [], genes: { shape: ['circle', 'squircle', 'square'], fallback: ['initials', 'icon'] } },
  { id: 'divider', code: 'DV', label: 'Divider', level: 'atom', uses: [], genes: { style: ['hairline', 'inset', 'space'] } },
  { id: 'step-indicator', code: 'SI', label: 'Step indicator', level: 'atom', uses: [], genes: { style: ['dots', 'bar', 'numbers'] } },
  // Added after a survey of shadcn/ui, HeroUI, Mantine, gluestack, Tamagui, React Native Paper and
  // React Native Elements: the mobile components two or more of them ship that this genome lacked.
  { id: 'fab', code: 'FB', label: 'Floating action button', level: 'atom', uses: [], genes: { shape: ['circle', 'squircle', 'square'], label: ['icon', 'extended'] } },
  { id: 'link', code: 'LK', label: 'Link', level: 'atom', uses: [], genes: { underline: ['always', 'pressed'] } },
  { id: 'rating', code: 'RT', label: 'Rating', level: 'atom', uses: [], genes: { glyph: ['star', 'heart'], empty: ['outline', 'muted'] } },
  { id: 'number-ticker', code: 'NT', label: 'Number ticker', level: 'atom', uses: [], genes: { change: ['count', 'fade'] } },
  // Molecules: atoms put together.
  { id: 'card', code: 'CD', label: 'Card', level: 'molecule', uses: ['surface', 'text'], genes: { header: ['inline', 'stacked'] } },
  { id: 'list-row', code: 'LR', label: 'List row', level: 'molecule', uses: ['icon-tile', 'surface'], genes: { divider: ['inset', 'full', 'none'], trailing: ['chevron', 'none'] } },
  { id: 'date-tile', code: 'DT', label: 'Date tile', level: 'molecule', uses: ['surface'], genes: { layout: ['stacked', 'badge'] } },
  { id: 'section-header', code: 'SH', label: 'Section header', level: 'molecule', uses: ['text', 'button'], genes: { action: ['link', 'chevron'] } },
  { id: 'segmented', code: 'SG', label: 'Segmented control', level: 'molecule', uses: ['chip', 'surface'], genes: { style: ['sliding', 'outlined', 'underline'] } },
  { id: 'search', code: 'SB', label: 'Search field', level: 'molecule', uses: ['text-field', 'icon-tile'], genes: { shape: ['field', 'pill'], clear: ['icon', 'text'] } },
  { id: 'tabs', code: 'TS', label: 'In-page tabs', level: 'molecule', uses: ['text', 'badge'], genes: { indicator: ['underline', 'pill'], width: ['fill', 'hug'] } },
  { id: 'banner', code: 'BN', label: 'Banner', level: 'molecule', uses: ['surface', 'icon-tile', 'button'], genes: { style: ['tonal', 'bar', 'outlined'] } },
  { id: 'snackbar', code: 'SN', label: 'Snackbar', level: 'molecule', uses: ['surface', 'button'], genes: { tone: ['inverse', 'surface'], action: ['text', 'button'] } },
  { id: 'accordion', code: 'AC', label: 'Accordion', level: 'molecule', uses: ['list-row', 'divider'], genes: { icon: ['chevron', 'plus'], open: ['one', 'many'] } },
  { id: 'stat-tile', code: 'ST', label: 'Stat tile', level: 'molecule', uses: ['surface', 'text'], genes: { layout: ['stacked', 'inline'], trend: ['arrow', 'spark', 'none'] } },
  { id: 'week-strip', code: 'WS', label: 'Week strip', level: 'molecule', uses: ['surface', 'text'], genes: { today: ['fill', 'ring'], marks: ['dot', 'count'] } },
  { id: 'timeline', code: 'TL', label: 'Timeline', level: 'molecule', uses: ['text', 'divider'], genes: { rail: ['line', 'dots'], time: ['leading', 'above'] } },
  { id: 'empty-state', code: 'ES', label: 'Empty state', level: 'molecule', uses: ['icon-tile', 'button', 'text'], genes: { align: ['center', 'start'] } },
  { id: 'number-stepper', code: 'NS', label: 'Number stepper', level: 'molecule', uses: ['button', 'text'], genes: { layout: ['inline', 'split'], buttons: ['tonal', 'outline'] } },
  { id: 'otp-input', code: 'OT', label: 'Code input', level: 'molecule', uses: ['text-field'], genes: { cell: ['box', 'underline'], group: ['none', 'split'] } },
  { id: 'select', code: 'SE', label: 'Select', level: 'molecule', uses: ['text-field', 'sheet', 'list-row'], genes: { trigger: ['field', 'chip'], mark: ['check', 'radio'] } },
  { id: 'chip-group', code: 'CG', label: 'Chip group', level: 'molecule', uses: ['chip'], genes: { layout: ['wrap', 'scroll'], selected: ['fill', 'check'] } },
  { id: 'avatar-group', code: 'AG', label: 'Avatar group', level: 'molecule', uses: ['avatar'], genes: { overlap: ['stack', 'spaced'], overflow: ['count', 'none'] } },
  // Organisms: whole regions of a screen.
  { id: 'calendar', code: 'CL', label: 'Calendar', level: 'organism', uses: ['date-tile', 'surface', 'button'], genes: { selected: ['fill', 'ring'], weekdays: ['letter', 'short'] } },
  { id: 'action-sheet', code: 'AS', label: 'Action sheet', level: 'organism', uses: ['sheet', 'list-row', 'icon-tile'], genes: { layout: ['list', 'grid'], cancel: ['separate', 'inline'] } },
  { id: 'photo-hero', code: 'PH', label: 'Photo hero', level: 'organism', uses: ['button', 'chip', 'surface'], genes: { align: ['bottom', 'center'], scrim: ['gradient', 'band'], aspect: ['wide', 'tall'] } },
  { id: 'tab-bar', code: 'TB', label: 'Tab bar', level: 'organism', uses: ['icon-tile', 'button'], genes: { indicator: ['pill', 'underline', 'dot'], labels: ['always', 'active'] } },
  { id: 'top-bar', code: 'TP', label: 'Top bar', level: 'organism', uses: ['icon-tile', 'text'], genes: { brand: ['logo-name', 'name'] } },
  { id: 'shelf', code: 'SV', label: 'Shelf', level: 'organism', uses: ['card', 'section-header'], genes: { peek: ['edge', 'inset'], card: ['wide', 'tall'] } },
  { id: 'sheet', code: 'BS', label: 'Bottom sheet', level: 'organism', uses: ['surface', 'button', 'text'], genes: { handle: ['bar', 'none'], header: ['title', 'title-close'] } },
  { id: 'dialog', code: 'DG', label: 'Dialog', level: 'organism', uses: ['surface', 'button', 'text'], genes: { actions: ['inline', 'stacked'], align: ['start', 'center'] } },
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
const ACCENT_FILLS = (g: Genome): number =>
  [g['icon-tile']?.fill === 'solid', g['date-tile']?.layout === 'badge', g['tab-bar']?.indicator === 'pill', g.badge?.fill === 'solid', g.tabs?.indicator === 'pill', g['week-strip']?.today === 'fill'].filter(Boolean).length;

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
    title: 'Buttons, chips and icon tiles share one shape family, and it fits the brand',
    source: 'https://m3.material.io/styles/shape/overview-principles',
    check: (g, intent) => {
      const shapes = [g.button?.shape, g.chip?.shape, g['icon-tile']?.shape, g.badge?.shape, g.checkbox?.shape === 'circle' ? undefined : g.checkbox?.shape, g.search?.shape].filter((x): x is string => !!x).map((x) => SHAPE_FAMILY[x]!);
      const families = new Set(shapes);
      if (families.size > 1) return `mixed shapes ${[...families].join(' + ')}`;
      const family = shapes[0];
      return family && !FAMILIES_FOR[intent.shape].includes(family) ? `${family} shapes on a ${intent.shape} brand` : null;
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
    title: 'Accent fills stay rare: at most one component besides the primary button',
    source: 'https://www.refactoringui.com/ (60-30-10); Apple HIG, Color',
    check: (g) => (ACCENT_FILLS(g) > 1 ? `${ACCENT_FILLS(g)} accent-filled components` : null),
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
    check: (g) => (g['tab-bar']?.labels === 'active' && g['tab-bar']?.indicator !== 'pill' ? 'hidden labels with a weak indicator' : null),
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
    check: (g) => {
      const seg = g.segmented?.style;
      if (seg === 'sliding' && g.chip?.fill === 'outline') return 'sliding segments next to outlined chips';
      if (seg === 'outlined' && g.chip?.fill === 'tonal') return 'outlined segments next to tonal chips';
      const bar = g['tab-bar']?.indicator;
      if (g.tabs?.indicator && bar && bar !== 'dot' && g.tabs.indicator !== bar) return `${g.tabs.indicator} tabs under a ${bar} tab bar`;
      // Today in the week strip is marked like the selected tab: filled with a pill, outlined otherwise.
      if (g['week-strip']?.today === 'fill' && bar && bar !== 'pill') return `filled today under a ${bar} tab bar`;
      return null;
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
    check: (g) => (g.checkbox?.shape === 'circle' && g.checkbox.mark !== 'check' ? 'filled round checkbox' : g.checkbox?.shape === 'circle' && g.radio?.style === 'dot' ? 'round checkbox beside dot radios' : null),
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
    check: (g) => (g.sheet?.handle === 'none' && g.sheet.header !== 'title-close' ? 'sheet with no grabber and no close' : null),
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
    id: 'centered-hero-band',
    title: 'Centred hero text sits on a band, not a fading gradient',
    source: 'https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell',
    check: (g) => (g['photo-hero']?.align === 'center' && g['photo-hero']?.scrim !== 'band' ? 'centred text over a gradient' : null),
  },
  ...BEHAVIOUR_RULES,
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
  'text-field': { style: byElevation('outlined', 'filled', 'filled'), label: byDensity('inside', 'above', 'above') },
  badge: { fill: byMotion('solid', 'soft', 'soft'), shape: byShape('square', 'rounded', 'pill') },
  avatar: { shape: byShape('square', 'circle', 'circle'), fallback: byDensity('initials', 'initials', 'icon') },
  divider: { style: byDensity('hairline', 'inset', 'space') },
  'step-indicator': { style: byMotion('dots', 'bar', 'numbers') },
  'stat-tile': { layout: byDensity('inline', 'stacked', 'stacked'), trend: byDensity('spark', 'arrow', 'none') },
  'week-strip': { today: byShape('ring', 'fill', 'fill'), marks: byDensity('count', 'dot', 'dot') },
  timeline: { rail: byShape('line', 'line', 'dots'), time: byDensity('leading', 'leading', 'above') },
  shelf: { peek: byDensity('inset', 'edge', 'edge'), card: byShape('wide', 'wide', 'tall') },
  'list-row': { divider: byDensity('full', 'inset', 'none'), trailing: byDensity('chevron', 'chevron', 'none') },
  segmented: { style: byElevation('outlined', 'underline', 'sliding') },
  search: { shape: byShape('field', 'field', 'pill'), clear: byMotion('icon', 'icon', 'text') },
  tabs: { indicator: byMotion('pill', 'underline', 'underline'), width: byDensity('hug', 'fill', 'fill') },
  banner: { style: byElevation('outlined', 'tonal', 'bar') },
  snackbar: { tone: byElevation('surface', 'inverse', 'surface'), action: byShape('text', 'text', 'button') },
  accordion: { icon: byShape('plus', 'chevron', 'chevron'), open: byDensity('many', 'one', 'one') },
  'empty-state': { align: byDensity('start', 'center', 'center') },
  sheet: { handle: byShape('none', 'bar', 'bar'), header: byShape('title-close', 'title', 'title') },
  dialog: { actions: byDensity('inline', 'inline', 'stacked'), align: byShape('start', 'start', 'center') },
  'tab-bar': { indicator: byMotion('pill', 'underline', 'dot'), labels: byDensity('active', 'always', 'always') },
  'photo-hero': { align: byShape('bottom', 'bottom', 'center'), scrim: byShape('gradient', 'gradient', 'band'), aspect: byDensity('wide', 'wide', 'tall') },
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
