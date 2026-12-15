import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDesignBrandJson } from '../src/library/brand-json';
import { brandFromJson, BrandJsonSchema, parseBrandJson, SKELETON_JSON, skeletonBrand } from '../src/domain/fitness/brand';
import { contrastRatio, hexToOklch } from '../src/engine/color';
import { GYM_IDS } from './fixtures/gyms';

const ROOT = join(__dirname, '..');

describe('apps come from brand JSON', () => {
  it('the test brand files pass the schema', () => {
    for (const id of GYM_IDS) expect(BrandJsonSchema.safeParse(JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/gyms', `${id}.json`), 'utf8'))).success, id).toBe(true);
  });

  it('the site example: one todo app, three brands, each with its own logo and look', () => {
    const dir = join(ROOT, 'examples/todo/brands');
    const ids = ['calm', 'bold', 'playful'];
    const brands = ids.map((id) => parseDesignBrandJson(readFileSync(join(dir, `${id}.json`), 'utf8')));
    for (const [i, b] of brands.entries()) expect(b.ok, ids[i]).toBe(true);
    expect(new Set(brands.map((b) => (b.ok ? b.brand.primary : ''))).size).toBe(3);
    const logos = ids.map((id) => readFileSync(join(dir, `${id}.png`)).toString('base64'));
    expect(new Set(logos).size).toBe(3);
  });

  it('parse accepts a fenced answer and names bad fields', () => {
    const ok = parseBrandJson('```json\n' + JSON.stringify(SKELETON_JSON) + '\n```');
    expect(ok.ok).toBe(true);
    const bad = parseBrandJson(JSON.stringify({ ...SKELETON_JSON, primary: 'blue', vector: { ...SKELETON_JSON.vector, energy: 2 } }));
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.join(' ')).toMatch(/primary[\s\S]*energy|energy[\s\S]*primary/);
    expect(parseBrandJson('not json').ok).toBe(false);
  });

  it('the skeleton is neutral grey', () => {
    const colors = skeletonBrand().tokens.colors as Record<string, string>;
    for (const [k, v] of Object.entries(colors)) {
      // Status colours keep their hue (a grey error would not read as one).
      if (/^(on)?(success|warning|danger)/i.test(k)) continue;
      expect(hexToOklch(v as `#${string}`).c, k).toBeLessThan(0.03);
    }
  });

  it('the skeleton accent is a dark ink, so a primary button reads as enabled (AA on the background)', () => {
    const colors = skeletonBrand().tokens.colors as Record<string, `#${string}`>;
    expect(contrastRatio(colors.brand!, colors.bg!)).toBeGreaterThanOrEqual(4.5);
  });

  it('a different brand JSON gives a different app', () => {
    const a = brandFromJson(SKELETON_JSON);
    const b = brandFromJson({ ...SKELETON_JSON, name: 'Loud Box', primary: '#ff2d55', scheme: 'dark', vector: { ...SKELETON_JSON.vector, energy: 0.95, calm: 0.05, density: 0.9 } });
    expect(b.fingerprint).not.toBe(a.fingerprint);
  });
});
