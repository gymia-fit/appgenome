import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { skillFiles } from '../scripts/skill-files';

describe('the appgenome skill for AI agents', () => {
  it('is generated from the code and up to date (npm run skill)', () => {
    for (const [path, text] of Object.entries(skillFiles())) {
      expect(existsSync(path), path).toBe(true);
      expect(readFileSync(path, 'utf8'), path).toBe(text);
    }
  });

  it('the briefing an agent reads first stays small (SKILL.md, cheat-sheet, recipes)', () => {
    // A cheaper model read ~110 KB of reference and source to learn the library; the briefing is the fix.
    const files = skillFiles();
    const bytes = ['SKILL.md', 'reference/cheatsheet.md', 'reference/recipes.md'].reduce((s, f) => s + Buffer.byteLength(files[`skills/appgenome/${f}`]!), 0);
    // 38 KB since the promo recipe (store screenshots and social posts): still a third of what it replaced.
    expect(bytes).toBeLessThan(38_000);
  });

  it('the cheat-sheet names every public component', () => {
    const sheet = skillFiles()['skills/appgenome/reference/cheatsheet.md']!;
    for (const name of ['Button', 'Field', 'Page', 'Meter', 'Breakdown', 'FilterBar', 'AppNav', 'ListRow']) expect(sheet).toContain(`\`${name}\``);
  });

  it('documents every public component', () => {
    const components = skillFiles()['skills/appgenome/reference/components.md']!;
    for (const name of ['Button', 'Field', 'Page', 'ZoomView', 'AppNav', 'Price']) expect(components).toContain(`### ${name}`);
  });
});
