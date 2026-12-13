import { featureOn, findIntent, findNav, findScreen, type Catalog } from './catalog';
import { arrangeBlocks, type PatternRule } from './patterns';
import type { AppSpec } from './spec';

/**
 * Body plan checks. Every vertebrate has one head and two arms because the
 * genes that build them also build organs nothing can live without: a change
 * there is lethal, so it never survives (developmental constraint). Apps get
 * the same split. Colour, layout, components and order may vary freely; the
 * organs (start a workout, find one, see your history, leave the app's flows,
 * reach the legal pages) may not. These checks walk the app as a member would,
 * counting taps through the navigation and the links each screen actually
 * renders, instead of trusting a declared `reachableVia`.
 */

export type ViabilityIssue = { code: string; path: string; message: string };

type Edge = { to: string; taps: number };

/** The part of a spec the tap graph reads: where the navigation goes and what each screen shows. */
export type Sitemap = Pick<AppSpec, 'navigation' | 'screens'>;

/** Taps to go from one top-level destination to another under a navigation archetype. */
const switchTaps = (catalog: Catalog, spec: Sitemap, from: string, to: string): number => {
  const nav = findNav(catalog, spec.navigation.archetype);
  const index = spec.navigation.destinations.indexOf(to);
  if (!nav || index < 0) return Infinity;
  if (nav.viaHome && from !== catalog.homeIntent && to !== catalog.homeIntent) return 2;
  if (nav.visibleSlots !== undefined && index >= nav.visibleSlots) return 2;
  return 1;
};

/** Every one-tap link out of a screen: the archetype's own links plus those of the blocks this app shows. */
export const screenLinks = (catalog: Catalog, spec: Sitemap, intent: string): string[] => {
  const screen = spec.screens[intent];
  const archetype = screen ? findScreen(catalog, screen.archetype) : undefined;
  if (!screen || !archetype) return [];
  const blocks = new Map((archetype.blocks ?? []).map((b) => [b.id, b]));
  const links = [...(archetype.links ?? []), ...screen.blocks.flatMap((id) => blocks.get(id)?.emits ?? [])];
  return [...new Set(links)].filter((to) => spec.screens[to]);
};

const edgesFrom = (catalog: Catalog, spec: Sitemap, intent: string): Edge[] => {
  const edges: Edge[] = screenLinks(catalog, spec, intent).map((to) => ({ to, taps: 1 }));
  const { destinations, primaryAction } = spec.navigation;
  const kind = findIntent(catalog, intent)?.kind;
  // Navigation chrome shows on top-level destinations; flows are full screen.
  if (kind === 'destination' && destinations.includes(intent)) {
    for (const d of destinations) if (d !== intent) edges.push({ to: d, taps: switchTaps(catalog, spec, intent, d) });
    if (primaryAction) edges.push({ to: primaryAction, taps: 1 });
    if (intent === catalog.homeIntent) for (const to of catalog.plan?.chrome ?? []) if (!destinations.includes(to)) edges.push({ to, taps: 1 });
  }
  // Back always returns to where the member came from; a detail page is never a dead end.
  if (kind === 'detail' || (kind === 'destination' && !destinations.includes(intent))) edges.push({ to: catalog.homeIntent, taps: 2 });
  return edges;
};

/** Fewest taps from one intent to every other (Dijkstra; graphs are tiny). */
export const tapDistances = (catalog: Catalog, spec: Sitemap, from: string): Map<string, number> => {
  const dist = new Map<string, number>([[from, 0]]);
  const open = new Set([from]);
  while (open.size > 0) {
    let current = '';
    for (const id of open) if (current === '' || dist.get(id)! < dist.get(current)!) current = id;
    open.delete(current);
    for (const e of edgesFrom(catalog, spec, current)) {
      const d = dist.get(current)! + e.taps;
      if (d < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, d);
        open.add(e.to);
      }
    }
  }
  return dist;
};

/** Lethal problems: an app with any of these cannot ship, whatever else it gets right. */
export const checkViability = (spec: AppSpec, catalog: Catalog): ViabilityIssue[] => {
  const plan = catalog.plan;
  if (!plan) return [];
  const issues: ViabilityIssue[] = [];
  const features = spec.brand.features;
  const live = (intent: string) => featureOn(features, findIntent(catalog, intent)?.requiresFeature);

  for (const organ of plan.organs) {
    if (!spec.screens[organ]) issues.push({ code: 'plan.organ', path: `screens.${organ}`, message: `every app needs "${findIntent(catalog, organ)?.label ?? organ}"` });
  }

  for (const j of plan.journeys) {
    if (!live(j.to) || !live(j.from === '*' ? catalog.homeIntent : j.from)) continue;
    const starts = j.from === '*' ? spec.navigation.destinations : [j.from];
    for (const start of starts) {
      const taps = tapDistances(catalog, spec, start).get(j.to) ?? Infinity;
      if (taps > j.maxTaps) {
        const label = (id: string) => findIntent(catalog, id)?.label ?? id;
        issues.push({
          code: `plan.${j.id}`,
          path: `screens.${j.to}`,
          message: `${label(start)} to ${label(j.to)} takes ${Number.isFinite(taps) ? `${taps} taps` : 'no path'}, at most ${j.maxTaps}: ${j.why}`,
        });
        break;
      }
    }
  }
  return issues;
};

/* ------------------------------ Priority reach ------------------------------ */

/**
 * What matters most is closest. Every top-level section has a priority (the
 * catalog's, plus the kind of business's nudge); the most important ones must
 * be one tap from home, and the app is scored on how many taps members spend
 * getting anywhere from wherever they are, weighted by priority.
 */
