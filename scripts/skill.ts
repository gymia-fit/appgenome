/** Writes the appgenome skill (skills/appgenome): `npm run skill`. See scripts/skill-files.ts. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { skillFiles } from './skill-files';

for (const [path, text] of Object.entries(skillFiles())) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}
console.log(`wrote ${Object.keys(skillFiles()).length} files in skills/appgenome`);
