import { findIntent } from '../engine/catalog';
import type { Catalog } from '../engine/catalog';
import type { Sitemap } from '../engine/model';
import type { CompileIssue, Compiled, PageNode } from './compile';

/** What the sitemap rules read: the pages and the catalog, from an app folder or from the engine's own sitemap. */
export type SitemapSubject = Pick<Compiled, 'catalog' | 'pages'>;

/**
 * Sitemap rules: what the published research says about how pages and their
 * parts should be arranged, as checks on a compiled app directory. Each rule
 * names its source. Most of the research is already built into the engine
 * (see RULES_IN_ENGINE); these are the ones a folder tree can break before
 * any brand is generated.
 */

export type SitemapRule = {
  id: string;
  title: string;
  source: string;
  url: string;
  check: (c: SitemapSubject) => CompileIssue[];
};

/** Deeper than this many levels under a top-level page, members lose their place. */
export const MAX_DEPTH = 3;
/** Core sections a bottom bar can show before some go behind More. */
export const MAX_CORE_SECTIONS = 5;
/** Priority from which a section wants its own navigation slot (generate.ts NEEDS_SLOT). */
const CORE_PRIORITY = 5;
/** Labels that say nothing about what is behind them. */
export const VAGUE_LABELS = ['more', 'misc', 'miscellaneous', 'other', 'others', 'stuff', 'things', 'general', 'info', 'resources', 'learn more', 'extras', 'tools'];

const depthOf = (c: SitemapSubject, id: string): number => {
  let depth = 0;
  let at = c.pages.find((p) => p.id === id);
  while (at?.parent) {
    depth += 1;
    const parent = at.parent;
    at = c.pages.find((p) => p.id === parent);
  }
  return depth;
};

export const SITEMAP_RULES: readonly SitemapRule[] = [
  {
    id: 'sitemap.depth',
    title: `Keep pages within ${MAX_DEPTH} levels`,
    source: 'NN/g, Flat vs. Deep Website Hierarchies: the deeper a hierarchy, the more likely visitors are to become disoriented',
    url: 'https://www.nngroup.com/articles/flat-vs-deep-hierarchy/',
    check: (c) =>
      c.pages
        .filter((p) => depthOf(c, p.id) > MAX_DEPTH)
        .map((p) => ({ level: 'warn', code: 'sitemap.depth', path: p.path, message: `"${p.label}" is ${depthOf(c, p.id)} levels deep, at most ${MAX_DEPTH}: link it from higher up (alsoFrom) or flatten the folders` })),
  },
  {
    id: 'sitemap.orphan',
    title: 'Every page has a way in',
    source: 'Apple HIG and Material 3: content must be reachable through navigation; a page nothing opens cannot be found',
    url: 'https://developer.apple.com/design/human-interface-guidelines/tab-bars',
    check: (c) =>
      c.catalog.intents
        .filter((i) => i.kind !== 'destination' && (i.reachableVia?.length ?? 0) === 0 && i.id !== c.catalog.primaryActionIntent)
        .map((i) => ({
          level: 'error',
          code: 'sitemap.orphan',
          path: c.pages.find((p) => p.id === i.id)?.path ?? i.id,
          message: `"${i.label}" is a ${i.kind} with no parent folder and no alsoFrom, so nothing opens it`,
        })),
  },
  {
    id: 'sitemap.scent',
    title: 'Labels say what is behind them',
    source: 'NN/g, The 3-Click Rule for Navigation Is False: strong information scent matters more than click counts; avoid vague labels',
    url: 'https://www.nngroup.com/articles/3-click-rule/',
    check: (c) =>
      c.pages
        .filter((p) => VAGUE_LABELS.includes(p.label.trim().toLowerCase()))
        .map((p) => ({ level: 'warn', code: 'sitemap.scent', path: p.path, message: `"${p.label}" does not say what the page holds; name its content` })),
  },
  {
    id: 'sitemap.core-sections',
    title: `At most ${MAX_CORE_SECTIONS} core sections`,
    source: 'Material 3 navigation bar: three to five destinations; Apple HIG: avoid overflow tabs; NN/g: hidden navigation is less discoverable',
    url: 'https://m3.material.io/components/navigation-bar/guidelines',
    check: (c) => {
      const core = c.catalog.intents.filter((i) => i.kind === 'destination' && (i.reachableVia?.length ?? 0) === 0 && i.priority >= CORE_PRIORITY);
      return core.length > MAX_CORE_SECTIONS
        ? [
            {
              level: 'warn',
              code: 'sitemap.core-sections',
              path: 'app',
              message: `${core.length} top-level pages at priority ${CORE_PRIORITY}+ (${core.map((i) => i.id).join(', ')}): a bar holds ${MAX_CORE_SECTIONS}, the rest go behind More; lower a priority or nest a page`,
            },
          ]
        : [];
    },
  },
  {
    id: 'sitemap.home-shortcut',
    title: 'Key tasks are linked from home',
    source: 'NN/g, The 3-Click Rule: identify the most important tasks and link to them from the homepage',
    url: 'https://www.nngroup.com/articles/3-click-rule/',
    check: (c) => {
      const home = c.catalog.screens.filter((s) => s.intent === c.catalog.homeIntent);
      const linked = new Set(home.flatMap((s) => [...(s.links ?? []), ...(s.blocks ?? []).flatMap((b) => b.emits ?? [])]));
      return (c.catalog.plan?.journeys ?? [])
        .filter((j) => j.from === c.catalog.homeIntent && j.maxTaps <= 1)
        .filter((j) => findIntent(c.catalog, j.to)?.kind !== 'destination' && !linked.has(j.to))
        .map((j) => ({
          level: 'error',
          code: 'sitemap.home-shortcut',
          path: c.pages.find((p) => p.id === j.to)?.path ?? j.to,
          message: `"${j.to}" must be one tap from home but no home block or layout links to it`,
        }));
    },
  },
];

