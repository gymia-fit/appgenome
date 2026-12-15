import type { BodyPlan, Catalog, IntentDef, IntentKind, ScreenArchetypeDef } from './catalog';
import { vec } from './vector';

/**
 * The domain object model (docs/architecture/engine-layers.md, L1): what an
 * app is about, described the way a designer asks at a kickoff, never how it
 * works. From it the engine designs the sitemap: which pages exist, which are
 * top-level sections, what sits under what, which tasks are flows, how
 * important each page is, and which journeys must stay short.
 *
 * No business logic: a task says "members book a class, daily, critical",
 * not what booking does.
 */

export type FieldKind = 'text' | 'number' | 'money' | 'time' | 'date' | 'duration' | 'person' | 'place' | 'image' | 'status';

export type ObjectDef = {
  /** Singular id, e.g. `class`, `booking`, `doctor`. */
  id: string;
  label: string;
  /** Collection label, e.g. "Classes". Absent = label + "s". */
  plural?: string;
  /**
   * The id of the page that lists it, when the domain names its sections in its
   * own words (workouts live in "train"). Absent = the plural id ("classs" for
   * "class" is avoided by giving `plural`; the id is `<id>s`). Several objects
   * may share one section.
   */
  collection?: string;
  fields?: readonly { id: string; kind: FieldKind; label?: string }[];
  /** The object it belongs to (a booking belongs to a class): it lives under that object's page. */
  belongsTo?: string;
};

/** How a task works on its object. */
export type TaskVerb =
  /** Look through the collection (a list or grid page). */
  | 'browse'
  /** Open one item (a detail page). */
  | 'view'
  /** Add one (a short flow). */
  | 'create'
  /** A guided task that takes the screen (a workout, a checkout, onboarding). */
  | 'run'
  /** Change settings about it (a page under the account). */
  | 'manage';

export type Frequency = 'daily' | 'weekly' | 'monthly' | 'rare';
export type Importance = 'critical' | 'core' | 'secondary' | 'occasional';

export type TaskDef = {
  /** Stable id, e.g. `book-class`. */
  id: string;
  /** What a person would call it ("Book a class"). */
  label: string;
  object: string;
  verb: TaskVerb;
  frequency: Frequency;
  importance: Importance;
  /** Must be reachable in every app made from this model (store or legal rules, e.g. delete the account). */
  required?: boolean;
};

export type DomainModel = {
  objects: readonly ObjectDef[];
  tasks: readonly TaskDef[];
  /** The first page (the app opens on it). Absent = `home`, "Home". */
  home?: { id: string; label: string };
  /** The page manage tasks live under. Absent = `account`, "Account". */
  account?: { id: string; label: string };
};

/** One page of the generated sitemap. */
export type SitemapPage = {
  id: string;
  label: string;
  kind: IntentKind;
  /** The page it sits under; null = a top-level section. */
  parent: string | null;
  /** 0..10: how much the page matters, from its tasks' frequency and importance. */
  priority: number;
  /** The tasks the page serves. */
  tasks: readonly string[];
  required?: boolean;
};

export type Sitemap = {
  homeIntent: string;
  pages: readonly SitemapPage[];
  /** The flow a navigation may offer as its one primary action (the most important daily run or create task). */
  primaryActionIntent: string | null;
  plan: BodyPlan;
};

export const HOME = 'home';
export const ACCOUNT = 'account';

const FREQUENCY: Readonly<Record<Frequency, number>> = { daily: 4, weekly: 3, monthly: 2, rare: 1 };
const IMPORTANCE: Readonly<Record<Importance, number>> = { critical: 4, core: 3, secondary: 2, occasional: 1 };

/** daily + critical = 10, rare + occasional = 3: the same 0..10 scale as a hand-written page's priority. */
export const taskPriority = (t: Pick<TaskDef, 'frequency' | 'importance'>): number => Math.round(((FREQUENCY[t.frequency] + IMPORTANCE[t.importance]) * 10) / 8);

/** A task this important is a core journey with a tap budget from home. */
const isCore = (t: TaskDef) => t.importance === 'critical' || (t.importance === 'core' && (t.frequency === 'daily' || t.frequency === 'weekly'));

