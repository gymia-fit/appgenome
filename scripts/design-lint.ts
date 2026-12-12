/**
 * The source rules (where: static) over the code, with the app's rules:
 *
 *   npm run design-lint                  # appgenome.rules.ts; exit 1 on errors
 *   npm run design-lint -- --strict      # warnings count as errors
 *   npm run design-lint -- --json        # one JSON finding per line
 *   RULES=path/to/rules.ts npm run design-lint
 *
 * Also checks the rule configuration itself (unknown ids, accessibility rules
 * loosened without a reason, overrides out of bounds).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { paramOf, resolveRules, type RuleConfig } from '../src/rules/config';
import { RULEBOOK } from '../src/rules/registry';
import { fontScaleLocksIn, literalsIn, placeholdersIn } from '../src/rules/static';
import type { Severity } from '../src/rules/types';

const args = new Set(process.argv.slice(2));
const STRICT = args.has('--strict');
const JSON_OUT = args.has('--json');

/** Where each source rule looks. Component code holds itself to no-literals; everything to the rest. */
const SCOPES: Readonly<Record<string, readonly string[]>> = {
  // The shop's drawings (art/) and catalogue colourways are data, not interface design (as in tests/shop.test.tsx).
  'no-literals': ['src/archetypes', 'src/site', 'examples/todo', 'examples/shop/App.tsx', 'examples/shop/nav.tsx', 'examples/shop/ui.tsx', 'examples/shop/screens'],
  'no-font-scale-lock': ['src', 'examples', 'App.tsx'],
  'placeholder-copy': ['src/archetypes', 'src/site', 'examples/todo', 'examples/shop', 'App.tsx'],
};

const files = (path: string): string[] => {
  const s = statSync(path);
  if (!s.isDirectory()) return /\.tsx?$/.test(path) ? [path] : [];
  return readdirSync(path).flatMap((n) => (n === 'node_modules' ? [] : files(join(path, n))));
};

const main = async () => {
  const file = resolve(process.env.RULES ?? 'appgenome.rules.ts');
  const config = ((await import(pathToFileURL(file).href)) as { default: RuleConfig }).default;
  const resolved = resolveRules({ app: config });
  const findings: { rule: string; severity: Severity; where: string; message: string }[] = resolved.problems.map((p) => ({ rule: p.rule, severity: (RULEBOOK[p.rule]?.severity ?? 'warn') as Severity, where: file, message: p.message }));
  const levelOf = (id: string) => resolved.rules[id]?.level ?? 'off';
  const scan = (rule: string, find: (source: string) => string[]) => {
    const level = levelOf(rule);
    if (level === 'off') return;
    for (const f of (SCOPES[rule] ?? []).flatMap(files)) for (const hit of find(readFileSync(f, 'utf8'))) findings.push({ rule, severity: level, where: f.replace(/\\/g, '/'), message: hit });
  };
  scan('no-literals', (s) => literalsIn(s, paramOf<readonly string[]>(resolved, 'no-literals', 'allowed')));
  scan('no-font-scale-lock', fontScaleLocksIn);
  scan('placeholder-copy', (s) => placeholdersIn(s, paramOf<readonly string[]>(resolved, 'placeholder-copy', 'words')));

  for (const f of findings) {
    if (JSON_OUT) console.log(JSON.stringify(f));
    else console.log(`${f.severity} [${f.rule}] ${f.where}: ${f.message}\n    fix: ${RULEBOOK[f.rule]?.fix ?? ''}`);
  }
  const errors = findings.filter((f) => f.severity === 'error' || (STRICT && f.severity === 'warn')).length;
  if (!JSON_OUT) console.log(`\n${findings.length} findings, ${errors} errors`);
  process.exitCode = errors ? 1 : 0;
};

void main();
