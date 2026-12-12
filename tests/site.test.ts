import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { brandFromJson, BrandJsonSchema } from '../src/library/brand-json';
import siteBrand from '../src/site/brand.json';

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

  it('has no stylesheet built from fixed colours at load time', () => {
    for (const { f, text } of sources) expect(text, f).not.toMatch(/^const s = StyleSheet\.create/m);
  });
});
