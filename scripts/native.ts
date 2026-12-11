import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Locates (building if needed) the Rust `genome` binary and runs it. */

const ROOT = join(__dirname, '..');
const BIN = join(ROOT, 'native', 'genome', 'target', 'release', process.platform === 'win32' ? 'genome.exe' : 'genome');

export const ensureNative = (): string => {
  if (!existsSync(BIN)) {
    execFileSync('cargo', ['build', '--release', '--manifest-path', join(ROOT, 'native', 'genome', 'Cargo.toml')], { stdio: 'inherit' });
  }
  return BIN;
};

export const runNative = (args: string[]): string =>
  execFileSync(ensureNative(), args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });

export type NativeDna = {
  primary: `#${string}`;
  logo_palette: { hex: string; weight: number }[];
  photo_palette: { hex: string; weight: number }[];
  metrics: Record<string, number>;
  vector: Record<string, number>;
};

export const analyseImages = (logo: string, photo: string): NativeDna => JSON.parse(runNative(['dna', logo, photo])) as NativeDna;
