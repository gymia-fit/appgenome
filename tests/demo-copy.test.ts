import { describe, expect, it } from 'vitest';
import { createMemoryBackend } from '../src/domain/fitness/backend';
import { fitnessCatalog } from '../src/domain/fitness/catalog';
import { DEMO, demoFor } from '../src/domain/fitness/demo';
import { recommendWorkout } from '../src/domain/fitness/insights';
import { copyFor } from '../src/domain/fitness/copy';

describe('demo content per gym type', () => {
  it('every gym type has its own demo, and every listed workout exists', async () => {
    for (const p of fitnessCatalog.profiles ?? []) {
      expect(DEMO[p.id], p.id).toBeDefined();
      const snap = await createMemoryBackend({ demo: demoFor(p.id), latencyMs: 0 }).load();
      expect(snap.workouts.map((w) => w.id), p.id).toEqual(DEMO[p.id]!.workouts);
      for (const prog of snap.programs) for (const id of prog.workoutIds) expect(snap.workouts.some((w) => w.id === id), `${p.id} ${id}`).toBe(true);
      expect(snap.classes.length).toBeGreaterThan(0);
    }
  });

  it("a yoga studio's timetable has no conditioning classes, a CrossFit box runs WODs", async () => {
    const yoga = await createMemoryBackend({ demo: demoFor('yoga'), latencyMs: 0 }).load();
    expect(yoga.classes.every((c) => c.intensity <= 2)).toBe(true);
    expect(yoga.classes.some((c) => c.title === 'Hyrox Prep')).toBe(false);
    const box = await createMemoryBackend({ demo: demoFor('crossfit'), latencyMs: 0 }).load();
    expect(box.classes.some((c) => c.title === 'WOD')).toBe(true);
  });
});

describe("today's workout per gym type", () => {
  it("suggests the type's own first workout (the WOD, the coach's plan, the yoga practice)", async () => {
    const cases: [string, ('strength' | 'conditioning' | 'flow' | 'mobility')[], string][] = [
      ['crossfit', ['strength', 'conditioning'], 'WOD: The Chipper'],
      ['pt', [], 'Upper A (week 3)'],
      ['yoga', ['flow', 'mobility'], 'Evening Unwind'],
      ['bigbox', [], 'Machine Circuit'],
    ];
    for (const [profile, prefs, title] of cases) {
      const s = await createMemoryBackend({ demo: demoFor(profile), latencyMs: 0 }).load();
      expect(recommendWorkout(s.history, s.workouts, prefs)?.title, profile).toBe(title);
    }
  });
});

describe('copy per gym type', () => {
  it('keeps the tone but fixes the nouns', () => {
    expect(copyFor('calm', 'bigbox').start).toBe('Begin workout');
    expect(copyFor('calm', 'bigbox').streak(2)).not.toMatch(/practi/);
    expect(copyFor('calm', 'yoga').start).toBe('Begin practice');
    expect(copyFor('coach', 'crossfit').start).toBe('Start the WOD');
    expect(copyFor('hype').greeting('Alex')).toBe(copyFor('hype', 'crossfit').greeting('Alex'));
  });
});

describe('archetypes hold no gym-type wording', () => {
  it('words like "practice" or "WOD" come from copy.ts, never from a screen', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const dir = 'src/archetypes/screens';
    const leaks = readdirSync(dir).flatMap((f) => {
      const code = readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      return [...code.matchAll(/(['"`>])[^'"`<{]*\b(practi[cs]e|practices|WODs?|on the mat)\b[^'"`<]*/gi)].map((m) => m[0].trim()).filter((t) => !/^['"`][a-z-]+$/.test(t)).map((t) => `${f}: ${t}`);
    });
    expect(leaks).toEqual([]);
  });
});
