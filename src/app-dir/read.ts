import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppDirEntry } from './compile';

/** Node only: reads an app directory into entries for compileAppDir. */
const load = async (file: string): Promise<unknown> => {
  const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
  if (mod.default === undefined) throw new Error(`${file} has no default export`);
  return mod.default;
};

export const readAppDir = async (root: string): Promise<AppDirEntry[]> => {
  const entries: AppDirEntry[] = [];
  const app = join(root, 'app.ts');
  if (!existsSync(app)) throw new Error(`${root} has no app.ts`);
  entries.push({ file: 'app', value: (await load(app)) as never });

  const walk = async (dir: string, segments: string[]): Promise<void> => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) {
        if (name === 'page.ts') entries.push({ file: 'page', segments, value: (await load(full)) as never });
        if (name === 'rules.ts') entries.push({ file: 'rules', segments, value: (await load(full)) as never });
        continue;
      }
      if (name === 'components' && segments.length === 0) {
        for (const f of readdirSync(full).sort()) {
          if (!f.endsWith('.ts') || f.endsWith('.d.ts')) continue;
          const id = basename(f, '.ts');
          const tsx = join(full, `${id}.tsx`);
          entries.push({ file: 'component', name: id, value: (await load(join(full, f))) as never, component: existsSync(tsx) ? tsx : undefined });
        }
        continue;
      }
      if (name === 'blocks' || name === 'layouts') {
        for (const f of readdirSync(full).sort()) {
          if (!f.endsWith('.ts') || f.endsWith('.d.ts')) continue;
          const id = basename(f, '.ts');
          const tsx = join(full, `${id}.tsx`);
          const component = existsSync(tsx) ? tsx : undefined;
          const value = (await load(join(full, f))) as never;
          entries.push(name === 'blocks' ? { file: 'block', segments, name: id, value, component } : { file: 'layout', segments, name: id, value, component });
        }
        continue;
      }
      await walk(full, [...segments, name]);
    }
  };
  await walk(root, []);
  return entries;
};

