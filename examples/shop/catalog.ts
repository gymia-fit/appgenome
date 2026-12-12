/**
 * The mock catalogue: 24 products in five categories. Colourways are data (each
 * product's own palette, drawn by its art); everything around the art comes from
 * the theme.
 */

export type CategoryId = 'clothing' | 'footwear' | 'bags' | 'home' | 'tech';

export type ArtKind =
  | 'tee'
  | 'hoodie'
  | 'cap'
  | 'beanie'
  | 'sneaker'
  | 'hightop'
  | 'runner'
  | 'tote'
  | 'backpack'
  | 'crossbody'
  | 'mug'
  | 'lamp'
  | 'chair'
  | 'plant'
  | 'candle'
  | 'vase'
  | 'cushion'
  | 'kettle'
  | 'headphones'
  | 'watch'
  | 'speaker'
  | 'bottle'
  | 'sunglasses'
  | 'earbuds';

/** One colour option of a product: its body, a second colour, and a small detail colour. */
export type Colourway = { id: string; name: string; main: string; accent: string; detail: string };

export type Review = { id: string; author: string; rating: number; title: string; body: string; when: string };

export type Product = {
  id: string;
  name: string;
  category: CategoryId;
  kind: ArtKind;
  price: number;
  /** Was-price on a deal. */
  compareAt?: number;
  rating: number;
  reviewCount: number;
  colours: readonly Colourway[];
  sizes?: readonly string[];
  blurb: string;
  details: string;
  isNew?: boolean;
  featured?: boolean;
};

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: 'clothing', label: 'Clothing' },
  { id: 'footwear', label: 'Shoes' },
  { id: 'bags', label: 'Bags' },
  { id: 'home', label: 'Home' },
  { id: 'tech', label: 'Tech' },
];

export const categoryLabel = (id: CategoryId): string => CATEGORIES.find((c) => c.id === id)?.label ?? id;

const cw = (id: string, name: string, main: string, accent: string, detail: string): Colourway => ({ id, name, main, accent, detail });

const APPAREL = ['XS', 'S', 'M', 'L', 'XL'] as const;
const SHOES = ['38', '39', '40', '41', '42', '43', '44'] as const;

