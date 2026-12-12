/**
 * npm run usage
 *
 * Which library components each example app really uses: the names it
 * imports from src/, mapped to components through the docs' export lists,
 * plus everything those components are built from (their `uses`). Written to
 * examples/<app>/components.json; the site's network shows only these. A test
 * fails if a committed list differs from what the code imports.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { COMPONENT_DOCS } from '../src/docs/content';
import { COMPONENTS } from '../src/engine/components';

export const APPS = ['todo', 'shop'] as const;
const EXAMPLES = join(__dirname, '..', 'examples');

const IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*'([^']+)'/g;

/** Named imports from the library (any path into src/), types left out. */
const importedNames = (code: string): string[] =>
  [...code.matchAll(IMPORT)]
    .filter(([, , from = '']) => /(^|\/)src\//.test(from))
    .flatMap(([, names = '']) => names.split(','))
    .map((n) => n.trim())
    .filter((n) => n && !n.startsWith('type '))
    .map((n) => n.split(/\s+as\s+/)[0]!.trim());

const sourcesOf = (dir: string): string[] =>
  (readdirSync(dir, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(join(dir, f), 'utf8'));

/** Component ids an app uses, built-from parts included, in catalogue order. */
export const usageOf = (app: string): string[] => {
  const names = new Set(sourcesOf(join(EXAMPLES, app)).flatMap(importedNames));
  const used = new Set(Object.entries(COMPONENT_DOCS).filter(([, doc]) => doc.exports.some((e) => names.has(e))).map(([id]) => id));
  const queue = [...used];
  while (queue.length > 0) {
    const id = queue.shift();
    const def = COMPONENTS.find((c) => c.id === id);
    for (const u of def?.uses ?? []) if (!used.has(u)) (used.add(u), queue.push(u));
  }
  return COMPONENTS.map((c) => c.id).filter((id) => used.has(id));
};

export const renderUsage = (ids: readonly string[]): string => `${JSON.stringify(ids, null, 2)}\n`;

if (require.main === module) {
  for (const app of APPS) {
    const ids = usageOf(app);
    writeFileSync(join(EXAMPLES, app, 'components.json'), renderUsage(ids));
    console.log(`${app}: ${ids.length} of ${COMPONENTS.length} components`);
  }
}
