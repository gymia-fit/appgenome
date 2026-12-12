import type { DesignIntent } from './design-rules';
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
  // Molecules: atoms put together.
  { id: 'card', code: 'CD', label: 'Card', level: 'molecule', uses: ['surface', 'text'], genes: { header: ['inline', 'stacked'] } },
  { id: 'list-row', code: 'LR', label: 'List row', level: 'molecule', uses: ['icon-tile', 'surface'], genes: { divider: ['inset', 'full', 'none'], trailing: ['chevron', 'none'] } },
  { id: 'date-tile', code: 'DT', label: 'Date tile', level: 'molecule', uses: ['surface'], genes: { layout: ['stacked', 'badge'] } },
  { id: 'section-header', code: 'SH', label: 'Section header', level: 'molecule', uses: ['text', 'button'], genes: { action: ['link', 'chevron'] } },
  // Organisms: whole regions of a screen.
  { id: 'photo-hero', code: 'PH', label: 'Photo hero', level: 'organism', uses: ['button', 'chip', 'surface'], genes: { align: ['bottom', 'center'], scrim: ['gradient', 'band'], aspect: ['wide', 'tall'] } },
  { id: 'tab-bar', code: 'TB', label: 'Tab bar', level: 'organism', uses: ['icon-tile', 'button'], genes: { indicator: ['pill', 'underline', 'dot'], labels: ['always', 'active'] } },
  { id: 'top-bar', code: 'TP', label: 'Top bar', level: 'organism', uses: ['icon-tile', 'text'], genes: { brand: ['logo-name', 'name'] } },
];

const byId = new Map(COMPONENTS.map((c) => [c.id, c]));
export const componentDef = (id: string): ComponentDef | undefined => byId.get(id);

/** Shapes come in families: every rounded thing in an app agrees with every other. */
const SHAPE_FAMILY: Record<string, 'square' | 'rounded' | 'pill'> = {
  square: 'square',
  rounded: 'rounded',
  squircle: 'rounded',
  pill: 'pill',
  circle: 'pill',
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
  [g['icon-tile']?.fill === 'solid', g['date-tile']?.layout === 'badge', g['tab-bar']?.indicator === 'pill'].filter(Boolean).length;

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
      const shapes = [g.button?.shape, g.chip?.shape, g['icon-tile']?.shape].filter((x): x is string => !!x).map((x) => SHAPE_FAMILY[x]!);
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
    id: 'centered-hero-band',
    title: 'Centred hero text sits on a band, not a fading gradient',
    source: 'https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell',
    check: (g) => (g['photo-hero']?.align === 'center' && g['photo-hero']?.scrim !== 'band' ? 'centred text over a gradient' : null),
  },
];

export const checkGenome = (g: Genome, intent: DesignIntent): string[] => {
  const out: string[] = [];
  for (const def of COMPONENTS) {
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
  COMPONENTS.forEach(visit);
  return out;
})();

/**
 * Picks every gene, atoms first. Each option is tried against the rules with the
 * genes chosen so far; `random` null means "take the first allowed option", which
 * gives the brand's default genome.
 */
export const sampleGenome = (intent: DesignIntent, random: (() => number) | null): Genome => {
  const g: Genome = {};
  for (const def of ORDER) {
    g[def.id] = {};
    for (const [gene, options] of Object.entries(def.genes)) {
      const allowed = options.filter((o) => {
        g[def.id]![gene] = o;
        return GENOME_RULES.every((r) => r.check(g, intent) === null);
      });
      const pool = allowed.length > 0 ? allowed : options;
      g[def.id]![gene] = random ? pool[Math.floor(random() * pool.length)]! : pool[0]!;
    }
  }
  return g;
};

/** The genome an app without one gets: the first option the rules allow. */
export const defaultGenome = (intent: DesignIntent): Genome => sampleGenome(intent, null);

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
  return (hashString(COMPONENTS.map((c) => componentCode(g, c.id, seen)).join(' ')) >>> 0).toString(36).slice(0, 6);
};
