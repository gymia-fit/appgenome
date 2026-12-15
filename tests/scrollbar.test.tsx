// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { scrollbarCss, scrollbarLook } from '../src/archetypes/ui/scrollbar';
import { themeFrom, type Theme } from '../src/runtime/theme';
import { gymSpecs } from './fixtures/gyms';

const withGenes = (t: Theme, genes: Record<string, string>): Theme => ({ ...t, genes: { ...t.genes, scrollbar: genes } });

describe('scrollbar (web)', () => {
  const themes = Object.values(gymSpecs()).map((s) => themeFrom(s, fitnessCatalog));

  it('every value comes from the theme: palette colours, spacing-role thickness, border-width inset', () => {
    for (const t of themes) {
      const l = scrollbarLook(t);
      expect([t.colors.brand, t.colors.onSurfaceMuted]).toContain(l.thumb);
      expect([t.colors.surfaceSunken, 'transparent']).toContain(l.track);
      expect([t.ui.space.inline, t.ui.space.stack]).toContain(l.size);
      expect(l.inset).toBe(t.system.border.width);
    }
  });

  it('each gene changes what is drawn', () => {
    const t = themes[0]!;
    const base = { width: 'thin', thumb: 'muted', track: 'none', shape: 'round' };
    expect(scrollbarLook(withGenes(t, { ...base, width: 'auto' })).size).toBe(t.ui.space.stack);
    expect(scrollbarLook(withGenes(t, { ...base, thumb: 'accent' })).thumb).toBe(t.colors.brand);
    expect(scrollbarLook(withGenes(t, { ...base, track: 'tinted' })).track).toBe(t.colors.surfaceSunken);
    expect(scrollbarLook(withGenes(t, { ...base, shape: 'square' })).radius).toBe(0);
  });

  it('a page scope styles everything; a nested scope only its own subtree, more specifically', () => {
    const t = themes[0]!;
    const page = scrollbarCss(t, null);
    expect(page).toContain('* { scrollbar-width:');
    expect(page).toContain('::-webkit-scrollbar-thumb');
    const phone = scrollbarCss(t, 's1');
    expect(phone).toContain('[data-ag-scroll="s1"], [data-ag-scroll="s1"] *');
    expect(phone).not.toMatch(/^\* \{/m);
  });
});
