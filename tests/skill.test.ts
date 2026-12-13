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

  it('documents every public component', () => {
    const components = skillFiles()['skills/appgenome/reference/components.md']!;
    for (const name of ['Button', 'Field', 'Page', 'ZoomView', 'AppNav', 'Price']) expect(components).toContain(`### ${name}`);
  });
});
