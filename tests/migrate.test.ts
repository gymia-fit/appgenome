import { describe, expect, it } from 'vitest';
import { COLOR_ROLES, ensureContrastAll } from '../src/engine/color';
import { DESIGN_CATALOG } from '../src/engine/design-catalog';
import { generateSpec } from '../src/engine/generate';
import { upgradeSpec, V1_COLOR_RENAMES } from '../src/engine/migrate';
import { AppSpecSchema } from '../src/engine/spec';
import { validateSpec } from '../src/engine/validate';
import { vec } from '../src/engine/vector';

const v2 = generateSpec({ id: 'mig', name: 'Mig', primary: '#e4572e', secondary: '#2563eb', vector: vec({ energy: 0.7, warmth: 0.6 }) }, DESIGN_CATALOG);

/** The same spec as version 1 stored it: the old colour names, no new roles. */
const asV1 = (spec: typeof v2) => {
  const colors: Record<string, string> = {};
  for (const [old, now] of Object.entries(V1_COLOR_RENAMES)) colors[old] = spec.tokens.colors[now];
  for (const kept of ['bg', 'surface', 'success', 'danger'] as const) colors[kept] = spec.tokens.colors[kept];
  // Version 1's soft fill took the second colour's hue, and its accent text was checked on it.
  const c = spec.tokens.colors;
  colors.accentSoft = c.accentContainer;
  colors.accentText = ensureContrastAll(c.brand, [c.bg, c.surface, c.accentContainer], 4.5);
  return JSON.parse(JSON.stringify({ ...spec, specVersion: 1, tokens: { ...spec.tokens, colors } })) as unknown;
};

describe('upgradeSpec: version 1 -> 2', () => {
  const old = asV1(v2);
  const up = upgradeSpec(old) as typeof v2;

  it('a stored version 1 spec becomes a valid version 2 spec', () => {
    expect(up.specVersion).toBe(2);
    expect(AppSpecSchema.safeParse(up).success).toBe(true);
    expect(Object.keys(up.tokens.colors).sort()).toEqual([...COLOR_ROLES].sort());
  });

  it('every colour it had keeps its value under its new name, so the app looks the same', () => {
    const colors = (old as { tokens: { colors: Record<string, string> } }).tokens.colors;
    for (const [from, to] of Object.entries(V1_COLOR_RENAMES)) expect(up.tokens.colors[to], `${from} -> ${to}`).toBe(colors[from]);
    expect(up.tokens.colors.brandContainer).toBe(v2.tokens.colors.accentContainer);
  });

  it('a kept soft fill keeps the ink that was checked on it', () => {
    expect(up.tokens.colors.onBrandContainer).toBe(up.tokens.colors.brandText);
  });

  it('the fingerprint (which seeds the logo) does not change', () => {
    expect(up.fingerprint).toBe(v2.fingerprint);
  });

  it('a current spec, or anything else, comes back as it is', () => {
    expect(upgradeSpec(v2)).toBe(v2);
    expect(upgradeSpec(null)).toBe(null);
    expect(upgradeSpec('spec')).toBe('spec');
  });

  it('the validator and the generator read a version 1 spec', () => {
    expect(validateSpec(old, DESIGN_CATALOG).filter((i) => i.level === 'error')).toEqual([]);
    const locked = { ...(old as object), locks: ['colors'] } as unknown as typeof v2;
    const next = generateSpec({ id: 'mig', name: 'Mig', primary: '#16a34a', vector: vec({}) }, DESIGN_CATALOG, { previous: locked });
    expect(next.tokens.colors.brandContainer).toBe(v2.tokens.colors.accentContainer);
  });
});