const pluralOf = (o: ObjectDef) => o.plural ?? `${o.label}s`;
/** Page ids: a collection by its object's plural id, one item by the object id, a flow or setting by its task id. */
const collectionId = (o: ObjectDef) => o.collection ?? `${o.id}s`;

export const checkModel = (model: DomainModel): string[] => {
  const problems: string[] = [];
  const objects = new Map(model.objects.map((o) => [o.id, o]));
  const ids = new Set<string>();
  for (const o of model.objects) {
    if (ids.has(o.id)) problems.push(`object "${o.id}" is defined twice`);
    ids.add(o.id);
    if (o.belongsTo && !objects.has(o.belongsTo)) problems.push(`object "${o.id}" belongs to unknown object "${o.belongsTo}"`);
  }
  const tasks = new Set<string>();
  for (const t of model.tasks) {
    if (tasks.has(t.id)) problems.push(`task "${t.id}" is defined twice`);
    tasks.add(t.id);
    if (!objects.has(t.object)) problems.push(`task "${t.id}" works on unknown object "${t.object}"`);
    if (objects.has(t.id) && t.verb !== 'view') problems.push(`task "${t.id}" has the id of an object: its page would replace the object's`);
  }
  // A section named after an object would put the list and one item on the same page.
  for (const o of model.objects) if (o.collection && objects.has(o.collection)) problems.push(`object "${o.id}" is listed on "${o.collection}", which is an object's own page`);
  // A loop of belongsTo would put a page under itself.
  for (const o of model.objects) {
    const seen = new Set([o.id]);
    for (let at = o.belongsTo; at; at = objects.get(at)?.belongsTo) {
      if (seen.has(at)) {
        problems.push(`object "${o.id}" belongs to itself through "${at}"`);
        break;
      }
      seen.add(at);
    }
  }
  return problems;
};

/**
 * The engine's sitemap for a model. Home is always there. A browsed object is
 * a top-level section; one item opens under its collection (or under the item
 * it belongs to); create and run tasks are flows under where they start;
 * manage tasks are pages under the account. Priorities come from the tasks,
 * the primary action is the most important daily flow, and every core task
 * gets a journey with a tap budget (engine/plan.ts checks it on each app).
 */
export const sitemapOf = (model: DomainModel): Sitemap => {
  const problems = checkModel(model);
  if (problems.length) throw new Error(`domain model: ${problems.join('; ')}`);
  const objects = new Map(model.objects.map((o) => [o.id, o]));
  const home = model.home ?? { id: HOME, label: 'Home' };
  const pages = new Map<string, SitemapPage>();
  const add = (page: SitemapPage) => {
    const had = pages.get(page.id);
    pages.set(page.id, had ? { ...had, priority: Math.max(had.priority, page.priority), tasks: [...had.tasks, ...page.tasks], required: had.required || page.required } : page);
  };
  add({ id: home.id, label: home.label, kind: 'destination', parent: null, priority: 10, tasks: [], required: true });
  const browsed = new Set(model.tasks.filter((t) => t.verb === 'browse').map((t) => t.object));
  const viewed = new Set(model.tasks.filter((t) => t.verb === 'view').map((t) => t.object));
  /** Where one item of an object opens: under its collection, else under the item it belongs to, else home. */
  const itemParent = (o: ObjectDef): string =>
    browsed.has(o.id) ? collectionId(o) : o.belongsTo && viewed.has(o.belongsTo) ? o.belongsTo : o.belongsTo && browsed.has(o.belongsTo) ? collectionId(objects.get(o.belongsTo)!) : home.id;
  /** Where running a task on an object starts: the item, else its collection, else home. */
  const runParent = (o: ObjectDef): string => (viewed.has(o.id) ? o.id : browsed.has(o.id) ? collectionId(o) : home.id);
  /** Where creating one starts: its collection (a new item has no page yet), else the item it belongs to, else home. */
  const createParent = (o: ObjectDef): string =>
    browsed.has(o.id) ? collectionId(o) : o.belongsTo && viewed.has(o.belongsTo) ? o.belongsTo : home.id;

  // Sorted by priority so pages of the same weight keep the model's order.
  const ordered = [...model.tasks].sort((a, b) => taskPriority(b) - taskPriority(a));
  for (const t of ordered) {
    const o = objects.get(t.object)!;
    const priority = taskPriority(t);
    const base = { priority, tasks: [t.id], ...(t.required ? { required: true } : {}) };
    if (t.verb === 'browse') add({ id: collectionId(o), label: pluralOf(o), kind: 'destination', parent: null, ...base });
    else if (t.verb === 'view') add({ id: o.id, label: o.label, kind: 'detail', parent: itemParent(o), ...base });
    else if (t.verb === 'create') add({ id: t.id, label: t.label, kind: 'flow', parent: createParent(o), ...base });
    else if (t.verb === 'run') add({ id: t.id, label: t.label, kind: 'flow', parent: runParent(o), ...base });
    else {
      const account = model.account ?? { id: ACCOUNT, label: 'Account' };
      add({ id: account.id, label: account.label, kind: 'destination', parent: null, priority: 2, tasks: [] });
      add({ id: t.id, label: t.label, kind: 'detail', parent: account.id, ...base });
    }
  }

  const flows = ordered.filter((t) => (t.verb === 'run' || t.verb === 'create') && t.frequency === 'daily' && t.importance !== 'occasional');
  const primary = flows.find((t) => t.importance === 'critical') ?? flows[0];
  // Core tasks: one tap from home when they are daily, two otherwise; to a collection for view tasks (an item needs picking).
  const journeys = ordered.filter(isCore).map((t) => {
    const o = objects.get(t.object)!;
    const to = t.verb === 'view' ? (browsed.has(o.id) ? collectionId(o) : itemParent(o)) : t.verb === 'browse' ? collectionId(o) : t.id;
    return { id: t.id, from: home.id, to, maxTaps: t.frequency === 'daily' ? 1 : 2, why: `${t.label}: ${t.frequency}, ${t.importance}` };
  });
  const list = [...pages.values()];
  return {
    homeIntent: home.id,
    pages: list,
    primaryActionIntent: primary?.id ?? null,
    plan: { organs: list.filter((p) => p.required).map((p) => p.id), journeys: journeys.filter((j) => j.to !== home.id) },
  };
};

