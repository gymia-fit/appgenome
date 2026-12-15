import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { apcaContrast, contrastRatio, derivePalette, errorHueFor, oklabDistance, separateHue, STATUS_HUE_GAP, type Hex } from '../src/engine/color';
import { checkDesignRules, designSystem, intentFrom, RULES, type DesignSystem } from '../src/engine/design-rules';
import { generateSpec } from '../src/engine/generate';
import { validateSpec } from '../src/engine/validate';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';

const randomVector = (random: () => number): StyleVector =>
  Object.fromEntries(STYLE_DIMS.map((d) => [d, Math.round(random() * 100) / 100])) as StyleVector;

const randomHex = (random: () => number): Hex =>
  `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}` as Hex;

const systemFor = (v: StyleVector, primary: Hex, scheme: 'dark' | 'light'): DesignSystem => {
  const intent = intentFrom(v);
  return designSystem(intent, derivePalette(primary, scheme, v.warmth, { elevation: intent.elevation }));
};

describe('design rules hold by construction', () => {
  it('600 random brands in both schemes break no rule', () => {
    const random = seededRandom(42);
    const failures: string[] = [];
    for (let i = 0; i < 300; i += 1) {
      const v = randomVector(random);
      const primary = randomHex(random);
      for (const scheme of ['light', 'dark'] as const) {
        for (const f of checkDesignRules(systemFor(v, primary, scheme), scheme)) if (f.level === 'error') failures.push(`${primary} ${scheme}: ${f.message}`);
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });

  it('generated specs pass the validator, design rules included', () => {
    const random = seededRandom(7);
    for (let i = 0; i < 60; i += 1) {
      const spec = generateSpec({ id: `gym-${i}`, name: 'Gym', primary: randomHex(random), vector: randomVector(random), features: { community: true, shop: i % 2 === 0 } }, fitnessCatalog);
      const errors = validateSpec(spec, fitnessCatalog).filter((x) => x.level === 'error');
      expect(errors).toEqual([]);
    }
  });

  it('every rule has an id, a title and a source link', () => {
    const ids = new Set(RULES.map((r) => r.id));
    expect(ids.size).toBe(RULES.length);
    for (const r of RULES) expect(r.source).toMatch(/^https:\/\//);
  });
});

describe('each rule catches its own violation', () => {
  const good = () => systemFor({ energy: 0.5, calm: 0.5, warmth: 0.5, minimalism: 0.5, density: 0.5, community: 0.5, premium: 0.5, playfulness: 0.5 }, '#3366cc', 'light');
  const fires = (system: DesignSystem, rule: string, scheme: 'dark' | 'light' = 'light') =>
    checkDesignRules(system, scheme).some((v) => v.rule === rule);

  it('starts clean', () => expect(checkDesignRules(good(), 'light')).toEqual([]));
  it('apca-body (warning)', () => {
    const v = checkDesignRules({ ...good(), colors: { ...good().colors, onSurfaceMuted: '#9a9a9a' } }, 'light').find((x) => x.rule === 'apca-body');
    expect(v?.level).toBe('warn');
  });
  it('grid-4pt', () => expect(fires({ ...good(), space: [0, 4, 6, 12] }, 'grid-4pt')).toBe(true));
  it('proximity', () => expect(fires({ ...good(), inset: 8 }, 'proximity')).toBe(true));
  it('touch-target', () => expect(fires({ ...good(), size: { ...good().size, button: 36 } }, 'touch-target')).toBe(true));
  it('min-text', () => expect(fires({ ...good(), type: { ...good().type, caption: { size: 10, lineHeight: 14, letterSpacing: 0 } } }, 'min-text')).toBe(true));
  it('type-hierarchy', () => expect(fires({ ...good(), type: { ...good().type, title: { ...good().type.display } } }, 'type-hierarchy')).toBe(true));
  it('line-height', () => expect(fires({ ...good(), type: { ...good().type, body: { size: 16, lineHeight: 18, letterSpacing: 0 } } }, 'line-height')).toBe(true));
  it('nested-radius', () => expect(fires({ ...good(), radius: { sm: 12, md: 8, lg: 4, xl: 2, full: 999 } }, 'nested-radius')).toBe(true));
  it('pill-limit', () => expect(fires({ ...good(), radius: { sm: 20, md: 30, lg: 30, xl: 30, full: 999 } }, 'pill-limit')).toBe(true));
  it('border-or-tone', () => {
    const s = good();
    const flat = { ...s, intent: { ...s.intent, elevation: 'tone' as const }, border: { ...s.border, width: 0 }, colors: { ...s.colors, bg: '#fefefe' as Hex, surface: '#ffffff' as Hex } };
    expect(fires(flat, 'border-or-tone')).toBe(true);
  });
  it('non-text-contrast', () => expect(fires({ ...good(), border: { ...good().border, strong: '#eeeeee' } }, 'non-text-contrast')).toBe(true));
  it('no-pure-black-white', () => expect(fires({ ...good(), colors: { ...good().colors, bg: '#000000' } }, 'no-pure-black-white', 'dark')).toBe(true));
  it('semantic-distinct', () => expect(fires({ ...good(), colors: { ...good().colors, danger: good().colors.brand } }, 'semantic-distinct')).toBe(true));
  it('caps-tracking', () => expect(fires({ ...good(), type: { ...good().type, label: { ...good().type.label, letterSpacing: 0 } } }, 'caps-tracking')).toBe(true));
  it('motion-range', () => expect(fires({ ...good(), motion: { short: 50, medium: 80, long: 900 } }, 'motion-range')).toBe(true));
});

describe('colour rules', () => {
  it('status hues move away from a clashing accent, keeping their side', () => {
    expect(separateHue(25, 35)).toBeCloseTo(5, 5);
    expect(separateHue(150, 140)).toBeCloseTo(170, 5);
    expect(separateHue(150, 300)).toBe(150);
  });

  it('a red or orange brand still gets a danger colour it cannot be confused with', () => {
    for (const brand of ['#e5322d', '#ff4d1a', '#d9480f'] as Hex[]) {
      for (const scheme of ['light', 'dark'] as const) {
        const p = derivePalette(brand, scheme);
        expect(oklabDistance(p.brand, p.danger)).toBeGreaterThanOrEqual(0.095);
        expect(contrastRatio(p.danger, p.bg)).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('error hue follows the Material 2025 table', () => {
    expect(errorHueFor(0)).toBe(12);
    expect(errorHueFor(28)).toBe(12);
    expect(errorHueFor(38)).toBe(22);
    expect(errorHueFor(100)).toBe(32);
    expect(errorHueFor(200)).toBe(22);
    expect(errorHueFor(300)).toBe(12);
  });

  it('APCA matches the reference values', () => {
    expect(apcaContrast('#000000', '#ffffff')).toBeCloseTo(106.04, 1);
    expect(apcaContrast('#ffffff', '#000000')).toBeCloseTo(-107.88, 1);
    expect(apcaContrast('#888888', '#888888')).toBe(0);
  });

  it('dark themes lift a dark brand colour instead of putting it on near-black', () => {
    const dark = derivePalette('#1d3a8a', 'dark');
    expect(contrastRatio(dark.brand, dark.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('tone elevation keeps a visible gap between page and card', () => {
    const p = derivePalette('#2f6fdb', 'light', 0.2, { elevation: 'tone' });
    expect(p.bg).not.toBe(p.surface);
    expect(STATUS_HUE_GAP).toBe(30);
  });
});

describe('intent mapping spreads similar brands apart', () => {
  it('calm cool vs calm warm, intense vs very intense, get different systems', () => {
    const calmCool = intentFrom({ energy: 0.09, calm: 1, warmth: 0.2, minimalism: 0.94, density: 0.25, community: 0.3, premium: 0.2, playfulness: 0.11 });
    const calmWarm = intentFrom({ energy: 0.15, calm: 0.96, warmth: 0.43, minimalism: 0.85, density: 0.27, community: 0.44, premium: 0.19, playfulness: 0.27 });
    expect(calmCool).not.toEqual(calmWarm);
    const strong = intentFrom({ energy: 0.57, calm: 0.41, warmth: 0.3, minimalism: 0.26, density: 0.96, community: 0.41, premium: 0.67, playfulness: 0.21 });
    const stronger = intentFrom({ energy: 0.73, calm: 0.32, warmth: 0.25, minimalism: 0.26, density: 0.97, community: 0.4, premium: 0.56, playfulness: 0.26 });
    expect(strong).not.toEqual(stronger);
  });
});

describe('owner design edits through chat', () => {
  it('"rounder corners", "no borders", "more space" stick through later style edits', async () => {
    const { parseInstruction } = await import('../src/engine/chat');
    const { applyOps } = await import('../src/engine/ops');
    let spec = generateSpec({ id: 'g', name: 'Gym', primary: '#ff4d1a', vector: { energy: 0.8, calm: 0.2, warmth: 0.2, minimalism: 0.2, density: 0.9, community: 0.4, premium: 0.7, playfulness: 0.1 }, features: { community: true, shop: true } }, fitnessCatalog);
    expect(spec.tokens.shape).toBe('sharp');
    for (const msg of ['rounder corners', 'no borders', 'more space', 'make it calmer']) {
      const result = applyOps(spec, parseInstruction(msg, spec, fitnessCatalog).ops, fitnessCatalog);
      expect(result.rejected).toEqual([]);
      spec = result.spec;
    }
    expect([spec.tokens.shape, spec.tokens.elevation, spec.tokens.density]).toEqual(['round', 'tone', 'airy']);
    expect(spec.locks).toContain('design');
  });
});
