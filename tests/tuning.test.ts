import { describe, expect, it } from 'vitest';
import { checkGenome, componentDef } from '../src/engine/components';
import { checkDesignRules, systemFor } from '../src/engine/design-rules';
import { genomeFor, specFor, systemForSpec } from '../src/engine/platform-spec';
import { AppSpecSchema } from '../src/engine/spec';
import { EMPTY_TUNING, leanToTrends, mergeTuning, parseTuning, resolveTuning, stepProblems, tuneSystem, type Tuning } from '../src/engine/tuning';
import { createBrand } from '../src/library/brand';
import { applyTuneChanges, describeForAi, inspectComponent, reviewChanges, shuffleComponent } from '../src/library/tune';

const brand = createBrand({ name: 'Tune Gym', primary: '#2563eb' });
const ios = specFor(brand, 'ios');
const HEAVY = 60_000;

describe('tuning', () => {
  it('a pin is drawn, and a later pin to the same gene replaces it', () => {
    const def = componentDef('page-index')!;
    const drawn = genomeFor(ios)['page-index']!.pager!;
    const other = def.genes.pager!.find((o) => o !== drawn)!;
    const { tuning, rejected } = applyTuneChanges(brand, EMPTY_TUNING, [
      { op: 'setGene', component: 'page-index', gene: 'pager', option: drawn },
      { op: 'setGene', component: 'page-index', gene: 'pager', option: other },
    ]);
    expect(rejected).toEqual([]);
    expect(tuning.changes).toHaveLength(1);
    const tuned = { ...ios, tuning };
    expect(genomeFor(tuned)['page-index']!.pager).toBe(other);
    expect(checkGenome(genomeFor(tuned), { ...ios.tokens, platform: 'ios' })).toEqual([]);
  });

  it('a platform pin wins over an `all` pin on that platform only', () => {
    const options = componentDef('page-index')!.genes.pager!;
    const tuning: Tuning = parseTuning({
      changes: [
        { op: 'setGene', scope: 'all', component: 'page-index', gene: 'pager', option: options[0] },
        { op: 'setGene', scope: 'web', component: 'page-index', gene: 'pager', option: options[1] },
      ],
    });
    expect(resolveTuning(tuning, 'web').pins['page-index']!.pager).toBe(options[1]);
    expect(resolveTuning(tuning, 'ios').pins['page-index']!.pager).toBe(options[0]);
  });

  it('rejects unknown genes, options and untunable tokens with a reason', () => {
    const { rejected } = applyTuneChanges(brand, EMPTY_TUNING, [
      { op: 'setGene', component: 'page-index', gene: 'nope', option: 'x' },
      { op: 'setGene', component: 'page-index', gene: 'pager', option: 'x' },
      { op: 'tuneToken', path: 'colors.brand', steps: 1 },
      { op: 'tuneToken', path: 'ui.space.section', steps: 99 },
    ]);
    expect(rejected.map((r) => r.reason)).toEqual([
      expect.stringContaining('has no gene "nope"'),
      expect.stringContaining('has no option "x"'),
      expect.stringContaining('cannot be tuned'),
      expect.stringContaining('steps'),
    ]);
  });

  it('token steps move on the grid and a step that breaks a design rule is refused', () => {
    const base = systemFor(ios.tokens, undefined, 'ios');
    const wider = tuneSystem(base, { 'ui.layout.sidebar': 2 });
    expect(wider.ui.layout.sidebar).toBe(base.ui.layout.sidebar + 2 * 16);
    expect(stepProblems(base, { 'ui.layout.sidebar': 2 }, ios.brand.scheme)).toEqual([]);
    // Touch area under 44 pt breaks hit-area.
    expect(stepProblems(base, { 'ui.hit': -6 }, ios.brand.scheme).join(' ')).toMatch(/touch area/i);
    const { tuning, rejected } = applyTuneChanges(brand, EMPTY_TUNING, [{ op: 'tuneToken', scope: 'ios', path: 'ui.layout.sidebar', steps: 1 }]);
    expect(rejected).toEqual([]);
    expect(systemForSpec({ ...ios, tuning }).ui.layout.sidebar).toBe(base.ui.layout.sidebar + 16);
    expect(checkDesignRules(systemForSpec({ ...ios, tuning }), ios.brand.scheme).filter((v) => v.level === 'error')).toEqual([]);
  });

  it('AI changes stay unreviewed and are drawn only in preview until reviewed', () => {
    const { tuning } = applyTuneChanges(brand, EMPTY_TUNING, [{ op: 'tuneToken', scope: 'ios', path: 'ui.layout.sidebar', steps: 1, by: 'ai' }]);
    expect(tuning.changes[0]).toMatchObject({ by: 'ai', reviewed: false });
    expect(resolveTuning(tuning, 'ios').steps).toEqual({});
    expect(resolveTuning(tuning, 'ios', true).steps).toEqual({ 'ui.layout.sidebar': 1 });
    expect(resolveTuning(reviewChanges(tuning), 'ios').steps).toEqual({ 'ui.layout.sidebar': 1 });
  });

  it('the app tuning wins over the library defaults', () => {
    const options = componentDef('page-index')!.genes.pager!;
    const library = parseTuning({ changes: [{ op: 'setGene', component: 'page-index', gene: 'pager', option: options[0] }] });
    const app = parseTuning({ changes: [{ op: 'setGene', component: 'page-index', gene: 'pager', option: options[1] }] });
    expect(resolveTuning(mergeTuning(library, app), 'web').pins['page-index']!.pager).toBe(options[1]);
  });

  it('a spec with a tuning still parses', () => {
    const { tuning } = applyTuneChanges(brand, EMPTY_TUNING, [{ op: 'tuneToken', path: 'ui.space.section', steps: 1 }]);
    expect(AppSpecSchema.safeParse({ ...brand, tuning }).success).toBe(true);
  });

  it('leans toward a trend without breaking a rule, the same way every time', () => {
    const intent = { ...ios.tokens, platform: 'ios' as const };
    const drawn = genomeFor(ios);
    const options = componentDef('page-index')!.genes.pager!;
    const off = options.find((o) => o !== drawn['page-index']!.pager)!;
    const trends = { domain: 'test', strength: 1, genes: { all: { 'page-index.pager': { [off]: 1 } } } };
    const leaned = leanToTrends(drawn, trends, intent, 'ios', ios.brand.seed);
    expect(leaned['page-index']!.pager).toBe(off);
    expect(checkGenome(leaned, intent)).toEqual([]);
    expect(leanToTrends(drawn, { ...trends, strength: 0 }, intent, 'ios', ios.brand.seed)).toBe(drawn);
  });

  it('inspects a component: genes with what each option breaks, tunable tokens and who shares them', () => {
    const s = inspectComponent(brand, EMPTY_TUNING, 'page-index', 'web')!;
    expect(s.genes.map((g) => g.gene)).toEqual(Object.keys(componentDef('page-index')!.genes));
    for (const g of s.genes) expect(g.options.filter((o) => o.current)).toHaveLength(1);
    const sidebar = s.tokens.find((t) => t.path === 'ui.layout.sidebar')!;
    expect(sidebar).toMatchObject({ steps: 0, step: 16 });
    expect(sidebar.value).toBe(sidebar.base);
  }, HEAVY);

  it('shuffles one component to another valid look', () => {
    const changes = shuffleComponent(brand, EMPTY_TUNING, 'button', 'all', 'web', 7);
    expect(changes).not.toBeNull();
    expect(changes!.length).toBeGreaterThan(0);
    const { rejected, tuning } = applyTuneChanges(brand, EMPTY_TUNING, changes!);
    expect(rejected).toEqual([]);
    for (const p of ['ios', 'android', 'web'] as const) expect(checkGenome(genomeFor({ ...specFor(brand, p), tuning }), { ...brand.tokens, platform: p })).toEqual([]);
  }, HEAVY);

  it('describes components for a model as plain JSON', () => {
    const [d] = describeForAi(brand, EMPTY_TUNING, 'web', ['page-index']);
    expect(d!.component).toBe('page-index');
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
  }, HEAVY);
});