export const ONE_TAP = 3;

export const priorityOf = (catalog: Catalog, spec: AppSpec, intent: string): number =>
  (findIntent(catalog, intent)?.priority ?? 0) + (catalog.profiles?.find((p) => p.id === spec.brand.profile)?.intents?.[intent] ?? 0);

export type Reach = { intent: string; priority: number; fromHome: number; fromAnywhere: number };

export const reachOf = (spec: AppSpec, catalog: Catalog): Reach[] => {
  const starts = spec.navigation.destinations;
  const tables = starts.map((s) => tapDistances(catalog, spec, s));
  const home = tapDistances(catalog, spec, catalog.homeIntent);
  return catalog.intents
    .filter((i) => i.kind === 'destination' && i.id !== catalog.homeIntent && spec.screens[i.id])
    .map((i) => {
      const from = tables.map((t, k) => (starts[k] === i.id ? 0 : t.get(i.id) ?? Infinity)).filter((_, k) => starts[k] !== i.id);
      return {
        intent: i.id,
        priority: priorityOf(catalog, spec, i.id),
        fromHome: home.get(i.id) ?? Infinity,
        fromAnywhere: from.length === 0 ? Infinity : from.reduce((s, x) => s + x, 0) / from.length,
      };
    })
    .sort((a, b) => b.priority - a.priority);
};

/** Mean taps to reach a section from wherever the member is, weighted by priority (1 = everything one tap away). */
export const weightedReach = (spec: AppSpec, catalog: Catalog): number => {
  const r = reachOf(spec, catalog).filter((x) => x.priority > 0 && Number.isFinite(x.fromAnywhere));
  const total = r.reduce((s, x) => s + x.priority, 0);
  return total === 0 ? 1 : r.reduce((s, x) => s + x.priority * x.fromAnywhere, 0) / total;
};

/** The ONE_TAP most important sections are one tap from home. */
export const checkReach = (spec: AppSpec, catalog: Catalog): ViabilityIssue[] =>
  reachOf(spec, catalog)
    .slice(0, ONE_TAP)
    .filter((r) => r.fromHome > 1)
    .map((r) => ({
      code: 'reach.top',
      path: `screens.${r.intent}`,
      message: `"${findIntent(catalog, r.intent)?.label ?? r.intent}" is among the ${ONE_TAP} most important sections but takes ${r.fromHome} taps from home`,
    }));

/**
 * Expected taps to switch section under a navigation model holding `n`
 * destinations, before any are placed: tabs 1; a More sheet 2 past its visible
 * slots; a hub 1 from home and 2 from anywhere else. The generator subtracts
 * this (scaled) from a model's score, so the cost of hiding sections comes from
 * how the model works, not a number typed per model.
 */
export const expectedSwitchTaps = (nav: { viaHome?: boolean; visibleSlots?: number }, n: number): number => {
  if (n <= 1) return 1;
  if (nav.viaHome) return (1 + 2 * (n - 1)) / n;
  if (nav.visibleSlots !== undefined && n > nav.visibleSlots) return (nav.visibleSlots + 2 * (n - nav.visibleSlots)) / n;
  return 1;
};

/* -------------------------------- Promotion -------------------------------- */

/**
 * For every body-plan journey over its tap budget, add the best block that
 * links to the target to the screen the journey starts from (home for a
 * journey from anywhere), if that screen's layout has one it is not showing.
 * The block's screen is re-arranged with the page's rules, and the change is
 * kept only if the journey gets shorter. Locked block orders are never touched.
 * Returns only the screens it changed.
 */
export const promoteForReach = (
  catalog: Catalog,
  sitemap: Sitemap,
  features: Readonly<Record<string, boolean>>,
  rules: readonly PatternRule[],
  locked: (intent: string) => boolean = () => false,
): Sitemap['screens'] => {
  const plan = catalog.plan;
  if (!plan) return {};
  const screens = { ...sitemap.screens };
  const changed: Sitemap['screens'] = {};
  const live = (intent: string) => featureOn(features, findIntent(catalog, intent)?.requiresFeature);
  const worst = (j: { from: string; to: string }, map: Sitemap['screens']) => {
    const starts = j.from === '*' ? sitemap.navigation.destinations : [j.from];
    return Math.max(...starts.map((s) => tapDistances(catalog, { navigation: sitemap.navigation, screens: map }, s).get(j.to) ?? Infinity));
  };
  for (const j of plan.journeys) {
    const source = j.from === '*' ? catalog.homeIntent : j.from;
    if (!live(j.to) || !live(source) || !screens[j.to] || locked(source)) continue;
    const before = worst(j, screens);
    if (before <= j.maxTaps) continue;
    const screen = screens[source];
    const archetype = screen ? findScreen(catalog, screen.archetype) : undefined;
    if (!screen || !archetype) continue;
    const candidate = (archetype.blocks ?? [])
      .filter((b) => !screen.blocks.includes(b.id) && featureOn(features, b.requiresFeature) && (b.emits ?? []).includes(j.to))
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))[0];
    if (!candidate) continue;
    const pinned = (archetype.blocks ?? []).filter((b) => b.pinned).map((b) => b.id);
    const loose = screen.blocks.filter((id) => !pinned.includes(id));
    const next = { ...screen, blocks: arrangeBlocks(source, [...pinned.filter((id) => screen.blocks.includes(id)), candidate.id, ...loose], rules, pinned) };
    const trial = { ...screens, [source]: next };
    if (worst(j, trial) < before) {
      screens[source] = next;
      changed[source] = next;
    }
  }
  return changed;
};
