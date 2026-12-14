import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness';
import { DESIGN_CATALOG } from '../src/engine/design-catalog';
import { generateSpec } from '../src/engine/generate';
import type { AppSpec, BrandInputDraft } from '../src/engine/spec';
import { vec } from '../src/engine/vector';

/** docs/architecture/engine-layers.md, "Independence rules": each layer reads only what it needs. */

const base: BrandInputDraft = { id: 'layers', name: 'Layers', primary: '#2f6fd1', vector: vec({ energy: 0.6, density: 0.5, warmth: 0.4, calm: 0.4 }), features: { classes: true } };
const structure = (s: AppSpec) => ({ navigation: s.navigation, screens: s.screens });
const look = (s: AppSpec) => ({ colors: s.tokens.colors, scheme: s.brand.scheme, design: [s.tokens.density, s.tokens.shape, s.tokens.elevation, s.tokens.motion, s.tokens.typeRatio] });

describe('the engine layers stay independent', () => {
  it('a brand change (colour, accent, contrast) leaves the sitemap and the screens (L1-L2) alone', () => {
    const a = generateSpec(base, fitnessCatalog);
    const changes: Partial<BrandInputDraft>[] = [{ primary: '#c2410c' }, { primary: '#0f766e', secondary: '#9333ea' }, { access: { contrast: 'AAA' } }];
    for (const change of changes) {
      const b = generateSpec({ ...base, ...change }, fitnessCatalog);
      expect(structure(b), JSON.stringify(change)).toEqual(structure(a));
      expect(b.tokens.colors).not.toEqual(a.tokens.colors);
    }
  });

  it('a domain change (features on or off, another catalog) leaves the look (L3) alone', () => {
    const a = generateSpec(base, fitnessCatalog);
    const fewer = generateSpec({ ...base, features: { classes: false, shop: false } }, fitnessCatalog);
    const other = generateSpec(base, DESIGN_CATALOG);
    expect(structure(fewer)).not.toEqual(structure(a));
    expect(look(fewer)).toEqual(look(a));
    expect(look(other)).toEqual(look(a));
  });

  it('a platform change leaves L1-L3 alone (platforms are resolved late, L4-L5)', () => {
    const ios = generateSpec({ ...base, platforms: ['ios'] }, fitnessCatalog);
    const android = generateSpec({ ...base, platforms: ['android'] }, fitnessCatalog);
    expect(structure(android)).toEqual(structure(ios));
    expect(look(android)).toEqual(look(ios));
    expect(android.tokens.font).toBe(ios.tokens.font);
  });
});