/**
 * Research the engine already applies to every generated app, listed so the
 * sitemap rules and the docs show the whole picture.
 */
export const RULES_IN_ENGINE: readonly { rule: string; where: string; source: string }[] = [
  { rule: 'Most important sections get a navigation slot, in priority order', where: 'generate.ts (destinations)', source: 'Material 3 navigation bar: destinations of equal importance; NN/g serial position: first items get the most attention' },
  { rule: 'A navigation pays for every section it hides (More, hub)', where: 'plan.ts expectedSwitchTaps', source: 'NN/g, Hamburger Menus and Hidden Navigation Hurt UX Metrics' },
  { rule: 'The three most important sections are one tap from home', where: 'plan.ts checkReach', source: 'NN/g, The 3-Click Rule: link key tasks from the homepage' },
  { rule: 'Core journeys have tap budgets; flows always have a way out', where: 'plan.ts checkViability', source: 'Apple HIG modality; app store review rules for account deletion' },
  { rule: 'Most important block first, then by score', where: 'generate.ts orderBlocks', source: 'Inverted pyramid (Australian Government Style Manual); content above the fold (health.gov)' },
  { rule: 'One primary action per screen, profile last, related blocks together', where: 'catalog patterns (at-most, nav-last, before, apart)', source: 'Material 3, Apple HIG, NN/g' },
  { rule: 'Rare blocks wait until they are useful', where: 'plastic.ts matureAfter', source: 'NN/g, Progressive Disclosure' },
];

export const checkSitemap = (c: SitemapSubject, rules: readonly SitemapRule[] = SITEMAP_RULES): CompileIssue[] => rules.flatMap((r) => r.check(c));

/**
 * The same rules on the sitemap the engine designed from a domain model
 * (engine/model.ts): its own output is checked like a hand-made app folder.
 * The home-shortcut rule waits for the screens (they decide what home links to).
 */
export const checkGeneratedSitemap = (sitemap: Sitemap, catalog: Catalog, rules: readonly SitemapRule[] = SITEMAP_RULES.filter((r) => r.id !== 'sitemap.home-shortcut')): CompileIssue[] => {
  const byId = new Map(sitemap.pages.map((p) => [p.id, p]));
  const pathOf = (id: string): string => {
    const parent = byId.get(id)?.parent;
    return parent ? `${pathOf(parent)}/${id}` : id;
  };
  const pages: PageNode[] = sitemap.pages.map((p) => ({ id: p.id, path: pathOf(p.id), kind: p.kind, parent: p.parent, label: p.label, priority: p.priority }));
  return checkSitemap({ catalog, pages }, rules);
};