/** The sitemap's pages as catalog intents: what generateSpec and the runtime read. */
export const intentsOf = (s: Sitemap): IntentDef[] =>
  s.pages.map((p) => ({
    id: p.id,
    label: p.label,
    kind: p.kind,
    priority: p.priority,
    vector: vec({}),
    ...(p.required ? { required: true } : {}),
    ...(p.parent ? { reachableVia: [p.parent] } : {}),
  }));

/**
 * A catalog whose structure the engine designed from the model. The domain
 * brings what it draws (screen layouts, navigation models, fonts, tones); a
 * page with no layout of its own gets a plain one, so every generated page can
 * be drawn and checked from day one.
 */
export const catalogFromModel = (model: DomainModel, parts: Omit<Catalog, 'intents' | 'homeIntent' | 'primaryActionIntent' | 'plan'>): Catalog => {
  const s = sitemapOf(model);
  const own = new Set(parts.screens.map((x) => x.intent));
  // A plain layout links to the pages under it. Home also links to every journey the hierarchy
  // alone would leave over its tap budget (a top-level section is one tap; each level under it one more):
  // the shortcut a designer adds.
  const parentOf = new Map(s.pages.map((p) => [p.id, p.parent]));
  const tapsTo = (id: string): number => {
    const parent = parentOf.get(id);
    return parent === null || parent === undefined ? 1 : parent === s.homeIntent ? 1 : 1 + tapsTo(parent);
  };
  const oneTap = s.plan.journeys.filter((j) => j.maxTaps <= 1 || tapsTo(j.to) > j.maxTaps).map((j) => j.to);
  const linksOf = (id: string) => [...new Set([...s.pages.filter((p) => p.parent === id).map((p) => p.id), ...(id === s.homeIntent ? oneTap : [])])];
  const plain: ScreenArchetypeDef[] = s.pages
    .filter((p) => !own.has(p.id))
    .map((p) => {
      const links = linksOf(p.id);
      return { id: `${p.id}.page`, intent: p.id, label: p.label, vector: vec({}), ...(links.length ? { links } : {}) };
    });
  return { ...parts, homeIntent: s.homeIntent, primaryActionIntent: s.primaryActionIntent, intents: intentsOf(s), screens: [...parts.screens, ...plain], plan: s.plan };
};
