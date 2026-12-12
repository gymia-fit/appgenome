import { featureOn, findIntent, findNav, findScreen, type Catalog } from './catalog';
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

/** Taps to go from one top-level destination to another under a navigation archetype. */
const switchTaps = (catalog: Catalog, spec: AppSpec, from: string, to: string): number => {
  const nav = findNav(catalog, spec.navigation.archetype);
  const index = spec.navigation.destinations.indexOf(to);
  if (!nav || index < 0) return Infinity;
  if (nav.viaHome && from !== catalog.homeIntent && to !== catalog.homeIntent) return 2;
  if (nav.visibleSlots !== undefined && index >= nav.visibleSlots) return 2;
  return 1;
};

/** Every one-tap link out of a screen: the archetype's own links plus those of the blocks this app shows. */
export const screenLinks = (catalog: Catalog, spec: AppSpec, intent: string): string[] => {
  const screen = spec.screens[intent];
  const archetype = screen ? findScreen(catalog, screen.archetype) : undefined;
  if (!screen || !archetype) return [];
  const blocks = new Map((archetype.blocks ?? []).map((b) => [b.id, b]));
  const links = [...(archetype.links ?? []), ...screen.blocks.flatMap((id) => blocks.get(id)?.emits ?? [])];
  return [...new Set(links)].filter((to) => spec.screens[to]);
};

const edgesFrom = (catalog: Catalog, spec: AppSpec, intent: string): Edge[] => {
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
export const tapDistances = (catalog: Catalog, spec: AppSpec, from: string): Map<string, number> => {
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
