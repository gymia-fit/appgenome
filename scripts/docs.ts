import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { importGraph } from './deps';

/**
 * Generates the reference data the docs site shows, from the code itself:
 *  - src/docs/api.json: every component exported by src/ui.ts with its props
 *    (name, type, required, default, description) read from the TypeScript types
 *  - src/docs/deps.json: the packages the public entry imports, with versions
 * `npm run docs` rewrites them; a test fails when they are stale.
 */

export type PropDoc = { name: string; type: string; required: boolean; default?: string; description?: string };
export type ApiDoc = Record<string, { kind: 'component' | 'function' | 'hook'; props: PropDoc[]; description?: string; source: string }>;

const ROOT = process.cwd();

const defaultsOf = (decl: ts.Node | undefined): Record<string, string> => {
  const out: Record<string, string> = {};
  let fn: ts.Node | undefined = decl;
  if (fn && ts.isVariableDeclaration(fn)) fn = fn.initializer;
  // memo(Component): the defaults live on the wrapped function.
  if (fn && ts.isCallExpression(fn) && fn.expression.getText() === 'memo') fn = fn.arguments[0];
  if (fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn) || ts.isFunctionDeclaration(fn))) {
    const p = fn.parameters[0];
    if (p && ts.isObjectBindingPattern(p.name))
      for (const el of p.name.elements) if (el.initializer && ts.isIdentifier(el.propertyName ?? el.name)) out[(el.propertyName ?? el.name).getText()] = el.initializer.getText().replace(/\s+/g, ' ');
  }
  return out;
};

// Line endings differ by checkout (CRLF on Windows): normalise so the output is identical everywhere.
/**
 * Doc comments wrap at the source's column limit; the docs and the skill show them as
 * flowing text. A single line break becomes a space; a blank line (a new paragraph) and a
 * line that starts a list item ("- ", "* ", "1. ") stay.
 */
export const reflow = (text: string): string =>
  text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((para) => para.replace(/\n(?!\s*(?:[-*]\s|\d+\.\s))\s*/g, ' '))
    .join('\n\n')
    .trim();

const docOf = (sym: ts.Symbol, checker: ts.TypeChecker) => reflow(ts.displayPartsToString(sym.getDocumentationComment(checker))) || undefined;

export const buildApi = (): ApiDoc => {
  const config = ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, ROOT);
  const program = ts.createProgram([join(ROOT, 'src/ui.ts')], parsed.options);
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(join(ROOT, 'src/ui.ts'))!;
  const out: ApiDoc = {};
  for (const exp of checker.getExportsOfModule(checker.getSymbolAtLocation(entry)!)) {
    const sym = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const decl = sym.valueDeclaration;
    if (!decl) continue;
    const type = checker.getTypeOfSymbolAtLocation(sym, decl);
    const sig = type.getCallSignatures()[0];
    if (!sig) continue;
    const name = exp.getName();
    const kind = name.startsWith('use') ? 'hook' : /^[A-Z]/.test(name) ? 'component' : 'function';
    const param = sig.getParameters()[0];
    const defaults = defaultsOf(decl);
    const props: PropDoc[] = [];
    if (param && kind === 'component') {
      const pType = checker.getTypeOfSymbolAtLocation(param, decl);
      for (const p of pType.getProperties()) {
        const pDecl = p.valueDeclaration ?? p.declarations?.[0];
        const t = pDecl ? checker.getTypeOfSymbolAtLocation(p, pDecl) : checker.getTypeOfSymbol(p);
        const required = !(p.flags & ts.SymbolFlags.Optional);
        // The type as written reads best (StyleProp<ViewStyle>, not its expansion); fall back to the checker's.
        const written = pDecl && (ts.isPropertySignature(pDecl) || ts.isPropertyDeclaration(pDecl)) && pDecl.type ? pDecl.type.getText().replace(/\s+/g, ' ') : null;
        let typeText = written ?? checker.typeToString(required ? t : checker.getNonNullableType(t), undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope);
        if (typeText.length > 90) typeText = `${typeText.slice(0, 87)}…`;
        props.push({ name: p.getName(), type: typeText, required, ...(defaults[p.getName()] ? { default: defaults[p.getName()] } : {}), ...(docOf(p, checker) ? { description: docOf(p, checker) } : {}) });
      }
      props.sort((a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name));
    }
    out[name] = { kind, props, ...(docOf(sym, checker) ? { description: docOf(sym, checker) } : {}), source: decl.getSourceFile().fileName.slice(ROOT.length + 1).replace(/\\/g, '/') };
  }
  return out;
};

export const buildDeps = (): Record<string, string> => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  const { packages } = importGraph(join(ROOT, 'src/ui.ts'));
  return Object.fromEntries(packages.filter((p) => p !== 'react' && p !== 'react-native').map((p) => [p, pkg.dependencies[p] ?? '*']));
};

const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
export const API_PATH = 'src/docs/api.json';
export const DEPS_PATH = 'src/docs/deps.json';
export const renderApi = () => json(buildApi());
export const renderDeps = () => json(buildDeps());

if (process.argv[1]?.endsWith('docs.ts')) {
  writeFileSync(API_PATH, renderApi());
  writeFileSync(DEPS_PATH, renderDeps());
  const api = JSON.parse(readFileSync(API_PATH, 'utf8')) as ApiDoc;
  console.log(Object.keys(api).length, 'exports;', Object.values(api).reduce((n, a) => n + a.props.length, 0), 'props');
}
