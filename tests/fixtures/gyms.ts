import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AppSpec } from '../../src/engine/spec';
import { brandFromJson, parseBrandJson } from '../../src/domain/fitness/brand';

/**
 * Four fitness brands for engine tests: brand JSON only, no app. Generated in
 * name order, each kept apart from the ones before it, as a fleet would be.
 */
const DIR = join(__dirname, 'gyms');

export const GYM_IDS = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.replace(/\.json$/, ''))
  .sort();

const build = (): Record<string, AppSpec> => {
  const issued: AppSpec[] = [];
  const out: Record<string, AppSpec> = {};
  for (const id of GYM_IDS) {
    const parsed = parseBrandJson(readFileSync(join(DIR, `${id}.json`), 'utf8'));
    if (!parsed.ok) throw new Error(`fixtures/gyms/${id}.json: ${parsed.errors.join('; ')}`);
    const spec = brandFromJson(parsed.brand, issued);
    issued.push(spec);
    out[id] = spec;
  }
  return out;
};

let cache: Record<string, AppSpec> | null = null;

/** Every gym spec by id (a fresh copy each call, so a test can change it). */
export const gymSpecs = (): Record<string, AppSpec> => structuredClone((cache ??= build()));

export const gymSpec = (id: string): AppSpec => {
  const spec = gymSpecs()[id];
  if (!spec) throw new Error(`no gym fixture ${id}`);
  return spec;
};
