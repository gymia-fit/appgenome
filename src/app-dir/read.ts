import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppDirEntry, VariantEntry } from './compile';

/** Node only: reads an app directory into entries for compileAppDir. */
const load = async (file: string): Promise<unknown> => {
  const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
  if (mod.default === undefined) throw new Error(`${file} has no default export`);
  return mod.default;
};

type Item = { name: string; config: string; component?: string; variants: { id: string; config: string; component?: string }[] };

/**
 * The .ts files of a blocks/, layouts/ or components/ folder, grouped:
 * `<name>.ts` is an item, `<name>.<variant>.ts` a variant of it (the longest
 * matching name wins, so "01.specials.compact" is a variant of "01.specials"),
 * and a `.tsx` of the same name is each one's component.
 */
export const groupFiles = (dir: string, files: readonly string[]): Item[] => {
  // `<name>.props.ts` may hold the Props type the default and every variant share; it is not a variant.
  const ts = files.filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts') && !f.endsWith('.props.ts')).map((f) => f.slice(0, -3));
  const tsx = new Set(files.filter((f) => f.endsWith('.tsx')).map((f) => f.slice(0, -4)));
  const ownerOf = (name: string) =>
    ts.filter((base) => name.startsWith(`${base}.`) && !name.slice(base.length + 1).includes('.')).sort((a, b) => b.length - a.length)[0];
  const items = new Map<string, Item>();
  for (const name of ts) if (!ownerOf(name)) items.set(name, { name, config: join(dir, `${name}.ts`), component: tsx.has(name) ? join(dir, `${name}.tsx`) : undefined, variants: [] });
  for (const name of ts) {
    const owner = ownerOf(name);
    if (!owner) continue;
    const id = name.slice(owner.length + 1);
    items.get(owner)?.variants.push({ id, config: join(dir, `${name}.ts`), component: tsx.has(name) ? join(dir, `${name}.tsx`) : undefined });
  }
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
};

export const readAppDir = async (root: string): Promise<AppDirEntry[]> => {
  const entries: AppDirEntry[] = [];
  const app = join(root, 'app.ts');
  if (!existsSync(app)) throw new Error(`${root} has no app.ts`);
  entries.push({ file: 'app', value: (await load(app)) as never });

  const variantsOf = async (item: Item): Promise<VariantEntry[]> =>
    Promise.all(item.variants.map(async (v) => ({ id: v.id, value: (await load(v.config)) as never, component: v.component })));

  const walk = async (dir: string, segments: string[]): Promise<void> => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) {
        if (name === 'page.ts') entries.push({ file: 'page', segments, value: (await load(full)) as never });
        if (name === 'rules.ts') entries.push({ file: 'rules', segments, value: (await load(full)) as never });
        continue;
      }
      if (name === 'components' && segments.length === 0) {
        for (const item of groupFiles(full, readdirSync(full)))
          entries.push({ file: 'component', name: item.name, value: (await load(item.config)) as never, component: item.component, variants: await variantsOf(item) });
        continue;
      }
      if (name === 'blocks' || name === 'layouts') {
        for (const item of groupFiles(full, readdirSync(full))) {
          const value = (await load(item.config)) as never;
          entries.push(
            name === 'blocks'
              ? { file: 'block', segments, name: item.name, value, component: item.component, variants: await variantsOf(item) }
              : { file: 'layout', segments, name: item.name, value, component: item.component },
          );
        }
        continue;
      }
      await walk(full, [...segments, name]);
    }
  };
  await walk(root, []);
  return entries;
};
