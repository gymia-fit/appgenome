import { designFromJson, parseDesignBrandJson, type AppSpec } from '../../src/ui';

/**
 * Three stores, one app. Each brand is plain JSON text (what a model would write
 * from a logo and a shop photo); `parseDesignBrandJson` checks it and `designFromJson`
 * grows the whole design from it. Switching store in Account restyles everything.
 */

export type StoreId = 'hearth' | 'volt' | 'nordlys';

const HEARTH = `{
  "name": "Hearth & Linen",
  "tagline": "Slow things for a calm home.",
  "primary": "#a0613f",
  "scheme": "light",
  "vector": { "energy": 0.15, "calm": 0.88, "warmth": 0.86, "minimalism": 0.72,
              "density": 0.22, "community": 0.3, "premium": 0.62, "playfulness": 0.18 },
  "profile": null
}`;

const VOLT = `{
  "name": "Volt Supply",
  "tagline": "Loud fits. Limited drops.",
  "primary": "#c6f432",
  "scheme": "dark",
  "vector": { "energy": 0.94, "calm": 0.08, "warmth": 0.34, "minimalism": 0.28,
              "density": 0.74, "community": 0.66, "premium": 0.38, "playfulness": 0.78 },
  "profile": null
}`;

const NORDLYS = `{
  "name": "Nordlys Objects",
  "tagline": "Fewer, better things.",
  "primary": "#2f5bd3",
  "scheme": "light",
  "vector": { "energy": 0.4, "calm": 0.62, "warmth": 0.18, "minimalism": 0.92,
              "density": 0.48, "community": 0.2, "premium": 0.88, "playfulness": 0.1 },
  "profile": null
}`;

export const STORE_JSON: Readonly<Record<StoreId, string>> = { hearth: HEARTH, volt: VOLT, nordlys: NORDLYS };

export const STORE_IDS: readonly StoreId[] = ['hearth', 'volt', 'nordlys'];

const specs = new Map<StoreId, AppSpec>();

/** Parsed and generated once per store; a broken JSON fails loudly rather than shipping a grey app. */
export const storeSpec = (id: StoreId): AppSpec => {
  const hit = specs.get(id);
  if (hit) return hit;
  const parsed = parseDesignBrandJson(STORE_JSON[id]);
  if (!parsed.ok) throw new Error(`Store brand "${id}" is invalid: ${parsed.errors.join('; ')}`);
  const spec = designFromJson(parsed.brand);
  specs.set(id, spec);
  return spec;
};

export const storeName = (id: StoreId): string => storeSpec(id).brand.name;
export const storeTagline = (id: StoreId): string => storeSpec(id).brand.tagline;

export const isStoreId = (v: unknown): v is StoreId => typeof v === 'string' && (STORE_IDS as readonly string[]).includes(v);

/** What each store leads with on Home: the hero's words and the three products drawn in it. */
export const STORE_HERO: Readonly<Record<StoreId, { eyebrow: string; title: string; products: readonly [string, string, string] }>> = {
  hearth: { eyebrow: 'Winter edit', title: 'Warm light, slow mornings', products: ['arc-lamp', 'stoneware-mug', 'fiddle-leaf'] },
  volt: { eyebrow: 'Drop 07', title: 'Built loud for the cold', products: ['heavy-hoodie', 'trail-runner', 'six-panel-cap'] },
  nordlys: { eyebrow: 'Just landed', title: 'Quiet tools, made to last', products: ['studio-headphones', 'field-watch', 'steel-bottle'] },
};