export const PRODUCTS: readonly Product[] = [
  // Clothing
  {
    id: 'everyday-tee', name: 'Everyday Tee', category: 'clothing', kind: 'tee', price: 28, rating: 4.6, reviewCount: 214, isNew: true, featured: true,
    colours: [cw('oat', 'Oat', '#e8dcc6', '#cbb894', '#8a7656'), cw('ink', 'Ink', '#2b3140', '#454e63', '#c9cfdb'), cw('sage', 'Sage', '#9fb49a', '#7e9679', '#e7efe4')],
    sizes: APPAREL,
    blurb: 'Heavy cotton, soft from the first wear and boxy in the right way.',
    details: '100% organic cotton, 220 gsm. Dropped shoulder, ribbed collar. Pre-washed, so it keeps its size.',
  },
  {
    id: 'heavy-hoodie', name: 'Heavy Hoodie', category: 'clothing', kind: 'hoodie', price: 79, compareAt: 99, rating: 4.8, reviewCount: 362, featured: true,
    colours: [cw('rust', 'Rust', '#b4532a', '#8f3f1e', '#f3d9c9'), cw('stone', 'Stone', '#b9b3a8', '#99928a', '#3a3733'), cw('night', 'Night', '#1f2430', '#343b4c', '#d8dde8')],
    sizes: APPAREL,
    blurb: 'A brushed-back fleece you will reach for every cold morning.',
    details: '80% cotton, 20% recycled polyester, 420 gsm. Lined hood, kangaroo pocket, flat drawcords.',
  },
  {
    id: 'six-panel-cap', name: 'Six-Panel Cap', category: 'clothing', kind: 'cap', price: 24, rating: 4.4, reviewCount: 98,
    colours: [cw('forest', 'Forest', '#2f5a43', '#244634', '#e8e2c8'), cw('sand', 'Sand', '#d9c7a3', '#bfa97f', '#5a4b33'), cw('cobalt', 'Cobalt', '#2f53b8', '#213e8f', '#f1f1f1')],
    sizes: ['One size'],
    blurb: 'Washed twill, a curved brim and a strap that stays put.',
    details: 'Cotton twill with a brass slide buckle. Unstructured crown, six stitched eyelets.',
  },
  {
    id: 'rib-beanie', name: 'Rib Beanie', category: 'clothing', kind: 'beanie', price: 22, compareAt: 30, rating: 4.7, reviewCount: 156, isNew: true,
    colours: [cw('mustard', 'Mustard', '#d6a23a', '#b9862a', '#fff3d6'), cw('berry', 'Berry', '#8e2f4f', '#6d223c', '#f5d6e1'), cw('ash', 'Ash', '#9ea3a8', '#80858a', '#f2f2f2')],
    sizes: ['One size'],
    blurb: 'Chunky merino rib that folds up or slouches down.',
    details: 'Extra-fine merino, 2x2 rib. Machine wash cold, dry flat.',
  },
  // Shoes
  {
    id: 'court-sneaker', name: 'Court Sneaker', category: 'footwear', kind: 'sneaker', price: 110, rating: 4.5, reviewCount: 428, featured: true,
    colours: [cw('chalk', 'Chalk', '#f1ede4', '#d8d1c2', '#2f6b4f'), cw('black', 'Black', '#24262b', '#3a3d44', '#e9e9e9'), cw('clay', 'Clay', '#c9785a', '#a95e43', '#f6e7dd')],
    sizes: SHOES,
    blurb: 'A clean leather low-top made to go with everything.',
    details: 'Full-grain leather upper, cushioned cork footbed, stitched rubber cupsole.',
  },
  {
    id: 'canvas-hightop', name: 'Canvas High-Top', category: 'footwear', kind: 'hightop', price: 75, compareAt: 95, rating: 4.3, reviewCount: 187,
    colours: [cw('navy', 'Navy', '#27375e', '#1b2747', '#f4f1e8'), cw('cherry', 'Cherry', '#b8323c', '#93252e', '#f4f1e8'), cw('cream', 'Cream', '#efe6cf', '#d6c9a7', '#2a2a2a')],
    sizes: SHOES,
    blurb: 'The classic high-top with a thicker sole and a softer collar.',
    details: 'Organic canvas, vulcanised natural rubber sole, padded collar and tongue.',
  },
  {
    id: 'trail-runner', name: 'Trail Runner', category: 'footwear', kind: 'runner', price: 139, rating: 4.7, reviewCount: 301, isNew: true,
    colours: [cw('volt', 'Volt', '#c9e94a', '#2c3a2a', '#ff6b3d'), cw('glacier', 'Glacier', '#a9d4e6', '#33566b', '#ffffff'), cw('ember', 'Ember', '#ef6a3a', '#3b2b2b', '#ffd34d')],
    sizes: SHOES,
    blurb: 'Grippy, light and springy: built for wet roots and long miles.',
    details: 'Engineered mesh, rock plate, 5 mm lugs. 8 mm drop, 285 g in size 42.',
  },
  // Bags
  {
    id: 'market-tote', name: 'Market Tote', category: 'bags', kind: 'tote', price: 38, rating: 4.8, reviewCount: 512, featured: true,
    colours: [cw('natural', 'Natural', '#e9dcc0', '#c9b58a', '#a0613f'), cw('olive', 'Olive', '#6f7a45', '#56603a', '#f0e8cf'), cw('charcoal', 'Charcoal', '#3a3a3d', '#2a2a2c', '#e3c27a')],
    blurb: 'Big enough for the week’s shop, smart enough for the office.',
    details: '16 oz waxed canvas, leather-wrapped handles, inner zip pocket. 40 × 38 × 14 cm.',
  },
  {
    id: 'day-backpack', name: 'Day Backpack', category: 'bags', kind: 'backpack', price: 96, compareAt: 120, rating: 4.6, reviewCount: 244,
    colours: [cw('moss', 'Moss', '#5c6b48', '#46523a', '#d9a441'), cw('slate', 'Slate', '#4d5866', '#3a4350', '#f0884a'), cw('tan', 'Tan', '#c49a6c', '#a57d52', '#2f2a25')],
    blurb: 'A 20 litre pack with a padded laptop sleeve and a quick-grab pocket.',
    details: 'Recycled ripstop, water-resistant zips, fits a 16" laptop. 20 L.',
  },
  {
    id: 'crossbody', name: 'Mini Crossbody', category: 'bags', kind: 'crossbody', price: 54, rating: 4.4, reviewCount: 133, isNew: true,
    colours: [cw('cognac', 'Cognac', '#a8582b', '#874421', '#e8c27a'), cw('black', 'Black', '#26262a', '#3b3b40', '#c9c9c9'), cw('blush', 'Blush', '#e6b8aa', '#c99788', '#7a4a3c')],
    blurb: 'Phone, keys, card. That is all it holds, and that is the point.',
    details: 'Vegetable-tanned leather, adjustable strap, magnetic flap.',
  },
  // Home
  {
    id: 'stoneware-mug', name: 'Stoneware Mug', category: 'home', kind: 'mug', price: 18, rating: 4.9, reviewCount: 640, featured: true,
    colours: [cw('speckle', 'Speckle', '#ece4d6', '#cfc3ae', '#7b6a55'), cw('celadon', 'Celadon', '#a8c3b0', '#88a693', '#3d5446'), cw('cobalt', 'Cobalt', '#3456a6', '#243f80', '#e8edf7')],
    blurb: 'Hand-glazed, holds a proper 350 ml and warms your hands.',
    details: 'High-fired stoneware. Dishwasher and microwave safe. Each glaze is a little different.',
  },
  {
    id: 'arc-lamp', name: 'Arc Table Lamp', category: 'home', kind: 'lamp', price: 129, compareAt: 159, rating: 4.6, reviewCount: 88, featured: true,
    colours: [cw('brass', 'Brass', '#c9a24a', '#a8842f', '#fff1c4'), cw('white', 'White', '#efeee9', '#cfcdc4', '#fff1c4'), cw('graphite', 'Graphite', '#45474d', '#2e3034', '#ffe39a')],
    blurb: 'A warm pool of light with a dimmer in the base.',
    details: 'Powder-coated steel, linen shade, E27 bulb included. Touch dimmer, 3 levels.',
  },
  {
    id: 'lounge-chair', name: 'Lounge Chair', category: 'home', kind: 'chair', price: 289, rating: 4.7, reviewCount: 61,
    colours: [cw('terracotta', 'Terracotta', '#c0643f', '#8f4a2e', '#d4b48c'), cw('boucle', 'Bouclé', '#ebe5da', '#cdc5b6', '#6b5135'), cw('teal', 'Teal', '#2f6f73', '#235457', '#c69c6d')],
    blurb: 'Low, deep and generous. The chair you will read in for hours.',
    details: 'Solid oak legs, high-resilience foam, removable cover. 78 × 82 × 74 cm.',
  },
  {
    id: 'fiddle-leaf', name: 'Fiddle Leaf Fig', category: 'home', kind: 'plant', price: 45, rating: 4.3, reviewCount: 210, isNew: true,
    colours: [cw('terracotta-pot', 'Terracotta pot', '#4f8a4b', '#c46b45', '#2f5e33'), cw('white-pot', 'White pot', '#4f8a4b', '#efede6', '#2f5e33'), cw('black-pot', 'Black pot', '#4f8a4b', '#2b2b2e', '#2f5e33')],
    blurb: 'A happy, glossy fig that likes a bright corner.',
    details: 'About 70 cm tall including the pot. Water when the top soil is dry.',
  },
  {
    id: 'soy-candle', name: 'Fig & Cedar Candle', category: 'home', kind: 'candle', price: 32, compareAt: 40, rating: 4.8, reviewCount: 377,
    colours: [cw('amber', 'Amber', '#b8742f', '#f2e6cf', '#3a2b1d'), cw('smoke', 'Smoke', '#5d5f63', '#ecebe7', '#1f1f21'), cw('rose', 'Rose', '#d79a92', '#f6ebe6', '#6b3b36')],
    blurb: 'Fig leaf, cedar and a little smoke. Burns clean for 50 hours.',
    details: 'Soy-coconut wax, cotton wick, reusable glass. 220 g.',
  },
  {
    id: 'bud-vase', name: 'Bud Vase Trio', category: 'home', kind: 'vase', price: 42, rating: 4.5, reviewCount: 92,
    colours: [cw('earth', 'Earth', '#c8875e', '#e2c39c', '#7d8f5a'), cw('sea', 'Sea', '#7fa7b5', '#c5dbe0', '#e58a6a'), cw('mono', 'Mono', '#3b3b3f', '#bdbdbd', '#e2b74d')],
    blurb: 'Three small vases for single stems and wild cuttings.',
    details: 'Matte ceramic, watertight glaze inside. Heights 10, 14 and 18 cm.',
  },
  {
    id: 'linen-cushion', name: 'Linen Cushion', category: 'home', kind: 'cushion', price: 36, rating: 4.4, reviewCount: 145,
    colours: [cw('clay', 'Clay', '#c98b6b', '#a96f52', '#f4e9df'), cw('moss', 'Moss', '#7d8b5d', '#63704a', '#eef0e2'), cw('fog', 'Fog', '#c9ccce', '#a9adb0', '#3e4245')],
    sizes: ['45 × 45', '50 × 50', '30 × 50'],
    blurb: 'Stonewashed linen with a feather insert that plumps right back.',
    details: 'European flax linen cover, hidden zip, duck feather insert included.',
  },
  {
    id: 'pour-kettle', name: 'Pour-Over Kettle', category: 'home', kind: 'kettle', price: 68, compareAt: 85, rating: 4.6, reviewCount: 173,
    colours: [cw('matte-black', 'Matte black', '#2a2b2f', '#47494f', '#c9a24a'), cw('steel', 'Steel', '#c4c8cc', '#9aa0a6', '#2a2b2f'), cw('sage', 'Sage', '#a3b59a', '#84987a', '#2a2b2f')],
    blurb: 'A gooseneck spout for a slow, steady pour.',
    details: 'Stainless steel, 1 L, works on every hob including induction.',
  },
  // Tech
  {
    id: 'studio-headphones', name: 'Studio Headphones', category: 'tech', kind: 'headphones', price: 199, compareAt: 249, rating: 4.7, reviewCount: 893, featured: true,
    colours: [cw('sand', 'Sand', '#d8ccb6', '#9c8d74', '#3a3a3a'), cw('midnight', 'Midnight', '#22273a', '#3d4560', '#c6a15b'), cw('signal', 'Signal', '#e5533a', '#2a2a2a', '#f5f5f5')],
    blurb: 'Quiet when you want it, 40 hours of battery when you need it.',
    details: 'Adaptive noise cancelling, 40 mm drivers, USB-C, folds flat. 40 h battery.',
  },
  {
    id: 'field-watch', name: 'Field Watch', category: 'tech', kind: 'watch', price: 165, rating: 4.5, reviewCount: 120, isNew: true,
    colours: [cw('khaki', 'Khaki', '#7a7656', '#e9e3cf', '#c0392b'), cw('navy', 'Navy', '#2a3858', '#f2f0ea', '#e0b44a'), cw('black', 'Black', '#26272b', '#1a1a1c', '#7fd1b9')],
    blurb: 'Readable at a glance, tough enough for weekends outside.',
    details: 'Solar quartz, 38 mm steel case, sapphire glass, 100 m water resistant.',
  },
  {
    id: 'pocket-speaker', name: 'Pocket Speaker', category: 'tech', kind: 'speaker', price: 59, rating: 4.4, reviewCount: 266,
    colours: [cw('coral', 'Coral', '#ef7d64', '#c85e47', '#fff3ee'), cw('pine', 'Pine', '#2f5d50', '#224539', '#e6f2ee'), cw('lilac', 'Lilac', '#b6a2d8', '#9583b8', '#2d2440')],
    blurb: 'Fits a jacket pocket, fills a room, shrugs off rain.',
    details: 'IP67, 12 h playback, pair two for stereo. Bluetooth 5.3.',
  },
  {
    id: 'steel-bottle', name: 'Steel Bottle', category: 'tech', kind: 'bottle', price: 32, compareAt: 39, rating: 4.8, reviewCount: 702,
    colours: [cw('lagoon', 'Lagoon', '#3aa1a6', '#2a7d81', '#f1f1f1'), cw('peach', 'Peach', '#f2b38f', '#d9946f', '#3a3a3a'), cw('carbon', 'Carbon', '#2e3035', '#474a52', '#c6f432')],
    blurb: 'Keeps drinks cold for a day and hot all morning.',
    details: 'Double-wall stainless steel, 750 ml, leak-proof lid with a carry loop.',
  },
  {
    id: 'round-sunglasses', name: 'Round Sunglasses', category: 'tech', kind: 'sunglasses', price: 85, rating: 4.2, reviewCount: 77,
    colours: [cw('tortoise', 'Tortoise', '#7a4a26', '#3b5d4a', '#d9a35a'), cw('gold', 'Gold', '#c9a24a', '#2b3d52', '#f0d68a'), cw('black', 'Black', '#232326', '#3b4045', '#8d9399')],
    blurb: 'Polarised lenses in a light frame that sits right.',
    details: 'Acetate frame, polarised UV400 lenses, spring hinges. Case included.',
  },
  {
    id: 'true-earbuds', name: 'Everyday Earbuds', category: 'tech', kind: 'earbuds', price: 99, rating: 4.4, reviewCount: 539, isNew: true,
    colours: [cw('chalk', 'Chalk', '#f0eee9', '#d2cec5', '#5a5a5a'), cw('charcoal', 'Charcoal', '#2d2f33', '#46494f', '#9aa0a6'), cw('mint', 'Mint', '#a8dcc6', '#83bfa6', '#24463a')],
    blurb: 'Small, steady in the ear, with a case that tops them up three times.',
    details: 'Active noise cancelling, 7 h + 21 h with the case, wireless charging.',
  },
];

