import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { API_PATH, DEPS_PATH, renderApi, renderDeps } from '../scripts/docs';
import { importGraph } from '../scripts/deps';
import { COMPONENTS } from '../src/engine/components';
import { COMPONENT_DOCS, SETUP } from '../src/docs/content';
import { RECIPES } from '../src/docs/recipes';
import { SKELETON_JSON } from '../src/domain/fitness/brand';
import api from '../src/docs/api.json';

const ROOT = process.cwd();
const SLOW = 120_000;

describe('docs', () => {
  it('every component has a page and every documented export exists', () => {
    for (const c of COMPONENTS) {
      const doc = COMPONENT_DOCS[c.id];
      expect(doc, c.id).toBeDefined();
      for (const e of doc!.exports) expect((api as Record<string, unknown>)[e], `${c.id} ${e}`).toBeDefined();
    }
  });

  it('every usage snippet compiles against the public API', () => {
    const dir = join(ROOT, 'node_modules/.cache/docs-snippets');
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const snippets: Record<string, string> = { ...Object.fromEntries(Object.entries(COMPONENT_DOCS).map(([id, d]) => [id, d.usage])), 'setup-provider': SETUP.provider, 'setup-theming': SETUP.theming, 'setup-from-json': SETUP.fromJson, 'setup-pin': SETUP.pin, ...Object.fromEntries(RECIPES.map((r) => [`recipe-${r.id}`, r.code])) };
    writeFileSync(join(dir, 'brand.json'), JSON.stringify(SKELETON_JSON));
    const files = Object.entries(snippets).map(([id, code]) => {
      const f = join(dir, `${id}.tsx`);
      writeFileSync(f, code);
      return f;
    });
    const config = ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, ROOT);
    const program = ts.createProgram(files, { ...parsed.options, noEmit: true, baseUrl: ROOT, paths: { appgenome: ['src/ui.ts'] } });
    const errors = files.flatMap((f) =>
      ts.getPreEmitDiagnostics(program, program.getSourceFile(f)).map((d) => `${f.split(/[\\/]/).pop()}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`),
    );
    expect(errors).toEqual([]);
  }, SLOW);

  it('props tables and the dependency list are generated from the code and up to date (npm run docs)', () => {
    const lf = (t: string) => t.replace(/\r\n/g, '\n');
    expect(lf(readFileSync(API_PATH, 'utf8'))).toBe(renderApi());
    expect(lf(readFileSync(DEPS_PATH, 'utf8'))).toBe(renderDeps());
  }, SLOW);

  it('the public entry never reaches the demo apps, the website or fitness demo data', () => {
    const { files } = importGraph(join(ROOT, 'src/ui.ts'));
    for (const f of files) expect(f, f).not.toMatch(/src\/(apps|site|studio|skeleton)\/|archetypes\/screens|domain\/fitness\/(demo|backend|session)/);
  });

  it('the folders the install deletes (site, skeleton) are imported by nothing that stays', () => {
    const removed = /^src\/(site|skeleton)\//;
    const kept = (readdirSync(join(ROOT, 'src'), { recursive: true }) as string[])
      .map((f) => `src/${f.replace(/\\/g, '/')}`)
      .filter((f) => /\.tsx?$/.test(f) && !removed.test(f));
    const offenders = kept.filter((f) => {
      const code = readFileSync(join(ROOT, f), 'utf8');
      const dir = f.split('/').slice(0, -1);
      return [...code.matchAll(/from '(\.[^']+)'/g)].some(([, spec = '']) => {
        const parts = [...dir];
        for (const seg of spec.split('/')) seg === '..' ? parts.pop() : seg !== '.' && parts.push(seg);
        return removed.test(`${parts.join('/')}/`);
      });
    });
    expect(offenders).toEqual([]);
  });

  it('the install steps delete exactly those folders', () => {
    expect(SETUP.install({})).toContain('npx rimraf src/appgenome/site src/appgenome/skeleton');
  });

  it('every card that holds list rows is a list card, so rows keep the side inset', () => {
    const sources = (readdirSync(join(ROOT, 'src'), { recursive: true }) as string[])
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => [f, readFileSync(join(ROOT, 'src', f), 'utf8')] as const);
    const snippets = Object.entries(COMPONENT_DOCS).map(([id, d]) => [`docs:${id}`, d.usage] as const);
    const offenders = [...sources, ...snippets].flatMap(([name, code]) =>
      code.split('<Card').slice(1).flatMap((chunk) => {
        const open = chunk.slice(0, chunk.indexOf('>'));
        const body = chunk.slice(0, chunk.indexOf('</Card>'));
        return body.includes('<ListRow') && !/\blist\b/.test(open) ? [`${name}: <Card${open}>`] : [];
      }),
    );
    expect(offenders).toEqual([]);
  });
});
