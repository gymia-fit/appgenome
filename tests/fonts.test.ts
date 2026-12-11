import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { typeFitFor } from '../src/engine/catalog';
import { checkDesignRules, systemFor } from '../src/engine/design-rules';
import { FACES, FIT, fitSize, nearestWeight } from '../src/engine/fonts';
import { generateSpec } from '../src/engine/generate';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';

const randomVector = (random: () => number): StyleVector =>
  Object.fromEntries(STYLE_DIMS.map((d) => [d, random()])) as StyleVector;

describe('typefaces', () => {
  it('every pairing names bundled faces, and every bundled weight file exists', () => {
    const files = readFileSync('src/runtime/font-files.ts', 'utf8');
    for (const f of fitnessCatalog.fonts) {
      for (const id of [f.display.family, f.body.family]) {
        expect(FACES[id], `${f.id}: ${id}`).toBeDefined();
        expect(FACES[id]!.weights).toContain(nearestWeight(FACES[id]!, Number(f.display.weight)));
      }
    }
    for (const face of Object.values(FACES)) {
      for (const w of face.weights) {
        const m = files.match(new RegExp(`'(@expo-google-fonts/${face.id}/${w}[A-Za-z]+/[A-Za-z]+_${w}[A-Za-z]+\\.ttf)'`));
        expect(m, `${face.id} ${w}`).not.toBeNull();
        expect(existsSync(`node_modules/${m![1]}`), m![1]).toBe(true);
      }
    }
  });

  it('a wide face gets a smaller headline than a condensed one', () => {
    const opts = { chars: FIT.displayChars, width: FIT.width, lines: 2, caps: true, tracking: 0.06, max: 40 };
    expect(fitSize(FACES['sora'], opts)).toBeLessThan(fitSize(FACES['barlow-condensed'], opts));
  });

  it('600 random gyms: headlines fit in the real face, and the new pairings get used', () => {
    const random = seededRandom(7);
    const used = new Map<string, number>();
    const failures: string[] = [];
    for (let i = 0; i < 600; i += 1) {
      const spec = generateSpec({ id: `g${i}`, name: 'Gym', primary: '#3366cc', vector: randomVector(random) }, fitnessCatalog);
      used.set(spec.tokens.font, (used.get(spec.tokens.font) ?? 0) + 1);
      const system = systemFor(spec.tokens, typeFitFor(fitnessCatalog, spec.tokens.font));
      for (const v of checkDesignRules(system, spec.brand.scheme)) if (v.rule === 'display-fit') failures.push(`${spec.tokens.font}: ${v.message}`);
    }
    expect(failures).toEqual([]);
    for (const f of fitnessCatalog.fonts) expect(used.get(f.id) ?? 0, f.id).toBeGreaterThan(0);
  });
});
