import type { Catalog, ProfileDef } from './catalog';
import { sitemapOf, type DomainModel } from './model';
import type { Trends } from './tuning';

/**
 * A domain: what one kind of app does, described for the engine. The library
 * core knows no domain; an app (or a package) defines its own and hands it to
 * the functions that build structure: `appFromJson`, `appBrandSchema`,
 * `appBrandPrompt`, `createBrand({ catalog })` and `AppgenomeProvider`'s
 * `catalog`. Fitness (`src/domain/fitness`) is one example, written against
 * this type like any third-party domain would be.
 */
export type Domain = {
  /** Stable id, e.g. `fitness`, `restaurant`, `clinic`. */
  id: string;
  /** Shown to people and to the model writing a brand JSON. */
  label: string;
  /** What the runtime can render for this domain: intents, screens, navigation, fonts, tones, rules. */
  catalog: Catalog;
  /**
   * What the domain is about (objects, tasks, relations; engine/model.ts). When
   * given, the engine designs the sitemap from it (`catalogFromModel`), and the
   * catalog must hold every page that sitemap has.
   */
  model?: DomainModel;
  /**
   * What the domain's apps commonly do, per component gene (engine/tuning.ts), built from
   * reference apps by `npm run tune -- trends`. Pass it to AppgenomeProvider's `trends`:
   * brands lean toward it while their colours, font, intents and every rule hold.
   */
  trends?: Trends;
};

/** Checks a domain once, where it is defined, so a broken catalog fails fast and not in the middle of a render. */
export const defineDomain = (domain: Domain): Domain => {
  const { catalog } = domain;
  const intents = new Set(catalog.intents.map((i) => i.id));
  const problems: string[] = [];
  if (!/^[a-z][a-z0-9-]*$/.test(domain.id)) problems.push(`id "${domain.id}" must be lower-case letters, digits and dashes`);
  if (!intents.has(catalog.homeIntent)) problems.push(`homeIntent "${catalog.homeIntent}" is not an intent`);
  if (catalog.primaryActionIntent && !intents.has(catalog.primaryActionIntent)) problems.push(`primaryActionIntent "${catalog.primaryActionIntent}" is not an intent`);
  for (const s of catalog.screens) if (!intents.has(s.intent)) problems.push(`screen "${s.id}" draws unknown intent "${s.intent}"`);
  for (const i of catalog.intents) if (!catalog.screens.some((s) => s.intent === i.id)) problems.push(`intent "${i.id}" has no screen`);
  if (catalog.navs.length === 0) problems.push('no navigation archetype');
  if (catalog.fonts.length === 0) problems.push('no font pairing (reuse DESIGN_FONTS)');
  if (catalog.tones.length === 0) problems.push('no copy tone (reuse DESIGN_TONES)');
  if (domain.model) {
    for (const page of sitemapOf(domain.model).pages) if (!intents.has(page.id)) problems.push(`the model's page "${page.id}" is not an intent (build the catalog with catalogFromModel)`);
  }
  if (problems.length) throw new Error(`domain "${domain.id}": ${problems.join('; ')}`);
  return domain;
};

/** Feature switches a domain's catalog knows (from intents, screens and profiles), sorted. */
export const featuresOf = (catalog: Catalog): string[] => {
  const out = new Set<string>();
  const scan = (items: readonly { requiresFeature?: string }[]) => items.forEach((i) => i.requiresFeature && out.add(i.requiresFeature));
  scan(catalog.intents);
  scan(catalog.screens);
  (catalog.profiles ?? []).forEach((p) => Object.keys(p.features ?? {}).forEach((k) => out.add(k)));
  return [...out].sort();
};

/** Kinds of business a domain's catalog has patterns for. */
export const profilesOf = (catalog: Catalog): readonly Pick<ProfileDef, 'id' | 'label'>[] => (catalog.profiles ?? []).map((p) => ({ id: p.id, label: p.label }));
