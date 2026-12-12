import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { brandFromJson, BrandJsonSchema, parseBrandJson, SKELETON_JSON, skeletonBrand } from '../src/library/brand-json';
import { contrastRatio, hexToOklch } from '../src/engine/color';
import { BRAND_FILES, generateFleet } from '../src/site/fleet';
import { buildFleet, renderSpec } from '../scripts/apps';

const ROOT = join(__dirname, '..');

describe('apps come from brand JSON', () => {
  it('every committed spec is exactly what its brand.json generates', () => {
    for (const { id, spec } of buildFleet()) {
      expect(readFileSync(join(ROOT, 'src/apps', `${id}.spec.json`), 'utf8').replace(/\r\n/g, '\n'), id).toBe(renderSpec(spec));
    }
  });

  it('the site generates the same apps in the browser', () => {
    const fleet = generateFleet();
    const built = buildFleet();
    expect(Object.keys(fleet).sort()).toEqual(built.map((b) => b.id).sort());
    for (const { id, spec } of built) expect(fleet[id], id).toEqual(spec);
  });

  it('example brand files pass the schema', () => {
    for (const [id, brand] of Object.entries(BRAND_FILES)) expect(BrandJsonSchema.safeParse(brand).success, id).toBe(true);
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
      if (k === 'success' || k === 'danger') continue;
      expect(hexToOklch(v as `#${string}`).c, k).toBeLessThan(0.03);
    }
  });

  it('the skeleton accent is a dark ink, so a primary button reads as enabled (AA on the background)', () => {
    const colors = skeletonBrand().tokens.colors as Record<string, `#${string}`>;
    expect(contrastRatio(colors.accent!, colors.bg!)).toBeGreaterThanOrEqual(4.5);
  });

  it('a different brand JSON gives a different app', () => {
    const a = brandFromJson(SKELETON_JSON);
    const b = brandFromJson({ ...SKELETON_JSON, name: 'Loud Box', primary: '#ff2d55', scheme: 'dark', vector: { ...SKELETON_JSON.vector, energy: 0.95, calm: 0.05, density: 0.9 } });
    expect(b.fingerprint).not.toBe(a.fingerprint);
  });
});
