import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import type { AppSpec } from '../src/engine/spec';
import { vec } from '../src/engine/vector';
import { explainSpec, sharedTraits } from '../src/studio/explain';

const loadSpec = (id: string): AppSpec => JSON.parse(readFileSync(join(__dirname, '..', 'src', 'apps', `${id}.spec.json`), 'utf8')) as AppSpec;

describe('explanations', () => {
  it('names only dimensions where brand and option agree, strongest first', () => {
    const brand = vec({ density: 0.95, energy: 0.8, calm: 0.1 });
    const option = vec({ density: 1, energy: 0.6, calm: 0.9 });
    expect(sharedTraits(brand, option)).toEqual(['density', 'energy']);
  });

  it('explains every committed app without unknown labels', () => {
    for (const id of ['corner-gym', 'bloom-studio', 'iron-forge', 'apex-lab']) {
      const choices = explainSpec(loadSpec(id), fitnessCatalog);
      expect(choices.map((c) => c.label)).toEqual(['Gym type', 'Navigation', 'Home screen', 'Typography', 'Voice', 'Colour', 'Features']);
      for (const c of choices) expect(c.why.length).toBeGreaterThan(10);
    }
  });

  it('says why the complex app needs the More menu', () => {
    const nav = explainSpec(loadSpec('apex-lab'), fitnessCatalog).find((c) => c.label === 'Navigation')!;
    expect(nav.why).toContain('only this model holds that many');
  });
});
