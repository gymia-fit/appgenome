// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { componentDef } from '../src/engine/components';
import { genomeFor, specFor } from '../src/engine/platform-spec';
import { AppgenomeProvider, applyTuneChanges, buildTrends, createBrand, EMPTY_TUNING, TrendSourceSchema, useTheme } from '../src/ui';
import { trendSourceProblems } from '../src/library/tune';
import { tuneStore } from '../src/runtime/tune-store';
import { mount } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const brand = createBrand({ name: 'Provider Gym', primary: '#0f8b8d' });

let seen: { sidebar: number; pager?: string } = { sidebar: 0 };
const Probe = () => {
  const t = useTheme();
  seen = { sidebar: t.ui.layout.sidebar, pager: t.genes['page-index']?.pager };
  return null;
};

describe('AppgenomeProvider with a tuning', () => {
  it('draws the tuning: a size step and a pinned gene', async () => {
    const drawn = genomeFor(specFor(brand, 'web'))['page-index']!.pager!;
    const other = componentDef('page-index')!.genes.pager!.find((o) => o !== drawn)!;
    const { tuning, rejected } = applyTuneChanges(brand, EMPTY_TUNING, [
      { op: 'tuneToken', path: 'ui.layout.sidebar', steps: 1 },
      { op: 'setGene', component: 'page-index', gene: 'pager', option: other },
    ]);
    expect(rejected).toEqual([]);

    const plain = await mount(
      <AppgenomeProvider brand={brand} platform="web">
        <Probe />
      </AppgenomeProvider>,
    );
    const base = seen.sidebar;
    expect(seen.pager).toBe(drawn);
    plain.root.unmount();

    const tuned = await mount(
      <AppgenomeProvider brand={brand} platform="web" tuning={tuning} tuningKey="provider-test">
        <Probe />
      </AppgenomeProvider>,
    );
    expect(seen.sidebar).toBe(base + 16);
    expect(seen.pager).toBe(other);
    tuned.root.unmount();
  });

  it('an AI change is not drawn outside dev mode until reviewed', async () => {
    const { tuning } = applyTuneChanges(brand, EMPTY_TUNING, [{ op: 'tuneToken', path: 'ui.layout.sidebar', steps: 2, by: 'ai' }]);
    const plain = await mount(
      <AppgenomeProvider brand={brand} platform="web">
        <Probe />
      </AppgenomeProvider>,
    );
    const base = seen.sidebar;
    plain.root.unmount();
    const { root } = await mount(
      <AppgenomeProvider brand={brand} platform="web" tuning={tuning}>
        <Probe />
      </AppgenomeProvider>,
    );
    expect(seen.sidebar).toBe(base);
    root.unmount();
  });
});

describe('dev mode store', () => {
  it('keeps each app apart, tracks unsaved work and undoes', () => {
    const { tuning } = applyTuneChanges(brand, EMPTY_TUNING, [{ op: 'tuneToken', path: 'ui.layout.sidebar', steps: 1 }]);
    const off = tuneStore.register('store-test', specFor(brand, 'web'), {} as never, EMPTY_TUNING);
    expect(tuneStore.dirty().apps).not.toContain('store-test');
    tuneStore.setApp('store-test', tuning);
    expect(tuneStore.slot('store-test')!.live).toBe(tuning);
    expect(tuneStore.dirty().apps).toContain('store-test');
    expect(tuneStore.undo()).toBe(true);
    expect(tuneStore.slot('store-test')!.live).toEqual(EMPTY_TUNING);
    tuneStore.setApp('store-test', tuning);
    tuneStore.markSaved('app', 'store-test');
    expect(tuneStore.dirty().apps).not.toContain('store-test');
    off();
    // A clean slot goes when its last provider does.
    expect(tuneStore.slot('store-test')).toBeUndefined();
  });
});

describe('trends from reference apps', () => {
  it('builds shares per gene from reviewed references only, and names bad genes', () => {
    const source = TrendSourceSchema.parse({
      domain: 'test',
      references: [
        { app: 'A', platform: 'ios', source: 'store', seen: '2026-12-14', genes: { 'page-index': { pager: 'links' } } },
        { app: 'B', platform: 'ios', source: 'store', seen: '2026-12-14', genes: { 'page-index': { pager: 'links' } } },
        { app: 'C', platform: 'web', source: 'site', seen: '2026-12-14', genes: { 'page-index': { pager: 'cards' } } },
        { app: 'D', platform: 'web', source: 'site', seen: '2026-12-14', genes: { 'page-index': { pager: 'cards' } }, by: 'ai' },
      ],
    });
    const trends = buildTrends(source);
    expect(trends.genes.all!['page-index.pager']).toEqual({ links: 0.67, cards: 0.33 });
    expect(trends.genes.web!['page-index.pager']).toEqual({ cards: 1 });
    expect(buildTrends(source, true).genes.all!['page-index.pager']).toEqual({ links: 0.5, cards: 0.5 });
    expect(trendSourceProblems({ ...source, references: [{ ...source.references[0]!, genes: { 'page-index': { pager: 'nope' } } }] })).toEqual([
      'A: page-index.pager has no option "nope"',
    ]);
  });
});
