import type { DomainModel } from './model';
import { taskPriority } from './model';
import type { AppSpec } from './spec';
import { affinity, vec, type StyleVector } from './vector';

/**
 * The marketing surface (docs/architecture/engine-layers.md, "Marketing: a
 * second surface in the same spec"). It shares the app's brand, colours, type
 * faces and voice; it has its own structure (a story, not a sitemap), its own
 * type scale (display sizes for a wide screen) and its own emphasis rule: one
 * primary action, which may repeat in every section and still counts once.
 *
 * Content facts are the business's words (what it promises, proof, plans);
 * the engine decides the order, the layout of each section, the sizes and the
 * SEO metadata. No business logic: the call to action is an id the page hands
 * back, not what it does.
 */

export type MarketingFacts = {
  name: string;
  /** The one promise, as the page's single h1 ("Book a doctor in two taps"). */
  promise: string;
  /** One or two sentences under it. */
  lead?: string;
  /** The one primary action, repeated where it helps; the page reports `id` when pressed. */
  cta: { id: string; label: string };
  /** A quieter second way in (see the app, read the docs). */
  secondary?: { id: string; label: string };
  proof?: { quotes?: readonly { text: string; by: string }[]; numbers?: readonly { value: string; label: string }[] };
  /** Absent = the domain model's most important tasks. */
  features?: readonly { title: string; body?: string }[];
  plans?: readonly { id: string; name: string; price: string; period?: string; points: readonly string[] }[];
  faq?: readonly { q: string; a: string }[];
  /** Search snippet; absent = the promise and lead. */
  description?: string;
};

export type SectionId = 'hero' | 'proof' | 'features' | 'pricing' | 'faq' | 'closing';

/** The story every page tells, in this order: promise, proof it is true, what you get, what it costs, doubts, ask again. */
export const STORY: readonly SectionId[] = ['hero', 'proof', 'features', 'pricing', 'faq', 'closing'];

export type MarketingAction = { id: string; label: string; rank: 'high' | 'medium' | 'low' };

export type MarketingSection = { id: SectionId; variant: string; actions: readonly MarketingAction[] };

/** One text role: size and line height in px (headlines tight, body open). */
export type MarketingText = { size: number; lineHeight: number };
export type MarketingType = { display: MarketingText; headline: MarketingText; title: MarketingText; lead: MarketingText; body: MarketingText };

/** From this width the page lays out wide (side by side, larger type). */
export const MARKETING_WIDE = 960;

export type MarketingSpec = {
  sections: readonly MarketingSection[];
  /** Type sizes per width: `wide` from 960 px, `narrow` below. */
  type: { wide: MarketingType; narrow: MarketingType };
  seo: { title: string; description: string; h1: string };
  features: readonly { title: string; body?: string }[];
};

/** Section layouts, each with the brand style it suits; the closest wins, like a block variant in the app. */
const VARIANTS: Readonly<Record<SectionId, readonly { id: string; vector: StyleVector }[]>> = {
  hero: [
    { id: 'split', vector: vec({ density: 0.85, community: 0.8, energy: 0.65 }) },
    { id: 'centered', vector: vec({ minimalism: 0.85, calm: 0.85 }) },
    { id: 'poster', vector: vec({ energy: 0.9, premium: 0.75, playfulness: 0.65 }) },
  ],
  proof: [
    { id: 'numbers', vector: vec({ density: 0.85, energy: 0.7 }) },
    { id: 'quotes', vector: vec({ warmth: 0.85, community: 0.85 }) },
  ],
  features: [
    { id: 'grid', vector: vec({ density: 0.85, minimalism: 0.7 }) },
    { id: 'rows', vector: vec({ calm: 0.85, warmth: 0.75, premium: 0.7 }) },
  ],
  pricing: [{ id: 'cards', vector: vec({}) }],
  faq: [{ id: 'list', vector: vec({}) }],
  closing: [
    { id: 'band', vector: vec({ energy: 0.85, playfulness: 0.75 }) },
    { id: 'quiet', vector: vec({ calm: 0.85, minimalism: 0.85 }) },
  ],
};

const variantFor = (id: SectionId, v: StyleVector, allowed?: readonly string[]): string => {
  const options = VARIANTS[id].filter((o) => !allowed || allowed.includes(o.id));
  return [...options].sort((a, b) => affinity(v, b.vector) - affinity(v, a.vector))[0]!.id;
};

/** Marketing type: body never under 16 px (18 on a wide screen), the display several steps up the brand's ratio, capped so it stays a headline. */
export const marketingType = (ratio: number): MarketingSpec['type'] => {
  const r = Math.max(ratio, 1.2);
  // Line height on the 4 px grid: about 1.1 for display text, 1.5 for reading text.
  const text = (size: number, leading: number): MarketingText => ({ size, lineHeight: Math.ceil((size * leading) / 4) * 4 });
  const at = (body: number, steps: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, body * r ** steps)));
  const scale = (body: number, displayMin: number, displayMax: number): MarketingType => ({
    display: text(at(body, 6, displayMin, displayMax), 1.1),
    headline: text(at(body, 4, body * 1.6, displayMax * 0.65), 1.15),
    title: text(at(body, 2, body * 1.2, body * 1.8), 1.25),
    lead: text(at(body, 1, body * 1.1, body * 1.35), 1.5),
    body: text(body, 1.55),
  });
  return { wide: scale(18, 48, 72), narrow: scale(16, 32, 44) };
};

