/**
 * Starts a variant of a block or component, for a developer or an AI.
 *
 *   npm run app:variant -- <app dir> <target> <variant> [--ai] [--model <name>] [--prompt "<request>"]
 *
 * <target> is the block or component without .ts, e.g. components/next-class
 * or home/blocks/streak. Writes <target>.<variant>.ts (defineVariant) and
 * <target>.<variant>.tsx (a stub with the brief on top), and prints the brief:
 * hand it to an AI as is, or follow it yourself. An --ai variant is written
 * with reviewed: false and stays out of every app until a person reviews it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { propsType, variantBrief } from '../src/app-dir/brief';
import type { BlockConfig } from '../src/app-dir/define';

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const importPath = (from: string, to: string) => {
  const r = relative(dirname(from), to).replace(/\\/g, '/').replace(/\.tsx?$/, '').replace(/\/index$/, '');
  return r.startsWith('.') ? r : `./${r}`;
};
const pascal = (s: string) => s.replace(/^\d+\./, '').replace(/(^|[-_.])(\w)/g, (_, __, c: string) => c.toUpperCase());

const main = async () => {
  const [dirArg, target, variant] = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !['--model', '--prompt'].includes(all[i - 1] ?? ''));
  if (!dirArg || !target || !variant) throw new Error('usage: app:variant <app dir> <target> <variant> [--ai] [--model <name>] [--prompt "<request>"]');
  if (!/^[a-z][a-z0-9-]*$/.test(variant)) throw new Error('variant ids are lowercase letters, digits and dashes');
  const base = resolve(dirArg, target);
  if (!existsSync(`${base}.ts`)) throw new Error(`${target}.ts not found in ${dirArg}`);
  const configFile = `${base}.${variant}.ts`;
  const componentFile = `${base}.${variant}.tsx`;
  if (existsSync(configFile) || existsSync(componentFile)) throw new Error(`variant "${variant}" already exists`);

  const config = ((await import(pathToFileURL(`${base}.ts`).href)) as { default: BlockConfig & { about?: string } }).default;
  const ai = process.argv.includes('--ai');
  const prompt = arg('--prompt');
  const model = arg('--model');
  const name = target.split('/').at(-1)!;
  const brief = variantBrief({
    name,
    path: target,
    config,
    variant,
    variantConfig: { prompt },
    baseSource: existsSync(`${base}.tsx`) ? readFileSync(`${base}.tsx`, 'utf8') : undefined,
  });

  const fields = [
    `author: '${ai ? 'ai' : 'developer'}'`,
    ...(ai ? ['reviewed: false'] : []),
    `describe: 'TODO: what is different in this variant'`,
    'style: {}',
    ...(prompt ? [`prompt: ${JSON.stringify(prompt)}`] : []),
    ...(model ? [`model: ${JSON.stringify(model)}`] : []),
  ];
  writeFileSync(configFile, `import { defineVariant } from '${importPath(configFile, resolve('src/app-dir/index.ts'))}';\n\nexport default defineVariant({\n${fields.map((f) => `  ${f},`).join('\n')}\n});\n`);
  writeFileSync(
    componentFile,
    `/*\n${brief.split('\n').filter((l) => !l.startsWith('```')).map((l) => ` * ${l}`.trimEnd()).join('\n')}\n */\nimport { Card } from '${importPath(componentFile, resolve('src/ui.ts'))}';\n\n${propsType(config.props)}\n\nexport default function ${pascal(name)}${pascal(variant)}(_props: Props) {\n  // TODO: draw this variant from the brief above.\n  return <Card>{null}</Card>;\n}\n`,
  );
  console.log(`wrote ${relative(process.cwd(), configFile)} and ${relative(process.cwd(), componentFile)}\n`);
  console.log(brief);
};

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
