import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

/** Walk the import graph from an entry: local files reached and external packages used. */
export const importGraph = (entry: string): { files: string[]; packages: string[] } => {
  const files = new Set<string>();
  const packages = new Set<string>();
  const resolve = (from: string, spec: string): string | null => {
    const base = join(dirname(from), spec);
    for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) if (existsSync(c) && /\.(ts|tsx|json)$/.test(c)) return c;
    return null;
  };
  const visit = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    if (file.endsWith('.json')) return;
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/(?:import|export)[^'"]*?from\s+['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const spec = m[1] ?? m[2] ?? m[3]!;
      if (spec.startsWith('.')) {
        const r = resolve(file, spec);
        if (r) visit(r);
      } else {
        const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!;
        if (!name.startsWith('node:')) packages.add(name);
      }
    }
  };
  visit(entry);
  return { files: [...files].map((f) => relative(process.cwd(), f).replace(/\\/g, '/')).sort(), packages: [...packages].sort() };
};

if (process.argv[1]?.endsWith('deps.ts')) {
  const g = importGraph(join(process.cwd(), 'src/ui.ts'));
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };
  console.log(g.files.length, 'files');
  console.log(g.files.filter((f) => !/archetypes\/ui|engine|runtime/.test(f)).join('\n'));
  console.log(g.packages.map((p) => `${p}@${pkg.dependencies[p] ?? '?'}`).join('\n'));
}
