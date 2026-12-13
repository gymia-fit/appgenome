import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { designConstantsIn, literalsIn } from '../src/rules/static';

/**
 * Archetypes may only read design tokens. Every size, radius, spacing,
 * colour, opacity and shadow comes from the theme, which derives it from
 * the brand's intents and palette and checks it against the design rules.
 *
 * This scans style-ish props in src/archetypes for numeric and hex literals.
 * Allowed: 0 and 1 (none / full, flex: 1, opacity: 1), percentages, and the
 * layout-only keys below, which carry no design decision.
 */

const ROOT = 'src/archetypes';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.tsx') || path.endsWith('.ts') ? [path] : [];
  });

describe('no hardcoded design values in archetypes', () => {
  it('the scanner catches literals and ignores tokens', () => {
    expect(literalsIn('style={{ width: 40, gap: theme.gap(2), flex: 1, color: "#fff" }}')).toEqual(['width: 40', '"#fff"', 'theme.gap(']);
    expect(literalsIn('<IconTile size={44} />')).toEqual(['size: 44']);
    expect(literalsIn('style={{ padding: 0, opacity: 1 }}')).toEqual([]);
    expect(literalsIn("style={{ fontWeight: '700', gap: theme.gap(2) }}")).toEqual(["fontWeight: '700'", 'theme.gap(']);
  });

  it('every size, spacing, radius, colour and shadow in src/archetypes comes from the theme', () => {
    const found = files(ROOT).flatMap((f) => { const text = readFileSync(f, 'utf8'); return [...literalsIn(text), ...designConstantsIn(text)].map((l) => `${f.replace(/\\/g, '/')}  ${l}`); });
    expect(found).toEqual([]);
  });
});
