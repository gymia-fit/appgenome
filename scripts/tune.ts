/**
 * Tuning from the command line: the save server for dev mode, and the same
 * changes for an AI agent or a script.
 *
 *   npm run tune -- serve [--app <key>=<tuning.json> ...] [--port 4417]
 *       Dev mode's Save writes here: an app's tuning to its file, the library
 *       defaults to src/library/tuning.defaults.json. Listens on 127.0.0.1 only.
 *
 *   npm run tune -- describe --brand <file> [--tuning <file>] [--platform web] [--component a,b]
 *       Per component: its genes (each option, what it breaks, its trend share),
 *       the sizes it reads (value, steps, what a step would break) and trend gaps. JSON.
 *
 *   npm run tune -- apply --brand <file> --tuning <file> --changes <file|json> [--person] [--write]
 *       Checks changes ({ op: 'setGene' | 'tuneToken', ... }) against every rule on every
 *       platform their scope covers. Prints applied and rejected (with reasons).
 *       --write saves the tuning file. Changes are by an AI (reviewed: false) unless --person.
 *
 *   npm run tune -- review --tuning <file> [--write]
 *       Lists AI changes waiting for review; --write marks them all reviewed.
 *
 *   npm run tune -- trends <source.json> [--out <trends.json>] [--unreviewed]
 *       Builds a domain's trends (shares per gene option) from its reference apps.
 *
 * --brand takes a full spec (specVersion 2), a design brand JSON (designFromJson)
 * or { "name", "primary" } (createBrand).
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PLATFORMS, type DesignPlatform } from '../src/engine/platform';
import { AppSpecSchema, type AppSpec } from '../src/engine/spec';
import { EMPTY_TUNING, parseTuning, type Tuning } from '../src/engine/tuning';
import { createBrand } from '../src/library/brand';
import { DesignBrandSchema, designFromJson } from '../src/library/brand-json';
import { applyTuneChanges, buildTrends, describeForAi, reviewChanges, TrendSourceSchema, trendSourceProblems } from '../src/library/tune';

const LIBRARY_FILE = resolve('src/library/tuning.defaults.json');
const PORT = 4417;

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const opts = (name: string): string[] => args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1]!] : []));

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8')) as unknown;
const writeJson = (path: string, value: unknown) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const print = (value: unknown) => process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);

const loadBrand = (path: string | undefined): AppSpec => {
  if (!path) throw new Error('--brand <file> is required');
  const raw = readJson(path) as Record<string, unknown>;
  if (raw.specVersion !== undefined) return AppSpecSchema.parse(raw);
  const design = DesignBrandSchema.safeParse(raw);
  if (design.success) return designFromJson(design.data);
  if (typeof raw.name === 'string' && typeof raw.primary === 'string') return createBrand({ name: raw.name, primary: raw.primary as `#${string}` });
  throw new Error(`${path}: not a spec, a design brand JSON, or { name, primary }`);
};

const loadTuning = (path: string | undefined): Tuning => (path && existsSync(path) ? parseTuning(readJson(path)) : EMPTY_TUNING);

const platformArg = (): DesignPlatform => {
  const p = opt('--platform') ?? 'web';
  if (!(PLATFORMS as readonly string[]).includes(p)) throw new Error(`--platform is one of ${PLATFORMS.join(', ')}`);
  return p as DesignPlatform;
};

const serve = () => {
  const apps = Object.fromEntries(
    opts('--app').map((pair) => {
      const at = pair.indexOf('=');
      if (at < 1) throw new Error(`--app takes <key>=<path>, got "${pair}"`);
      return [pair.slice(0, at), resolve(pair.slice(at + 1))];
    }),
  );
  const port = Number(opt('--port') ?? PORT);
  // Only local pages may save: the dev server (Expo on localhost) and nothing else.
  const local = (origin: string | undefined) => !origin || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
  const server = createServer((req, res) => {
    const origin = req.headers.origin;
    if (!local(origin)) {
      res.writeHead(403).end();
      return;
    }
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') return reply(204, {});
    if (req.method === 'GET' && req.url === '/status') return reply(200, { apps, library: LIBRARY_FILE });
    if (req.method !== 'POST' || req.url !== '/save') return reply(404, { ok: false, message: 'GET /status or POST /save' });
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString();
      if (body.length > 1_000_000) req.destroy();
    });
    req.on('end', () => {
      try {
        const { scope, key, tuning } = JSON.parse(body) as { scope: 'app' | 'library'; key?: string; tuning: unknown };
        const parsed = parseTuning(tuning);
        const path = scope === 'library' ? LIBRARY_FILE : key ? apps[key] : undefined;
        if (!path) return reply(400, { ok: false, message: `No file for app "${key}". Restart with: npm run tune -- serve --app ${key}=<path/to/tuning.json>` });
        writeJson(path, parsed);
        process.stdout.write(`saved ${scope === 'library' ? 'library defaults' : key} (${parsed.changes.length} changes) -> ${path}\n`);
        return reply(200, { ok: true, path });
      } catch (error) {
        return reply(400, { ok: false, message: error instanceof Error ? error.message : String(error) });
      }
    });
  });
  server.listen(port, '127.0.0.1', () => {
    process.stdout.write(`appgenome tune server on http://127.0.0.1:${port}\n  library -> ${LIBRARY_FILE}\n`);
    for (const [k, p] of Object.entries(apps)) process.stdout.write(`  ${k} -> ${p}\n`);
    if (!Object.keys(apps).length) process.stdout.write('  (no app files: pass --app <key>=<path> to save app tuning; the key is the brand name or tuningKey)\n');
  });
};

const main = () => {
  const [command] = args;
  switch (command) {
    case 'serve':
      return serve();
    case 'describe': {
      const spec = loadBrand(opt('--brand'));
      const tuning = loadTuning(opt('--tuning'));
      const only = opt('--component')?.split(',').map((s) => s.trim());
      return print({ brand: spec.brand.name, platform: platformArg(), components: describeForAi(spec, tuning, platformArg(), only) });
    }
    case 'apply': {
      const spec = loadBrand(opt('--brand'));
      const file = opt('--tuning');
      if (!file) throw new Error('--tuning <file> is required (it is created if missing)');
      const given = opt('--changes');
      if (!given) throw new Error('--changes <file or JSON array> is required');
      const raw = (given.trim().startsWith('[') ? JSON.parse(given) : readJson(given)) as unknown[];
      const by = flag('--person') ? 'person' : 'ai';
      const result = applyTuneChanges(spec, loadTuning(file), raw.map((c) => ({ by, ...(c as object) })));
      if (flag('--write') && result.applied.length) writeJson(file, result.tuning);
      print({ applied: result.applied, rejected: result.rejected, written: flag('--write') && result.applied.length > 0 ? file : null });
      if (result.rejected.length) process.exitCode = 1;
      return;
    }
    case 'review': {
      const file = opt('--tuning');
      if (!file) throw new Error('--tuning <file> is required');
      const tuning = loadTuning(file);
      const waiting = tuning.changes.filter((c) => c.by === 'ai' && c.reviewed !== true);
      if (flag('--write')) writeJson(file, reviewChanges(tuning));
      return print({ waiting, approved: flag('--write') ? waiting.length : 0 });
    }
    case 'trends': {
      const file = args[1];
      if (!file) throw new Error('usage: tune trends <source.json> [--out <trends.json>] [--unreviewed]');
      const source = TrendSourceSchema.parse(readJson(file));
      const problems = trendSourceProblems(source);
      if (problems.length) throw new Error(problems.join('\n'));
      const trends = buildTrends(source, flag('--unreviewed'));
      const out = opt('--out');
      if (out) writeJson(out, trends);
      return print(out ? { written: out, references: source.references.length, genes: Object.keys(trends.genes.all ?? {}).length } : trends);
    }
    default:
      process.stdout.write('usage: npm run tune -- <serve|describe|apply|review|trends> (see scripts/tune.ts)\n');
      process.exitCode = command ? 1 : 0;
  }
};

try {
  main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
