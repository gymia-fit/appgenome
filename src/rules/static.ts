/**
 * The source rules: scans of the code itself, for what neither the generator nor
 * the rendered screen can see. Pure string functions (no file system), so the
 * tests and `npm run design-lint` share them.
 */

/** Style-ish keys whose numeric value is a design decision (rule no-literals). */
const STYLE_KEYS =
  'width|height|minWidth|minHeight|maxWidth|maxHeight|fontSize|lineHeight|letterSpacing|borderRadius|borderTopLeftRadius|borderTopRightRadius|borderWidth|borderBottomWidth|borderTopWidth|padding|paddingHorizontal|paddingVertical|paddingTop|paddingBottom|paddingLeft|paddingRight|margin|marginHorizontal|marginVertical|marginTop|marginBottom|marginLeft|marginRight|gap|rowGap|columnGap|top|left|right|bottom|shadowRadius|shadowOpacity|elevation|opacity|size|strokeWidth|hitSlop';
const NUMERIC = new RegExp(`\\b(${STYLE_KEYS})\\s*[:=]\\s*\\{?\\s*(-?\\d+(?:\\.\\d+)?)\\b`, 'g');
const HEX = /['"`]#[0-9a-fA-F]{3,8}['"`]/g;

const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/** Code with its string literals emptied: prose about a prop is not the prop. */
const withoutStrings = (code: string) => code.replace(/(['"`])(?:\\.|(?!\1)[^\\\n])*\1/g, "''");

/**
 * Rule no-literals: numeric and hex design values in component code. Allowed:
 * the `allowed` numbers (0, 1, -1: none / full, flex: 1, opacity: 1), percentages,
 * and layout-only keys, which carry no design decision.
 */
export const literalsIn = (source: string, allowed: readonly string[] = ['0', '1', '-1']): string[] => {
  const out: string[] = [];
  const keep = new Set(allowed);
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const m of code.matchAll(NUMERIC)) if (!keep.has(m[2]!)) out.push(`${m[1]}: ${m[2]}`);
  for (const m of code.matchAll(HEX)) out.push(m[0]);
  for (const m of code.matchAll(/fontWeight:\s*['"]\d+['"]/g)) out.push(m[0]);
  for (const m of code.matchAll(/rgba?\(/g)) out.push(m[0]);
  // Spacing comes from roles (theme.ui.space.stack), never a multiplier.
  for (const m of code.matchAll(/theme\.gap\(/g)) out.push(m[0]);
  return out;
};

/** Rule no-font-scale-lock: text that refuses the reader's text size. */
export const fontScaleLocksIn = (source: string): string[] => [...withoutStrings(withoutComments(source)).matchAll(/allowFontScaling\s*=\s*\{\s*false\s*\}|allowFontScaling:\s*false/g)].map((m) => m[0]);

/** Rule placeholder-copy: placeholder words in string literals (comments are free to say TODO). */
export const placeholdersIn = (source: string, words: readonly string[]): string[] => {
  const out: string[] = [];
  const strings = [...withoutComments(source).matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)].map((m) => m[2]!);
  for (const s of strings) {
    const hit = words.find((w) => (w === w.toUpperCase() ? new RegExp(`\\b${w}\\b`).test(s) : s.toLowerCase().includes(w.toLowerCase())));
    if (hit) out.push(`'${s.slice(0, 40)}' (${hit})`);
  }
  return out;
};

/** The rules this file implements (the rulebook test checks the lists agree). */
export const STATIC_RULE_IDS = ['no-literals', 'no-font-scale-lock', 'placeholder-copy'] as const;

/**
 * Style props fed by a module constant that is a bare number (`const BEZEL = 10`
 * then `borderWidth: BEZEL`): a design value hidden behind a name, which
 * literalsIn cannot see. Returns "prop: NAME (value)".
 */
export const designConstantsIn = (source: string): string[] => {
  const consts = new Map<string, string>();
  for (const m of source.matchAll(/^const ([A-Z][A-Z0-9_]*) = (-?[\d_.]+)\s*;/gm)) consts.set(m[1]!, m[2]!);
  const out: string[] = [];
  const PROPS = /\b(border\w*|padding\w*|margin\w*|gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|shadow\w*|elevation|opacity)\s*:\s*([A-Z][A-Z0-9_]*)\b/g;
  for (const m of source.matchAll(PROPS)) if (consts.has(m[2]!)) out.push(`${m[1]}: ${m[2]} (${consts.get(m[2]!)})`);
  return out;
};
