import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { fitnessDomain } from '../src/domain/fitness/brand';
import { fitnessModel } from '../src/domain/fitness/model';
import { catalogFromModel, checkModel, sitemapOf, type DomainModel } from '../src/engine/model';
import { checkGeneratedSitemap } from '../src/app-dir';
import { SHOP_SECTIONS, shopModel } from '../examples/shop/model';
import { TODO_SECTIONS, todoModel } from '../examples/todo/domain';

describe('the fitness domain, written as a model', () => {
  const s = sitemapOf(fitnessModel);
  const intents = new Map(fitnessCatalog.intents.map((i) => [i.id, i]));

  it('the engine designs the same pages the catalog draws, and the same primary action', () => {
    expect(checkModel(fitnessModel)).toEqual([]);
    for (const p of s.pages) expect(intents.has(p.id), p.id).toBe(true);
    expect(s.primaryActionIntent).toBe(fitnessCatalog.primaryActionIntent);
    expect(fitnessDomain.model).toBe(fitnessModel);
  });

  it('each page sits where the catalog reaches it from (or under a page reached from there)', () => {
    const parentOf = new Map(s.pages.map((p) => [p.id, p.parent]));
    for (const p of s.pages) {
      const via = intents.get(p.id)!.reachableVia;
      if (!via || p.parent === null) continue;
      const chain: string[] = [];
      for (let at: string | null | undefined = p.parent; at; at = parentOf.get(at)) chain.push(at);
      expect(chain.some((c) => via.includes(c)), `${p.id} under ${chain.join(' < ')}, catalog: ${via.join(', ')}`).toBe(true);
    }
  });

  it('sections the catalog names keep its words; settings go under Profile', () => {
    const top = s.pages.filter((p) => p.parent === null).map((p) => p.id);
    expect(top).toEqual(expect.arrayContaining(['home', 'train', 'progress', 'classes', 'profile']));
    expect(s.pages.find((p) => p.id === 'legal')?.parent).toBe('profile');
    expect(s.pages.find((p) => p.id === 'program')?.parent).toBe('train');
  });
});

describe('the example apps, written as models', () => {
  it('their tab bars are the engine\'s top-level pages, in its order', () => {
    expect(SHOP_SECTIONS.map((p) => p.id)).toEqual(['home', 'search', 'bag', 'account']);
    expect(TODO_SECTIONS.map((p) => p.label)).toEqual(['Today', 'Upcoming', 'Lists', 'Stats', 'You']);
  });

  it.each([
    ['shop', shopModel],
    ['todo', todoModel],
  ] as [string, DomainModel][])('%s: a sitemap that passes the sitemap rules', (_name, model) => {
    expect(checkModel(model)).toEqual([]);
    const s = sitemapOf(model);
    const catalog = catalogFromModel(model, { ...fitnessCatalog, screens: [] });
    expect(checkGeneratedSitemap(s, catalog)).toEqual([]);
  });
});

describe('model checks', () => {
  it('a task named like an object, or a section named like an object, is caught', () => {
    expect(checkModel({ objects: [{ id: 'a', label: 'A' }], tasks: [{ id: 'a', label: 'Do A', object: 'a', verb: 'run', frequency: 'daily', importance: 'core' }] })).toHaveLength(1);
    expect(checkModel({ objects: [{ id: 'a', label: 'A', collection: 'b' }, { id: 'b', label: 'B' }], tasks: [] })).toHaveLength(1);
  });
});
