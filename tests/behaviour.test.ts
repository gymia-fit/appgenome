import { describe, expect, it } from 'vitest';
import { controlFor, FIELD_CONTROLS, GLYPH_SHAPE, GLYPH_STYLES, ICON_STROKE_RANGE, ICON_STYLES, iconStrokeOf, MOTION_STYLES, motionFrames, type FieldAsk, type MotionPart } from '../src/engine/behaviour';
import { checkGenome, defaultGenome, developGenome, sampleGenome, type Genome } from '../src/engine/components';
import { PLATFORM_ONLY_OPTIONS } from '../src/engine/platform';
import { TYPE_RATIOS, type DesignIntent } from '../src/engine/design-rules';
import { seededRandom } from '../src/engine/vector';

const INTENTS: DesignIntent[] = (['compact', 'regular', 'airy'] as const).flatMap((density) =>
  (['sharp', 'soft', 'round'] as const).flatMap((shape) =>
    (['border', 'tone', 'shadow'] as const).flatMap((elevation) =>
      (['snappy', 'gentle', 'still'] as const).map((motion) => ({ density, shape, elevation, motion, typeRatio: TYPE_RATIOS[0] })),
    ),
  ),
);

// Seeds differ per intent too: the same seed draws the same options whatever the brand.
const shuffles = (intent: DesignIntent, n: number): Genome[] => Array.from({ length: n }, (_, i) => sampleGenome(intent, seededRandom(INTENTS.indexOf(intent) * 97 + i + 1)));

const ASKS: FieldAsk[] = [
  { kind: 'toggle', applies: 'now' },
  { kind: 'toggle', applies: 'on-save' },
  { kind: 'pick', options: ['Yes', 'No'] },
  { kind: 'pick', options: ['Beginner', 'Intermediate', 'Advanced'] },
  { kind: 'pick', options: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  { kind: 'pick', options: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] },
  { kind: 'multi', options: ['Legs', 'Back', 'Core'] },
  { kind: 'multi', options: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] },
  { kind: 'amount', min: 0, max: 4, step: 1 },
  { kind: 'amount', min: 15, max: 120, step: 5 },
  { kind: 'amount', min: 0, max: 10, step: 1 },
];

