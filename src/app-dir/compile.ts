import type { BlockDef, BodyPlan, Catalog, IntentDef, IntentKind, ScreenArchetypeDef, VariantDef } from '../engine/catalog';
import type { PatternRule } from '../engine/patterns';
import { vec } from '../engine/vector';
import type { AppConfig, BlockConfig, ComponentConfig, LayoutConfig, PageConfig, RuleInput, VariantConfig } from './define';
import { checkFile, type FileKind } from './schema';
import { routeComponents, type Route } from './route';

/**
 * Folder tree -> Catalog. Pure: the build script reads the files and passes
 * them in as entries, so this runs (and is tested) without a file system.
 * `segments` is the folder path under app/, e.g. ['train', 'workout', '[id]'].
 */
export type AppDirEntry =
  | { file: 'app'; value: AppConfig }
  | { file: 'page'; segments: readonly string[]; value: PageConfig }
  | { file: 'rules'; segments: readonly string[]; value: readonly RuleInput[] }
  | { file: 'block'; segments: readonly string[]; name: string; value: BlockConfig; component?: string; variants?: readonly VariantEntry[] }
  | { file: 'layout'; segments: readonly string[]; name: string; value: LayoutConfig; component?: string }
  | { file: 'component'; name: string; value: ComponentConfig; component?: string; variants?: readonly VariantEntry[] };

/** `<name>.<variant>.ts` beside a block or component, and its `.tsx` when there is one. */
export type VariantEntry = { id: string; value: VariantConfig; component?: string };

export type CompileIssue = { level: 'error' | 'warn'; code: string; path: string; message: string };

/** One compiled page with what the folder said about it (for the sitemap rules). */
export type PageNode = {
  id: string;
  path: string;
  kind: IntentKind;
  parent: string | null;
  label: string;
  priority: number;
};

export type Compiled = {
  catalog: Catalog;
  pages: readonly PageNode[];
  /** Where each routed component went, and by which rule. */
  routes: readonly Route[];
  /** Component files by id: `<page>/<block>`, `components/<id>`, `<page>.<layout>`; variants add `#<variant>`. */
  components: { blocks: Record<string, string>; layouts: Record<string, string> };
  issues: CompileIssue[];
};

const isGroup = (s: string) => /^\(.+\)$/.test(s);
const isParam = (s: string) => /^\[.+\]$/.test(s);
const titleCase = (id: string) => id.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const pathOf = (segments: readonly string[]) => segments.join('/');
/** "01.start-cta" -> pinned at 1, id "start-cta". */
const parseBlockName = (name: string): { id: string; pin: number | null } => {
  const m = /^(\d+)\.(.+)$/.exec(name);
  return m ? { id: m[2]!, pin: Number(m[1]) } : { id: name, pin: null };
};

