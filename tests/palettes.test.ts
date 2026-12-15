import { describe, expect, it } from 'vitest';
import { derivePalette, hexToOklch, type Hex } from '../src/engine/color';
import { definePalettes, PALETTE_FAMILIES, PALETTE_TONES, traceRoles } from '../src/engine/palettes';

const SEEDS: Hex[] = ['#0f8b8d', '#e11d48', '#f59e0b', '#16a34a', '#2563eb', '#7c3aed', '#111827', '#facc15', '#ff6b00', '#06b6d4'];

describe('palettes: step 1 of the visual language', () => {
  it('builds every family as a ramp from black to white, in order', () => {
    const p = definePalettes({ primary: '#0f8b8d', accent: '#f97316' });
    for (const family of PALETTE_FAMILIES) {
      const ls = PALETTE_TONES.map((t) => hexToOklch(p[family].tones[t]).l);
      for (let i = 1; i < ls.length; i++) expect(ls[i]!).toBeGreaterThan(ls[i - 1]!);
      expect(p[family].tones[0]).toBe('#000000');
      expect(p[family].tones[100]).toBe('#ffffff');
    }
  });

  it('keeps the status hues apart from the brand', () => {
    const green = definePalettes({ primary: '#16a34a' });
    const gap = Math.abs(green.success.hue - green.brand.hue);
    expect(Math.min(gap, 360 - gap)).toBeGreaterThanOrEqual(29.9);
  });

  it('draws every colour role from its palette, for any brand, scheme, warmth and second colour', () => {
    for (const s of SEEDS)
      for (const scheme of ['light', 'dark'] as const)
        for (const accent of [undefined, '#f97316' as Hex])
          for (const warmth of [0, 0.3, 1]) {
            const roles = derivePalette(s, scheme, warmth, accent ? { accent } : {});
            const off = traceRoles(roles, definePalettes({ primary: s, accent, warmth })).filter((t) => !t.onPalette);
            expect(off, `${s} ${scheme} ${accent ?? ''} ${warmth}`).toEqual([]);
          }
  });

  it('notices a role that is not on its palette', () => {
    const roles = { ...derivePalette('#2563eb', 'light'), brandText: '#c2410c' as Hex };
    const off = traceRoles(roles, definePalettes({ primary: '#2563eb' })).filter((t) => !t.onPalette);
    expect(off.map((t) => t.role)).toEqual(['brandText']);
  });
});

describe('the design concepts page', () => {
  it('names only rules that exist', async () => {
    const { CONCEPTS } = await import('../src/site/concepts-data');
    const { RULEBOOK } = await import('../src/rules/registry');
    const ids = CONCEPTS.flatMap((c) => c.rules.split(', ')).filter((id) => id !== 'palette.off');
    expect(ids.filter((id) => !RULEBOOK[id])).toEqual([]);
  });
});