describe('behaviour genes', () => {
  it('every default, developed and shuffled genome keeps every rule, motion and field rules included', () => {
    for (const intent of INTENTS) {
      const label = JSON.stringify(intent);
      expect(checkGenome(defaultGenome(intent), intent), label).toEqual([]);
      expect(checkGenome(developGenome(intent, seededRandom(7)), intent), label).toEqual([]);
      for (const g of shuffles(intent, 3)) expect(checkGenome(g, intent), label).toEqual([]);
    }
  });

  it('shuffles explore the catalogue: every control and every motion style turns up somewhere', () => {
    const seen = new Map<string, Set<string>>();
    for (const intent of INTENTS)
      for (const g of shuffles(intent, 4))
        for (const group of ['field', 'motion', 'icon', 'glyph'])
          for (const [gene, v] of Object.entries(g[group]!)) {
            const key = `${group}.${gene}`;
            seen.set(key, (seen.get(key) ?? new Set()).add(v));
          }
    for (const [gene, options] of Object.entries(FIELD_CONTROLS)) expect([...seen.get(`field.${gene}`)!].sort(), gene).toEqual([...options].sort());
    // Options made for one platform (the Android ripple) never turn up without one.
    const neutral = (gene: string, options: readonly string[]) => options.filter((o) => !PLATFORM_ONLY_OPTIONS.motion?.[gene]?.[o]);
    for (const [gene, options] of Object.entries(MOTION_STYLES)) expect([...seen.get(`motion.${gene}`)!].sort(), gene).toEqual(neutral(gene, options).sort());
    for (const [gene, options] of Object.entries(ICON_STYLES)) expect([...seen.get(`icon.${gene}`)!].sort(), gene).toEqual([...options].sort());
    for (const [gene, options] of Object.entries(GLYPH_STYLES)) expect([...seen.get(`glyph.${gene}`)!].sort(), gene).toEqual([...options].sort());
  });

  it('glyphs vary between brands and keep the brand shape and the icon family', () => {
    const chats = new Set<string>();
    for (const intent of INTENTS)
      for (const g of shuffles(intent, 4)) {
        chats.add(g.glyph!.chat!);
        for (const [meaning, option] of Object.entries(g.glyph!)) {
          const shape = (GLYPH_SHAPE as Record<string, Record<string, string>>)[meaning]![option];
          if (intent.shape === 'sharp') expect(shape, `${option} ${meaning}`).not.toBe('round');
          if (intent.shape === 'round') expect(shape, `${option} ${meaning}`).not.toBe('square');
          if (g.icon!.family === 'square') expect(shape, `${option} ${meaning}`).not.toBe('round');
        }
        if (g.icon!.family === 'round') expect(g.glyph!.profile).toBe('circle');
        if (g.icon!.family === 'square') expect(g.glyph!.profile).toBe('square');
        expect(g.glyph!.play).toBe(g.glyph!.close);
      }
    expect(chats.size).toBeGreaterThan(2);
  });

  it('icons follow the brand: square ends only when sharp, framed glyphs match the avatars, weights stay readable', () => {
    for (const intent of INTENTS)
      for (const g of shuffles(intent, 4)) {
        const i = g.icon!;
        if (intent.shape !== 'sharp') expect(i.ends).toBe('round');
        if (i.family === 'round') expect(g.avatar!.shape).not.toBe('square');
        if (i.family === 'square') expect(g.avatar!.shape).not.toBe('circle');
        if (intent.density === 'compact') expect(i.weight).not.toBe('light');
      }
    for (const base of [1.75, 2, 2.25])
      for (const w of ICON_STYLES.weight) {
        const stroke = iconStrokeOf(base, w);
        expect(stroke).toBeGreaterThanOrEqual(ICON_STROKE_RANGE[0]);
        expect(stroke).toBeLessThanOrEqual(ICON_STROKE_RANGE[1]);
      }
    expect(iconStrokeOf(2, 'light')).toBeLessThan(iconStrokeOf(2, 'regular'));
    expect(iconStrokeOf(2, 'bold')).toBeGreaterThan(iconStrokeOf(2, 'regular'));
  });

  it('motion styles follow the brand: bounce only when round, no growing when sharp, sinking only with shadows', () => {
    for (const intent of INTENTS)
      for (const g of shuffles(intent, 4)) {
        const m = g.motion!;
        if (intent.shape !== 'round') expect(m.select).not.toBe('pop');
        if (intent.shape === 'sharp') expect([m.enter, m.expand, m.overlay]).not.toContain('scale');
        if (intent.elevation !== 'shadow') expect(m.press).not.toBe('sink');
        if (intent.density === 'compact') expect(m.stagger).toBe('together');
      }
  });
});

describe('a question picks its control', () => {
  const brands = INTENTS.flatMap((intent) => shuffles(intent, 2));

  it('every question gets a control with every brand, and only one the question allows', () => {
    for (const g of brands)
      for (const ask of ASKS) {
        const c = controlFor(g, ask);
        expect(c.allowed.length, JSON.stringify(ask)).toBeGreaterThan(0);
        expect(c.allowed).toContain(c.control);
      }
  });

  it('follows the rules of each control', () => {
    for (const g of brands) {
      expect(controlFor(g, { kind: 'toggle', applies: 'now' }).control).not.toBe('checkbox');
      expect(controlFor(g, { kind: 'toggle', applies: 'on-save' }).control).not.toBe('switch');
      expect(controlFor(g, ASKS[2]!).control).not.toBe('select');
      expect(controlFor(g, ASKS[5]!).control).toBe('select');
      expect(controlFor(g, ASKS[7]!).control).toBe('checks');
      expect(controlFor(g, ASKS[8]!).control).toBe('stepper');
      expect(controlFor(g, ASKS[9]!).control).toBe('slider');
      expect(controlFor(g, { kind: 'pick', options: ['Morning classes', 'Evening classes'] }).control).not.toBe('segmented');
    }
  });

  it("uses the brand's preference when the question allows it, and says why when not", () => {
    const g: Genome = { field: { toggle: 'checkbox', pick: 'segmented', multi: 'chips', amount: 'stepper' } };
    expect(controlFor(g, { kind: 'toggle', applies: 'on-save' })).toMatchObject({ control: 'checkbox', because: [] });
    const now = controlFor(g, { kind: 'toggle', applies: 'now' });
    expect(now.control).toBe('switch');
    expect(now.because).toEqual(['acts at once, so not a checkbox']);
    expect(controlFor(g, ASKS[3]!).control).toBe('segmented');
  });

  it('the same question gets different controls from different brands', () => {
    // A setting is always a switch or checkbox now (settings-switch); a filter toggle still varies.
    const filter: FieldAsk = { kind: 'toggle', applies: 'now', use: 'filter' };
    for (const ask of [filter, ASKS[3]!, ASKS[6]!, ASKS[10]!]) expect(new Set(brands.map((g) => controlFor(g, ask).control)).size, JSON.stringify(ask)).toBeGreaterThan(1);
  });
});

