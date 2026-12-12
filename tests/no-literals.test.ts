import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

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
const STYLE_KEYS =
  'width|height|minWidth|minHeight|maxWidth|maxHeight|fontSize|lineHeight|letterSpacing|borderRadius|borderTopLeftRadius|borderTopRightRadius|borderWidth|borderBottomWidth|borderTopWidth|padding|paddingHorizontal|paddingVertical|paddingTop|paddingBottom|paddingLeft|paddingRight|margin|marginHorizontal|marginVertical|marginTop|marginBottom|marginLeft|marginRight|gap|rowGap|columnGap|top|left|right|bottom|shadowRadius|shadowOpacity|elevation|opacity|size|strokeWidth|hitSlop';
const NUMERIC = new RegExp(`\\b(${STYLE_KEYS})\\s*[:=]\\s*\\{?\\s*(-?\\d+(?:\\.\\d+)?)\\b`, 'g');
const HEX = /['"`]#[0-9a-fA-F]{3,8}['"`]/g;
const ALLOWED_NUMBERS = new Set(['0', '1', '-1']);

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.tsx') || path.endsWith('.ts') ? [path] : [];
  });

export const literalsIn = (source: string): string[] => {
  const out: string[] = [];
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const m of code.matchAll(NUMERIC)) if (!ALLOWED_NUMBERS.has(m[2]!)) out.push(`${m[1]}: ${m[2]}`);
  for (const m of code.matchAll(HEX)) out.push(m[0]);
  for (const m of code.matchAll(/fontWeight:\s*['"]\d+['"]/g)) out.push(m[0]);
  for (const m of code.matchAll(/rgba?\(/g)) out.push(m[0]);
  // Spacing comes from roles (theme.ui.space.stack), never a multiplier.
  for (const m of code.matchAll(/theme\.gap\(/g)) out.push(m[0]);
  return out;
};

describe('no hardcoded design values in archetypes', () => {
  it('the scanner catches literals and ignores tokens', () => {
    expect(literalsIn('style={{ width: 40, gap: theme.gap(2), flex: 1, color: "#fff" }}')).toEqual(['width: 40', '"#fff"', 'theme.gap(']);
    expect(literalsIn('<IconTile size={44} />')).toEqual(['size: 44']);
    expect(literalsIn('style={{ padding: 0, opacity: 1 }}')).toEqual([]);
    expect(literalsIn("style={{ fontWeight: '700', gap: theme.gap(2) }}")).toEqual(["fontWeight: '700'", 'theme.gap(']);
  });

  it('every size, spacing, radius, colour and shadow in src/archetypes comes from the theme', () => {
    const found = files(ROOT).flatMap((f) => literalsIn(readFileSync(f, 'utf8')).map((l) => `${f.replace(/\\/g, '/')}  ${l}`));
    expect(found).toEqual([]);
  });
});
