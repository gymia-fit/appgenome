import { parseBrandJson, type BrandJson } from '../../src/ui';
import bold from './brands/bold.json';
import calm from './brands/calm.json';
import playful from './brands/playful.json';

/**
 * Three sample brands, each a brand JSON exactly as Claude would write it. They
 * live in .json files so the code holds no colour of its own.
 */
export type Sample = { id: 'calm' | 'bold' | 'playful'; mood: string; text: string };

export const SAMPLES: readonly Sample[] = [
  { id: 'calm', mood: 'Calm', text: JSON.stringify(calm, null, 2) },
  { id: 'bold', mood: 'Bold', text: JSON.stringify(bold, null, 2) },
  { id: 'playful', mood: 'Playful', text: JSON.stringify(playful, null, 2) },
];

/** The sample as a checked brand (they are tested to pass). */
export const sampleBrand = (s: Sample): BrandJson => {
  const r = parseBrandJson(s.text);
  if (!r.ok) throw new Error(`Sample brand ${s.id} is invalid: ${r.errors.join('; ')}`);
  return r.brand;
};

const FIELD_NAMES: Record<string, string> = {
  name: 'The name',
  tagline: 'The tagline',
  primary: 'The main colour',
  scheme: 'Light or dark',
  profile: 'The kind of business',
  features: 'The features',
  vector: 'The style numbers',
};

/**
 * parseBrandJson's messages in plain words: "vector.calm: between 0 and 1"
 * becomes "Calm should be a number between 0 and 1".
 */
export const friendlyErrors = (errors: readonly string[]): string[] =>
  errors.map((e) => {
    if (e.startsWith('Not valid JSON')) return 'This does not look like the reply yet. Copy the whole answer, from the first { to the last }.';
    const [path = '', ...rest] = e.split(': ');
    const message = rest.join(': ');
    const parts = path.split('.');
    const field = parts[0] === 'vector' && parts[1] ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1) : FIELD_NAMES[parts[0] ?? ''] ?? 'Something';
    if (/Required/i.test(message)) return `${field} is missing.`;
    if (/Unrecognized key/i.test(message)) return `There is something extra in there (${message.replace(/^Unrecognized key\(s\) in object: /i, '')}). Ask Claude to stick to the format.`;
    if (/between 0 and 1/.test(message) || /Expected number/i.test(message)) return `${field} should be a number between 0 and 1.`;
    if (/hex/i.test(message)) return `${field} should be a colour code like #2f6fdb.`;
    if (/at most/.test(message)) return `${field} is too long (${message}).`;
    return `${field}: ${message}.`;
  });