describe('field intent', () => {
  const brands = INTENTS.flatMap((intent) => [defaultGenome(intent), developGenome(intent, seededRandom(3)), ...shuffles(intent, 2)]);
  const sliderFirst: Genome = { field: { amount: 'slider' } };
  const chipFirst: Genome = { field: { toggle: 'chip' } };

  it('a count of 1 to 10 is a stepper for every brand density and shape (counts-step)', () => {
    const count: FieldAsk = { kind: 'amount', min: 1, max: 10, step: 1, use: 'count' };
    for (const g of [...brands, sliderFirst]) expect(controlFor(g, count).control, JSON.stringify(g.field)).toBe('stepper');
    // A wide count still never slides.
    expect(controlFor(sliderFirst, { kind: 'amount', min: 0, max: 100, step: 1, use: 'count' }).control).toBe('stepper');
    // A measure keeps the brand's choice.
    expect(controlFor(sliderFirst, { kind: 'amount', min: 1, max: 10, step: 1 }).control).toBe('slider');
    expect(controlFor(sliderFirst, count).because).toEqual(['a count, so a stepper']);
  });

  it('a setting toggle is never a chip; a filter toggle may be (settings-switch)', () => {
    for (const g of [...brands, chipFirst])
      for (const applies of ['now', 'on-save'] as const) {
        expect(controlFor(g, { kind: 'toggle', applies }).control).not.toBe('chip');
        expect(controlFor(g, { kind: 'toggle', applies, use: 'setting' }).control).not.toBe('chip');
      }
    expect(controlFor(chipFirst, { kind: 'toggle', applies: 'now', use: 'filter' }).control).toBe('chip');
  });

  it('seven short sizes are chips on a brand that prefers radio rows (short-labels-chip)', () => {
    const sizes: FieldAsk = { kind: 'pick', options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'] };
    const radio: Genome = { field: { pick: 'radio' } };
    expect(controlFor(radio, sizes)).toMatchObject({ control: 'chips', preferred: 'radio' });
    // Long labels, or few options, keep the radio rows.
    expect(controlFor(radio, { kind: 'pick', options: ['Standard', 'Express', 'Next day', 'Collect', 'Locker', 'Courier'] }).control).toBe('radio');
    expect(controlFor(radio, { kind: 'pick', options: ['S', 'M', 'L'] }).control).toBe('radio');
  });
});

describe('motion frames', () => {
  const k = { distance: 12, nudge: 4, pressScale: 0.97, pressDim: 0.7 };
  const parts = Object.keys(MOTION_STYLES).filter((p) => p !== 'stagger') as MotionPart[];

  it('arrivals end exactly at rest, and press starts at rest', () => {
    for (const part of parts)
      for (const style of MOTION_STYLES[part]) {
        const f = motionFrames(part, style, k);
        const rest = part === 'press' ? 0 : 1;
        expect(Object.keys(f).length, `${part} ${style}`).toBeGreaterThan(0);
        if (f.opacity) expect(f.opacity[rest]).toBe(1);
        if (f.translateY) expect(f.translateY[rest]).toBe(0);
        if (f.scale) expect(f.scale[rest]).toBe(1);
        if (f.scaleY) expect(f.scaleY[rest]).toBe(1);
      }
  });

  it('never zooms: scales stay within a tenth of full size', () => {
    for (const part of parts)
      for (const style of MOTION_STYLES[part]) {
        const f = motionFrames(part, style, k);
        for (const s of [f.scale, f.scaleY]) if (s) for (const v of s) expect(Math.abs(v - 1)).toBeLessThanOrEqual(0.1);
      }
  });

  it('styles differ: no two styles of one part move the same way', () => {
    for (const part of parts) {
      const all = MOTION_STYLES[part].map((s) => JSON.stringify(motionFrames(part, s, k)));
      expect(new Set(all).size, part).toBe(all.length);
    }
  });
});

describe('pager (step indicator) variants', () => {
  it('brands draw different pagers, every part turns up, and the designer rules hold', () => {
    const seen = new Map<string, Set<string>>();
    const combos = new Set<string>();
    for (const intent of INTENTS)
      for (const g of shuffles(intent, 4)) {
        const p = g['step-indicator']!;
        combos.add(JSON.stringify(p));
        for (const [gene, v] of Object.entries(p)) seen.set(gene, (seen.get(gene) ?? new Set()).add(v));
        if (intent.shape === 'sharp') expect(p.style).not.toBe('dots');
        if (intent.shape === 'round') expect(p.style).not.toBe('dashes');
        if (intent.motion === 'still') expect(['stretch', 'grow']).not.toContain(p.marker);
        if (p.style === 'bar') expect(p.marker).not.toBe('ring');
        if (p.marker === 'sub') expect(['underline', 'sub']).toContain(g.tabs!.indicator);
        if (p.marker === 'ring') expect(g.radio!.style).toBe('ring');
        if ((p.style === 'dots' || p.style === 'dashes') && p.marker === 'solid') expect(p.trail).toBe('current');
      }
    for (const gene of ['style', 'marker', 'trail', 'caption']) expect(seen.get(gene)!.size, gene).toBeGreaterThan(1);
    expect(seen.get('marker')!.size).toBe(5);
    expect(combos.size).toBeGreaterThan(10);
  });
});

describe('selection controls (tabs, segmented, tab bar)', () => {
  const FAMILY: Record<string, string> = { pill: 'fill', tonal: 'fill', outline: 'fill', solid: 'fill', underline: 'line', sub: 'line', topline: 'line', bar: 'line', dot: 'dot', bold: 'dot' };
  it('every indicator turns up, and one brand marks selection in one family', () => {
    const seen = new Map<string, Set<string>>();
    for (const intent of INTENTS)
      for (const g of shuffles(intent, 6)) {
        for (const id of ['tabs', 'segmented', 'tab-bar', 'side-nav'])
          for (const [gene, v] of Object.entries(g[id]!)) seen.set(`${id}.${gene}`, (seen.get(`${id}.${gene}`) ?? new Set()).add(v));
        const t = g.tabs!.indicator!;
        const b = g['tab-bar']!.indicator!;
        if (t !== 'dot' && b !== 'dot') expect(FAMILY[t], `${t} tabs, ${b} bar`).toBe(FAMILY[b]);
        if (t === 'underline') expect(g.tabs!.track).toBe('line');
        const n = g['side-nav']!;
        // Two levels of navigation: the side menu marks its page unlike the top-level links (rule nav-levels-distinct).
        if (FAMILY[n.indicator!] !== 'dot' && FAMILY[t] !== 'dot') expect(FAMILY[n.indicator!], `${n.indicator} menu, ${t} tabs`).not.toBe(FAMILY[t]);
        // Bold alone marks the current page only under small-capital titles (rule side-nav-current-unlike-title).
        if (n.indicator === 'bold') expect(n.header).toBe('caps');
        if (intent.elevation === 'shadow') expect(n.rail).toBe('none');
        if (g.segmented!.mark === 'check') expect(g.segmented!.style).toBe('outlined');
        if (g['tab-bar']!.icon === 'fill-active') expect(['pill', 'solid']).not.toContain(b);
        if (intent.shape === 'sharp') expect([t, b, g.segmented!.mark]).not.toContain('dot');
      }
    expect(seen.get('tabs.indicator')!.size).toBe(6);
    expect(seen.get('segmented.style')!.size).toBe(4);
    expect(seen.get('segmented.mark')!.size).toBe(3);
    expect(seen.get('tab-bar.indicator')!.size).toBe(5);
    expect(seen.get('tab-bar.icon')!.size).toBe(2);
    expect(seen.get('side-nav.indicator')!.size).toBe(6);
    expect(seen.get('side-nav.header')!.size).toBe(3);
  });
});
