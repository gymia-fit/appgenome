import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPONENTS } from '../src/engine/components';
import { APPS, renderUsage, usageOf } from '../scripts/usage';

describe('which components each example app uses', () => {
  it('every committed list is exactly what the app imports (npm run usage)', () => {
    for (const app of APPS) {
      const committed = readFileSync(join(__dirname, '..', 'examples', app, 'components.json'), 'utf8').replace(/\r\n/g, '\n');
      expect(committed, app).toBe(renderUsage(usageOf(app)));
    }
  });

  it('an app uses a part of the library, never all of it, and each part it is built from', () => {
    for (const app of APPS) {
      const used = new Set(usageOf(app));
      expect(used.size, app).toBeGreaterThan(0);
      expect(used.size, app).toBeLessThan(COMPONENTS.length);
      for (const c of COMPONENTS) if (used.has(c.id)) for (const u of c.uses) expect(used.has(u), `${app}: ${c.id} uses ${u}`).toBe(true);
    }
  });

  it('the todo app: its task list and check boxes in, controls it never shows out', () => {
    const used = usageOf('todo');
    expect(used).toEqual(expect.arrayContaining(['list-row', 'checkbox', 'tab-bar', 'top-bar']));
    expect(used).not.toContain('switch');
  });
});