/** Drop keys whose value is undefined, so compiled data equals hand-written data. */
const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export const compileAppDir = (entries: readonly AppDirEntry[]): Compiled => {
  const issues: CompileIssue[] = [];
  const error = (code: string, path: string, message: string) => issues.push({ level: 'error', code, path, message });

  const app = entries.find((e): e is Extract<AppDirEntry, { file: 'app' }> => e.file === 'app')?.value;
  if (!app) throw new Error('app directory needs an app.ts (defineApp)');

  // 0. Every file against its schema: a wrong field is reported where it was written.
  const where = (e: AppDirEntry): string =>
    e.file === 'app' ? 'app.ts'
    : e.file === 'component' ? `components/${e.name}.ts`
    : e.file === 'page' ? `${pathOf(e.segments)}/page.ts`
    : e.file === 'rules' ? `${pathOf(e.segments)}/rules.ts`
    : `${pathOf(e.segments)}/${e.file === 'block' ? 'blocks' : 'layouts'}/${e.name}.ts`;
  for (const e of entries) {
    if (e.file === 'app' || e.file === 'rules') continue;
    for (const m of checkFile(e.file as FileKind, e.value)) error('schema', where(e), m);
    if (e.file === 'block' || e.file === 'component')
      for (const v of e.variants ?? []) for (const m of checkFile('variant', v.value)) error('schema', where(e).replace(/\.ts$/, `.${v.id}.ts`), m);
    if (e.file === 'component' && !e.value.describe) issues.push({ level: 'warn', code: 'component.describe', path: where(e), message: 'add describe: one or two sentences people and AI read before writing a variant' });
  }

  /** An AI-written variant is used (and registered) only once a person has reviewed it. */
  const usable = (v: VariantEntry) => v.value.author !== 'ai' || v.value.reviewed === true;

  /** Variants of a block or component: AI-written ones wait for review. */
  const variantDefs = (e: Extract<AppDirEntry, { file: 'block' | 'component' }>): VariantDef[] | undefined => {
    const out: VariantDef[] = [];
    for (const v of e.variants ?? []) {
      const path = where(e).replace(/\.ts$/, `.${v.id}.ts`);
      if (!usable(v)) {
        issues.push({ level: 'warn', code: 'variant.unreviewed', path, message: 'written by AI and not reviewed: left out of every app until reviewed: true' });
        continue;
      }
      if (e.component && !v.component) issues.push({ level: 'warn', code: 'variant.file', path, message: `no ${v.id}.tsx beside it: the default drawing is used` });
      out.push(clean<VariantDef>({ id: v.id, label: v.value.label ?? titleCase(v.id), vector: vec(v.value.style ?? {}), requiresFeature: v.value.requires, author: v.value.author }));
    }
    return out.length > 0 ? out : undefined;
  };

  // 1. Pages: one per folder holding a page.ts.
  const pageEntries = entries.filter((e): e is Extract<AppDirEntry, { file: 'page' }> => e.file === 'page');
  const byPath = new Map<string, { id: string; entry: (typeof pageEntries)[number] }>();
  for (const e of pageEntries) {
    const named = e.segments.filter((s) => !isGroup(s));
    const last = named.at(-1);
    const fallback = last && isParam(last) ? named.at(-2) : last;
    const id = e.value.id ?? fallback;
    if (!id) {
      error('page.id', pathOf(e.segments), 'a page.ts at the top of app/ needs an id');
      continue;
    }
    byPath.set(pathOf(e.segments), { id, entry: e });
  }

  const ids = new Map<string, string>();
  for (const [path, { id }] of byPath) {
    if (ids.has(id)) error('page.duplicate', path, `page id "${id}" is also used by ${ids.get(id)}`);
    else ids.set(id, path);
  }

  /** The nearest ancestor folder with a page.ts; a group on the way cuts the link. */
  const parentOf = (segments: readonly string[]): string | null => {
    const last = segments.at(-1);
    // A [param] folder belongs to its named parent folder: workout/[id] is the page "workout".
    let i = segments.length - (last && isParam(last) ? 2 : 1);
    while (i > 0) {
      i -= 1;
      const s = segments[i]!;
      if (isGroup(s)) return null;
      const hit = byPath.get(pathOf(segments.slice(0, i + 1)));
      if (hit) return hit.id;
    }
    return null;
  };
  const inFlows = (segments: readonly string[]) => segments.includes('(flows)');

  const nodes: (PageNode & { config: PageConfig; segments: readonly string[] })[] = [];
  for (const [path, { id, entry }] of byPath) {
    const parent = parentOf(entry.segments);
    const last = entry.segments.at(-1) ?? '';
    const kind: IntentKind =
      entry.value.kind ?? (isParam(last) ? 'detail' : inFlows(entry.segments) ? 'flow' : parent === null ? 'destination' : 'detail');
    nodes.push({
      id,
      path,
      kind,
      parent,
      label: entry.value.label ?? titleCase(id),
      priority: entry.value.priority ?? (kind === 'destination' ? 5 : 0),
      config: entry.value,
      segments: entry.segments,
    });
  }
  nodes.sort((a, b) => (a.config.order ?? 0) - (b.config.order ?? 0) || b.priority - a.priority || a.path.localeCompare(b.path));
  const known = new Set(nodes.map((n) => n.id));
  const pageAt = (segments: readonly string[]) => byPath.get(pathOf(segments))?.id;

  const intents: IntentDef[] = nodes.map((n) => {
    for (const from of n.config.alsoFrom ?? []) if (!known.has(from)) error('page.alsoFrom', n.path, `alsoFrom "${from}" is not a page`);
    const via = [...(n.parent ? [n.parent] : []), ...(n.config.alsoFrom ?? [])];
    return clean<IntentDef>({
      id: n.id,
      label: n.label,
      kind: n.kind,
      priority: n.priority,
      required: n.config.required,
      requiresFeature: n.config.requires,
      reachableVia: via.length > 0 ? via : undefined,
      vector: vec(n.config.style ?? {}),
      aliases: n.config.aliases,
    });
  });

  // 2. Blocks, by page.
  const blocksByPage = new Map<string, BlockDef[]>();
  const blockComponents: Record<string, string> = {};
  for (const e of entries) {
    if (e.file !== 'block') continue;
    const page = pageAt(e.segments);
    if (!page) {
      error('block.page', `${pathOf(e.segments)}/blocks/${e.name}`, 'blocks/ sits in a folder with no page.ts');
      continue;
    }
    const { id, pin } = parseBlockName(e.name);
    for (const to of e.value.links ?? []) if (!known.has(to)) error('block.links', `${pathOf(e.segments)}/blocks/${e.name}`, `links to "${to}", which is not a page`);
    const def = clean<BlockDef & { pin?: number }>({
      id,
      label: e.value.label ?? titleCase(id),
      pinned: pin === null ? undefined : true,
      priority: e.value.priority,
      emits: e.value.links,
      requiresFeature: e.value.requires,
      plastic: e.value.context,
      vector: vec(e.value.style ?? {}),
      variants: variantDefs(e),
      aliases: e.value.aliases,
      actions: e.value.actions,
      pin: pin ?? undefined,
    });
    blocksByPage.set(page, [...(blocksByPage.get(page) ?? []), def]);
    if (e.component) blockComponents[`${page}/${id}`] = e.component;
    for (const v of e.variants ?? []) if (v.component && usable(v)) blockComponents[`${page}/${id}#${v.id}`] = v.component;
  }
  // 2b. Routed components: placed on pages by rules, not listed per page.
  const componentEntries = entries.filter((e): e is Extract<AppDirEntry, { file: 'component' }> => e.file === 'component');
  const routing = routeComponents({ home: app.home, pages: intents, components: componentEntries.map((e) => ({ name: e.name, value: e.value, variants: variantDefs(e) })) });
  for (const u of routing.unknown) error('component.page', `components/${u.component}`, `${u.field} names "${u.page}", which is not a page`);
  for (const u of routing.unplaced) issues.push({ level: 'warn', code: 'component.unplaced', path: `components/${u.component}`, message: `no page shows it: ${u.why}` });
  for (const [page, defs] of routing.byPage) {
    const local = blocksByPage.get(page) ?? [];
    for (const d of defs) if (local.some((b) => b.id === d.id)) error('component.clash', `components/${d.id}`, `${page}/blocks/ already has a block "${d.id}"`);
    blocksByPage.set(page, [...local, ...defs.filter((d) => !local.some((b) => b.id === d.id))]);
  }
  for (const e of componentEntries) {
    const key = `components/${e.name.replace(/^\d+\./, '')}`;
    if (e.component) blockComponents[key] = e.component;
    for (const v of e.variants ?? []) if (v.component && usable(v)) blockComponents[`${key}#${v.id}`] = v.component;
  }

  // Pinned blocks open the page in prefix order.
  const pinOrder = (b: BlockDef & { pin?: number }) => b.pin ?? Infinity;
  const strip = ({ pin: _pin, ...b }: BlockDef & { pin?: number }): BlockDef => b;

  // 3. Layouts (screen archetypes), in page order then file name.
  const screens: ScreenArchetypeDef[] = [];
  const layoutComponents: Record<string, string> = {};
  const layoutEntries = entries.filter((e): e is Extract<AppDirEntry, { file: 'layout' }> => e.file === 'layout');
  for (const n of nodes) {
    const mine = layoutEntries.filter((e) => pageAt(e.segments) === n.id).sort((a, b) => a.name.localeCompare(b.name));
    const pool = blocksByPage.get(n.id) ?? [];
    const layouts: { name: string; value: LayoutConfig; component?: string }[] =
      mine.length > 0
        ? mine
        : [
            {
              name: 'default',
              // With no layouts/ folder the page gets one: all its blocks, and a link to each child folder.
              value: clean<LayoutConfig>({
                blocks: pool.length > 0 ? pool.map((b) => b.id) : undefined,
                links: nodes.some((c) => c.parent === n.id) ? nodes.filter((c) => c.parent === n.id).map((c) => c.id) : undefined,
              }),
            },
          ];
    for (const l of layouts) {
      // No list: the layout takes every block of the page, routed components included.
      // A list names the page's own blocks; routed components join it unless the layout opts out.
      const routed = l.value.routed === false ? [] : (routing.byPage.get(n.id) ?? []).map((b) => b.id);
      const listed = l.value.blocks
        ? [...l.value.blocks, ...routed.filter((id) => !l.value.blocks!.includes(id))]
        : pool.length > 0
          ? pool.map((b) => b.id)
          : undefined;
      const blocks = (listed ?? []).map((bid) => {
        const def = pool.find((b) => b.id === bid);
        if (!def) error('layout.blocks', `${n.path}/layouts/${l.name}`, `uses block "${bid}", which ${n.id}/blocks/ does not have`);
        return def;
      });
      const found = blocks.filter((b): b is BlockDef & { pin?: number } => b !== undefined);
      const ordered = [...found.filter((b) => b.pinned).sort((a, b) => pinOrder(a) - pinOrder(b)), ...found.filter((b) => !b.pinned)].map(strip);
      for (const to of l.value.links ?? []) if (!known.has(to)) error('layout.links', `${n.path}/layouts/${l.name}`, `links to "${to}", which is not a page`);
      const id = `${n.id}.${l.name}`;
      screens.push(
        clean<ScreenArchetypeDef>({
          id,
          intent: n.id,
          label: l.value.label ?? titleCase(l.name),
          vector: vec(l.value.style ?? {}),
          blocks: listed ? ordered : undefined,
          minBlocks: l.value.minBlocks,
          requiresFeature: l.value.requires,
          links: l.value.links,
          aliases: l.value.aliases,
          actions: n.config.actions,
        }),
      );
      if (l.component) layoutComponents[id] = l.component;
    }
  }

  // 4. Rules: the app's, then each page's with its screen filled in.
  const patterns: PatternRule[] = [...(app.rules ?? [])];
  for (const e of entries) {
    if (e.file !== 'rules') continue;
    const page = pageAt(e.segments);
    if (!page) {
      error('rules.page', pathOf(e.segments), 'rules.ts sits in a folder with no page.ts');
      continue;
    }
    e.value.forEach((r, i) => {
      const navWide = r.kind === 'nav-last' || r.kind === 'nav-max';
      patterns.push({ ...r, id: r.id ?? `${page}.${r.kind}.${i + 1}`, ...(navWide ? {} : { screen: page }) } as PatternRule);
    });
  }

  // 5. The body plan: the app's journeys plus every page's reach budget.
  const journeys = [...(app.plan?.journeys ?? [])];
  for (const n of nodes) {
    const r = n.config.reach;
    if (!r) continue;
    if (r.fromHome !== undefined && n.id !== app.home)
      journeys.push({ id: `reach-${n.id}`, from: app.home, to: n.id, maxTaps: r.fromHome, why: r.why ?? `${n.label} is kept within ${r.fromHome} taps of home` });
    if (r.fromAnywhere !== undefined)
      journeys.push({ id: `reach-${n.id}-anywhere`, from: '*', to: n.id, maxTaps: r.fromAnywhere, why: r.why ?? `${n.label} is kept within ${r.fromAnywhere} taps of every section` });
  }
  const plan: BodyPlan | undefined =
    app.plan || journeys.length > 0 ? clean<BodyPlan>({ organs: app.plan?.organs ?? [], chrome: app.plan?.chrome, journeys }) : undefined;

  if (!known.has(app.home)) error('app.home', 'app.ts', `home "${app.home}" is not a page`);
  if (app.primaryAction && !known.has(app.primaryAction)) error('app.primaryAction', 'app.ts', `primaryAction "${app.primaryAction}" is not a page`);

  const catalog: Catalog = clean<Catalog>({
    homeIntent: app.home,
    primaryActionIntent: app.primaryAction ?? null,
    intents,
    navs: app.navs.map(({ style, ...n }) => ({ ...n, vector: vec(style ?? {}) })),
    screens,
    fonts: app.fonts.map(({ style, ...f }) => ({ ...f, vector: vec(style ?? {}) })),
    tones: app.tones.map(({ style, ...t }) => ({ ...t, vector: vec(style ?? {}) })),
    patterns: patterns.length > 0 ? patterns : undefined,
    profiles: app.profiles,
    plan,
  });

  return {
    catalog,
    pages: nodes.map(({ config: _c, segments: _s, ...n }) => n),
    routes: routing.routes,
    components: { blocks: blockComponents, layouts: layoutComponents },
    issues,
  };
};