export const productById = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);

/** Percent off on a deal, rounded. */
export const discountOf = (p: Product): number | null => (p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : null);

/** A small stable number from a string, so art and reviews are the same on every render. */
export const hashOf = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

const AUTHORS = ['Maya R.', 'Jonas K.', 'Priya S.', 'Tom W.', 'Elena V.', 'Sam O.', 'Noor A.', 'Lucas M.', 'Hana T.', 'Ollie B.'];
const REVIEW_LINES: readonly { rating: number; title: string; body: string }[] = [
  { rating: 5, title: 'Better than the photos', body: 'The colour is richer in person and it feels really well made. Already ordered a second one.' },
  { rating: 5, title: 'Use it every day', body: 'Exactly what I wanted. Arrived quickly and the packaging was plastic-free, which I loved.' },
  { rating: 4, title: 'Lovely, runs a touch big', body: 'Quality is great. I would go one size down next time, but I am keeping it anyway.' },
  { rating: 4, title: 'Great value', body: 'Feels more expensive than it was. Small mark on the box, but the product itself is perfect.' },
  { rating: 5, title: 'A gift that landed', body: 'Bought it for my sister and she has not stopped talking about it. Easy win.' },
  { rating: 3, title: 'Good, not amazing', body: 'Does the job well. I expected the finish to be a little smoother for the price.' },
];

export const reviewsOf = (p: Product): readonly Review[] => {
  const h = hashOf(p.id);
  return [0, 1, 2].map((i) => {
    const line = REVIEW_LINES[(h + i * 7) % REVIEW_LINES.length]!;
    return { id: `${p.id}-r${i}`, author: AUTHORS[(h >>> (i + 2)) % AUTHORS.length]!, rating: line.rating, title: line.title, body: line.body, when: `${2 + ((h >>> i) % 9)} weeks ago` };
  });
};

/** "You may also like": same category first, then whatever pairs well, never the product itself. */
export const relatedTo = (p: Product, count = 6): readonly Product[] => {
  const same = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id);
  const other = PRODUCTS.filter((x) => x.category !== p.category).sort((a, b) => (hashOf(a.id + p.id) % 97) - (hashOf(b.id + p.id) % 97));
  return [...same, ...other].slice(0, count);
};

export const PRICE_CEILING = 300;
