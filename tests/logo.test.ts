import { describe, expect, it } from 'vitest';
import { checkLogo, LOGO_RECIPES, logoFor, logoTones, rasterise, recipesFor } from '../src/engine/logo';
import { STYLE_DIMS, type StyleVector } from '../src/engine/vector';
import { contrastRatio } from '../src/engine/color';

const vec = (seed: number): StyleVector => Object.fromEntries(STYLE_DIMS.map((d, i) => [d, ((Math.sin(seed * 9.1 + i * 3.7) + 1) / 2)])) as StyleVector;

describe('logo marks', () => {
  it('every recipe, for many brands, meets the logo rules', () => {
    const bad: string[] = [];
    for (const recipe of LOGO_RECIPES)
      for (let s = 0; s < 24; s++) {
        const mark = logoFor(`brand-${s}`, vec(s), recipe);
        const problems = checkLogo(mark);
        if (problems.length) bad.push(`${recipe} #${s}: ${problems.join('; ')}`);
      }
    expect(bad).toEqual([]);
  });

  it('the same brand always gets the same mark; different brands differ', () => {
    const a = logoFor('calm-co', vec(1));
    expect(logoFor('calm-co', vec(1))).toEqual(a);
    const drawn = new Set(Array.from({ length: 30 }, (_, s) => JSON.stringify(rasterise(logoFor(`b${s}`, vec(s)), 16))));
    expect(drawn.size).toBeGreaterThan(20);
  });

  it('the brand picks the family: calm brands get calm forms, energetic ones sharp forms', () => {
    const calm = { ...vec(0), calm: 1, energy: 0, playfulness: 0.2, density: 0.1, premium: 0.2, community: 0.3 };
    const loud = { ...vec(0), calm: 0, energy: 1, minimalism: 0.5, playfulness: 0.1, community: 0.1, premium: 0.2, density: 0.1 };
    expect(recipesFor(calm).slice(0, 3)).toContain('radial');
    expect(recipesFor(loud)[0]).toBe('chevrons');
  });

  it('survives at 16 px: something is drawn and it is more than one blob of one tone', () => {
    for (const recipe of LOGO_RECIPES) {
      const g = rasterise(logoFor('x', vec(3), recipe), 16).flat();
      expect(g.filter(Boolean).length, recipe).toBeGreaterThan(30);
      expect(g.filter((t) => t === null).length, recipe).toBeGreaterThan(40);
    }
  });

  it('tones: the overlap is deeper than both colours it joins, light and dark stay apart', () => {
    const t = logoTones('#2f6fdb', '#ff4d1a');
    expect(t.second).toBe('#ff4d1a');
    expect(contrastRatio(t.light, t.dark)).toBeGreaterThan(2);
    expect(logoTones('#2f6fdb').second).not.toBe('#2f6fdb');
  });
});

describe('the site uses sound marks', () => {
  it('every mark in the landing marquee meets the logo rules', async () => {
    const { marqueeProblems } = await import('../src/site/marquee-brands');
    expect(marqueeProblems()).toEqual([]);
  });
});

describe('logoSecond', () => {
  it('is the colour the mark draws its second part in, at 3:1 on the page', async () => {
    const { logoSecond, logoTones } = await import('../src/engine/logo');
    const { contrastRatio } = await import('../src/engine/color');
    const { shuffleLibrary } = await import('../src/library/engine');
    for (let seed = 1; seed <= 40; seed++) {
      const c = shuffleLibrary(seed).tokens.colors;
      const second = logoSecond(c);
      expect(contrastRatio(second, c.bg)).toBeGreaterThanOrEqual(3);
      const drawn = logoTones(c.accent, c.secondary !== c.accent ? c.secondary : undefined).second;
      if (contrastRatio(drawn, c.bg) >= 3) expect(second).toBe(drawn);
    }
  });
});
