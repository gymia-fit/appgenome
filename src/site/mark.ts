/** The logo's decisions, from the brand's fingerprint (pure; drawn by Logo.tsx). */

/** FNV-1a: a stable number from the brand's fingerprint. */
export const hashOf = (text: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
};

export const MOTIFS = ['helix', 'stack', 'orbit', 'chevron', 'grid', 'petal'] as const;
export type Motif = (typeof MOTIFS)[number];

/** What the fingerprint decides: motif, how many parts, the angle. */
export const markOf = (fingerprint: string): { motif: Motif; count: number; angle: number } => {
  const h = hashOf(fingerprint);
  const motif = MOTIFS[h % MOTIFS.length]!;
  const count = 3 + ((h >>> 8) % 3);
  const angle = [0, 15, -15, 45][(h >>> 16) % 4]!;
  return { motif, count, angle };
};
