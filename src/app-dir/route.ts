import type { BlockDef, IntentDef, VariantDef } from '../engine/catalog';
import { vec } from '../engine/vector';
import type { ComponentConfig } from './define';

/**
 * Component routing: a component in app/components/ says what it is about and
 * what it opens, and these rules decide which pages show it. Nobody lists
 * components per page; the order on each page then comes from priority, the
 * brand's style and the page's rules, as for any block.
 *
 *   own-page   `about: X`                   -> on X: content lives where its subject lives
 *   entry      `links: [Y]`, Y a detail/flow -> on every page Y is reached from: the link sits where the member decides to open it
 *   home       priority >= HOME_PRIORITY    -> also on home: what matters most is one glance away (NN/g: link key tasks from home)
 *   explicit   `on: [...]`                  -> exactly these pages; the rules above are skipped
 *
 * Then: `notOn` removes pages; a component is never placed on a page it links
 * to (a link to where you already are); a component about a page behind a
 * feature flag inherits that flag, so it disappears with the page.
 */

export const HOME_PRIORITY = 7;

export type RouteRule = 'own-page' | 'entry' | 'home' | 'explicit';
export type Route = { component: string; page: string; rule: RouteRule; why: string };

export type RoutingInput = {
  home: string;
  pages: readonly IntentDef[];
  components: readonly { name: string; value: ComponentConfig; variants?: readonly VariantDef[] }[];
};

export type Routing = {
  /** Block definitions per page, in component file order. */
  byPage: Map<string, (BlockDef & { pin?: number })[]>;
  routes: Route[];
  /** Components that no rule placed anywhere, with the reason. */
  unplaced: { component: string; why: string }[];
  /** Components naming pages that do not exist. */
  unknown: { component: string; field: string; page: string }[];
};

const titleCase = (id: string) => id.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const parseName = (name: string): { id: string; pin: number | null } => {
  const m = /^(\d+)\.(.+)$/.exec(name);
  return m ? { id: m[2]!, pin: Number(m[1]) } : { id: name, pin: null };
};

export const routeComponents = ({ home, pages, components }: RoutingInput): Routing => {
  const byId = new Map(pages.map((p) => [p.id, p]));
  const byPage: Routing['byPage'] = new Map();
  const routes: Route[] = [];
  const unplaced: Routing['unplaced'] = [];
  const unknown: Routing['unknown'] = [];

  for (const { name, value: c, variants } of components) {
    const { id, pin } = parseName(name);
    for (const [field, list] of [['about', c.about ? [c.about] : []], ['links', c.links ?? []], ['on', c.on ?? []], ['notOn', c.notOn ?? []]] as const)
      for (const page of list) if (!byId.has(page)) unknown.push({ component: id, field, page });

    const about = c.about ? byId.get(c.about) : undefined;
    const priority = c.priority ?? 0;
    const wanted: { page: string; rule: RouteRule; why: string }[] = [];
    if (c.on) {
      for (const page of c.on) wanted.push({ page, rule: 'explicit', why: 'listed in on' });
    } else {
      if (about) wanted.push({ page: about.id, rule: 'own-page', why: `about ${about.id}` });
      for (const to of c.links ?? []) {
        const target = byId.get(to);
        if (!target || target.kind === 'destination') continue;
        for (const from of target.reachableVia ?? []) wanted.push({ page: from, rule: 'entry', why: `${to} is opened from ${from}` });
      }
      const relatesElsewhere = (about && about.id !== home) || (c.links ?? []).some((to) => to !== home);
      if (priority >= HOME_PRIORITY && relatesElsewhere) wanted.push({ page: home, rule: 'home', why: `priority ${priority} >= ${HOME_PRIORITY}` });
    }

    const placed = new Set<string>();
    for (const w of wanted) {
      if (placed.has(w.page) || !byId.has(w.page)) continue;
      if (c.notOn?.includes(w.page)) continue;
      if ((c.links ?? []).includes(w.page) && w.rule !== 'explicit') continue;
      placed.add(w.page);
      routes.push({ component: id, page: w.page, rule: w.rule, why: w.why });
      const def: BlockDef & { pin?: number } = Object.fromEntries(
        Object.entries({
          id,
          label: c.label ?? titleCase(id),
          pinned: pin === null ? undefined : true,
          priority: c.priority,
          emits: c.links,
          requiresFeature: c.requires ?? about?.requiresFeature,
          plastic: c.context,
          vector: vec(c.style ?? {}),
          variants,
          aliases: c.aliases,
          actions: c.actions,
          pin: pin ?? undefined,
        }).filter(([, v]) => v !== undefined),
      ) as BlockDef & { pin?: number };
      byPage.set(w.page, [...(byPage.get(w.page) ?? []), def]);
    }
    if (placed.size === 0)
      unplaced.push({
        component: id,
        why: wanted.length === 0 ? 'no about, no link to a detail page, and priority below home' : 'every page it fits is excluded by notOn or is a page it links to',
      });
  }
  return { byPage, routes, unplaced, unknown };
};
