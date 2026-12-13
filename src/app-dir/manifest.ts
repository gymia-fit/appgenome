import type { AppDirEntry, Compiled, CompileIssue } from './compile';
import { VARIANT_RULES } from './brief';
import { HOME_PRIORITY } from './route';
import { jsonSchemas } from './schema';
import { RULES_IN_ENGINE, SITEMAP_RULES } from './sitemap-rules';

/**
 * The manifest: the whole app directory as one JSON file for AI agents (and
 * tools). Pages with their parents and budgets, every block and component
 * with what it is for, its props, where routing placed it and its variants,
 * every rule with its source, and the JSON Schema of each file kind. An agent
 * reads this instead of walking the folders and the engine.
 */

export const CONVENTIONS: readonly string[] = [
  'A folder with page.ts is a page; its id is the folder name. A child folder is reached from its parent; [param] is a detail page; pages in (flows) are flows.',
  'app/components/<id>.ts (defineComponent) is placed on pages by the routing rules; <page>/blocks/<id>.ts belongs to that page only. A "NN." prefix pins a block to the top.',
  '<name>.<variant>.ts (defineVariant) and <name>.<variant>.tsx add another way to draw a block or component, with the same props. The engine picks per brand by style.',
  'AI-written variants need reviewed: true before any app uses them.',
  'Every file is plain data checked against the schemas below; run npm run app to compile, print routes and check every rule.',
  'Never edit the generated catalog, registry or manifest: change the folders and run npm run app.',
];

export const ROUTING_RULES: readonly { id: string; when: string; goesOn: string }[] = [
  { id: 'own-page', when: 'about: X', goesOn: 'page X' },
  { id: 'entry', when: 'links to a detail page or flow', goesOn: 'every page that opens it' },
  { id: 'home', when: `priority >= ${HOME_PRIORITY}`, goesOn: 'home as well' },
  { id: 'explicit', when: 'on: [...]', goesOn: 'exactly those pages (other rules skipped)' },
];

export const buildManifest = (compiled: Compiled, entries: readonly AppDirEntry[], issues: readonly CompileIssue[], relative: (file: string) => string = (f) => f) => {
  const path = (segments: readonly string[]) => segments.join('/');
  const placed = (id: string) => compiled.routes.filter((r) => r.component === id).map(({ page, rule, why }) => ({ page, rule, why }));
  const used = (id: string) => compiled.catalog.screens.some((s) => s.blocks?.some((b) => b.variants?.some((v) => v.id === id)));

  const parts = entries.flatMap((e) => {
    if (e.file !== 'block' && e.file !== 'component') return [];
    const id = e.name.replace(/^\d+\./, '');
    const base = e.file === 'component' ? `components/${e.name}` : `${path(e.segments)}/blocks/${e.name}`;
    return [
      {
        id,
        kind: e.file,
        config: `${base}.ts`,
        component: e.component ? relative(e.component) : null,
        label: e.value.label ?? null,
        describe: e.value.describe ?? null,
        props: e.value.props ?? {},
        priority: e.value.priority ?? 0,
        links: e.value.links ?? [],
        ...(e.file === 'component' ? { about: e.value.about ?? null, routes: placed(id) } : { page: compiled.pages.find((p) => p.path === path(e.segments))?.id ?? null }),
        variants: (e.variants ?? []).map((v) => ({
          id: v.id,
          config: `${base}.${v.id}.ts`,
          component: v.component ? relative(v.component) : null,
          author: v.value.author,
          reviewed: v.value.reviewed ?? false,
          inUse: used(v.id),
          describe: v.value.describe ?? null,
          style: v.value.style ?? {},
        })),
      },
    ];
  });

  return {
    manifestVersion: 1,
    conventions: CONVENTIONS,
    home: compiled.catalog.homeIntent,
    primaryAction: compiled.catalog.primaryActionIntent,
    pages: compiled.pages.map((p) => {
      const intent = compiled.catalog.intents.find((i) => i.id === p.id);
      const budgets = (compiled.catalog.plan?.journeys ?? []).filter((j) => j.to === p.id).map(({ from, maxTaps, why }) => ({ from, maxTaps, why }));
      return { ...p, reachableVia: intent?.reachableVia ?? [], requires: intent?.requiresFeature ?? null, budgets };
    }),
    parts,
    rules: {
      routing: ROUTING_RULES,
      sitemap: SITEMAP_RULES.map(({ id, title, source, url }) => ({ id, title, source, url })),
      variants: VARIANT_RULES,
      patterns: compiled.catalog.patterns ?? [],
      engine: RULES_IN_ENGINE,
    },
    schemas: jsonSchemas(),
    issues,
  };
};