/** Cut text to a limit at a word, never mid-word. */
const clip = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,.;:–-]+$/, '')}…`;
};

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION = { min: 70, max: 160 } as const;

/** The marketing page for an app: the same brand, its own story. */
export const marketingSpec = (spec: AppSpec, facts: MarketingFacts, model?: DomainModel): MarketingSpec => {
  const v = spec.brand.vector;
  const features =
    facts.features ??
    [...(model?.tasks ?? [])]
      .filter((t) => t.importance !== 'occasional' && t.verb !== 'manage')
      .sort((a, b) => taskPriority(b) - taskPriority(a))
      .slice(0, 6)
      .map((t) => ({ title: t.label }));
  const cta: MarketingAction = { ...facts.cta, rank: 'high' };
  const quotes = facts.proof?.quotes?.length ?? 0;
  const numbers = facts.proof?.numbers?.length ?? 0;
  const has: Record<SectionId, boolean> = {
    hero: true,
    proof: quotes + numbers > 0,
    features: features.length > 0,
    pricing: (facts.plans?.length ?? 0) > 0,
    faq: (facts.faq?.length ?? 0) > 0,
    closing: true,
  };
  const sections: MarketingSection[] = STORY.filter((id) => has[id]).map((id) => {
    const allowed = id === 'proof' ? [...(numbers ? ['numbers'] : []), ...(quotes ? ['quotes'] : [])] : undefined;
    const actions: MarketingAction[] =
      id === 'hero'
        ? [cta, ...(facts.secondary ? [{ ...facts.secondary, rank: 'medium' as const }] : [])]
        : id === 'pricing' || id === 'closing'
          ? [cta]
          : [];
    return { id, variant: variantFor(id, v, allowed), actions };
  });
  const description = clip(facts.description ?? [facts.promise, facts.lead].filter(Boolean).join('. '), SEO_DESCRIPTION.max);
  return {
    sections,
    type: marketingType(spec.tokens.typeRatio),
    seo: { title: clip(`${facts.name}: ${facts.promise}`, SEO_TITLE_MAX), description, h1: facts.promise },
    features,
  };
};

/** Rules a marketing page keeps, with their sources. */
export const MARKETING_RULES: readonly { id: string; title: string; source: string; level: 'error' | 'warn'; check: (m: MarketingSpec) => string | null }[] = [
  {
    id: 'story-order',
    title: 'The page tells its story in order: promise first, the ask last',
    source: 'https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/',
    level: 'error',
    check: (m) => {
      const order = m.sections.map((s) => STORY.indexOf(s.id));
      return m.sections[0]?.id !== 'hero' || m.sections.at(-1)?.id !== 'closing' || order.some((x, i) => i > 0 && x <= order[i - 1]!) ? m.sections.map((s) => s.id).join(' → ') : null;
    },
  },
  {
    id: 'one-primary-action',
    title: 'One primary action, however often it repeats',
    source: 'https://www.nngroup.com/articles/call-to-action-buttons/',
    level: 'error',
    check: (m) => {
      const high = new Set(m.sections.flatMap((s) => s.actions.filter((a) => a.rank === 'high').map((a) => a.id)));
      return high.size > 1 ? `${high.size} primary actions: ${[...high].join(', ')}` : null;
    },
  },
  {
    id: 'seo-title',
    title: `A search title of 10 to ${SEO_TITLE_MAX} characters`,
    source: 'https://developers.google.com/search/docs/appearance/title-link',
    level: 'error',
    check: (m) => (m.seo.title.length < 10 || m.seo.title.length > SEO_TITLE_MAX ? `${m.seo.title.length} characters` : null),
  },
  {
    id: 'seo-description',
    title: `A search description of ${SEO_DESCRIPTION.min} to ${SEO_DESCRIPTION.max} characters`,
    source: 'https://developers.google.com/search/docs/appearance/snippet',
    level: 'warn',
    check: (m) => (m.seo.description.length < SEO_DESCRIPTION.min || m.seo.description.length > SEO_DESCRIPTION.max ? `${m.seo.description.length} characters` : null),
  },
  {
    id: 'readable-body',
    title: 'Body text at least 16 px, and the headline clearly above it',
    source: 'https://www.w3.org/WAI/WCAG21/Understanding/resize-text.html',
    level: 'error',
    check: (m) => (m.type.narrow.body.size < 16 || m.type.wide.display.size < m.type.wide.body.size * 2.5 ? `body ${m.type.narrow.body.size}, display ${m.type.wide.display.size}` : null),
  },
];

export const checkMarketing = (m: MarketingSpec) =>
  MARKETING_RULES.flatMap((r) => {
    const message = r.check(m);
    return message ? [{ rule: r.id, level: r.level, message: `${r.title}: ${message}` }] : [];
  });
