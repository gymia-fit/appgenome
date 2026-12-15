import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { brandFromJson, BrandJsonSchema } from '../src/domain/fitness/brand';
import siteBrand from '../src/site/brand.json';
import { designConstantsIn, literalsIn } from '../src/rules/static';

const SITE = join(__dirname, '..', 'src', 'site');
const sources = readdirSync(SITE)
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => ({ f, text: readFileSync(join(SITE, f), 'utf8') }));

describe('the website is an App Genome app', () => {
  it('is generated from its own brand JSON', () => {
    const spec = brandFromJson(BrandJsonSchema.parse(siteBrand));
    expect(spec.brand.name).toBe('App Genome');
    expect(spec.brand.scheme).toBe('dark');
  });

  it('picks no colour of its own: every colour comes from the site theme', () => {
    const found = sources.flatMap(({ f, text }) =>
      text
        .split('\n')
        .map((line, i) => ({ line: line.replace(/\/[^/\n]*\/[gimsuy]*\.test\(/g, ''), at: `${f}:${i + 1}` }))
        .filter(({ line }) => /['"]#[0-9a-f]{3,8}['"]/i.test(line) || /rgba?\(/.test(line))
        .map(({ at }) => at),
    );
    expect(found).toEqual([]);
  });

  it('picks no size, border, radius, spacing or shadow of its own: the library decides them', () => {
    const found = sources.flatMap(({ f, text }) => [...literalsIn(text), ...designConstantsIn(text)].map((l) => `${f}  ${l}`));
    expect(found).toEqual([]);
  });

  it('has no stylesheet built from fixed colours at load time', () => {
    for (const { f, text } of sources) expect(text, f).not.toMatch(/^const s = StyleSheet\.create/m);
  });
});

describe('site logo', () => {
  it('a shuffled site gets a different logo; the same brand always the same one', async () => {
    const { logoFor } = await import('../src/engine/logo');
    const { shuffleLibrary } = await import('../src/library/engine');
    const markOf = (seed: number) => {
      const spec = shuffleLibrary(seed);
      return logoFor(spec.fingerprint, spec.brand.vector);
    };
    const marks = Array.from({ length: 12 }, (_, i) => JSON.stringify(markOf(i + 2)));
    expect(new Set(marks).size).toBeGreaterThanOrEqual(8);
    expect(markOf(5)).toEqual(markOf(5));
    // Twelve whole-library shuffles: seconds alone, longer when every test file runs at once.
  }, 30_000);
});

describe('the AI test page', () => {
  it('shows the prompt the models were given, word for word', async () => {
    const { FERN, PENNY } = await import('../src/site/ai-test');
    expect(PENNY.prompt).toBe(readFileSync(join(__dirname, '..', 'experiments', 'penny', 'PROMPT.md'), 'utf8').trimEnd());
    expect(FERN.prompt).toBe(readFileSync(join(__dirname, '..', 'experiments', 'fern', 'PROMPT.md'), 'utf8').trimEnd());
  });
});
