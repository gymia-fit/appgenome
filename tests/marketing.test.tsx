// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { checkMarketing, marketingSpec, marketingType, MARKETING_RULES, STORY, type MarketingFacts } from '../src/engine/marketing';
import { vec } from '../src/engine/vector';
import { AppgenomeProvider, createBrand, MarketingPage } from '../src/ui';
import { mount } from './render';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const facts: MarketingFacts = {
  name: 'North Clinic',
  promise: 'See a doctor this week, not next month',
  lead: 'Book, check in and get your results in one app. No phone queue, no paper forms.',
  cta: { id: 'get-app', label: 'Get the app' },
  secondary: { id: 'see-doctors', label: 'See our doctors' },
  proof: { quotes: [{ text: 'Booked in a minute.', by: 'Ana' }] },
  features: [{ title: 'Book in two taps' }, { title: 'Check in from the car park' }],
  plans: [{ id: 'plus', name: 'Plus', price: '€9', points: ['Video calls'] }],
  faq: [{ q: 'Is my data safe?', a: 'Yes.' }],
};
const brand = (vector = vec({ energy: 0.8, density: 0.7 })) => createBrand({ name: 'North Clinic', primary: '#0f766e', vector } as Parameters<typeof createBrand>[0]);

describe('the engine designs the marketing page from the same spec', () => {
  it('tells the story in order, and leaves out what the business has nothing for', () => {
    expect(marketingSpec(brand(), facts).sections.map((s) => s.id)).toEqual([...STORY]);
    const bare = marketingSpec(brand(), { name: 'North', promise: 'See a doctor this week', cta: facts.cta });
    expect(bare.sections.map((s) => s.id)).toEqual(['hero', 'closing']);
  });

  it('features come from the domain model when the business lists none: its most important tasks first', () => {
    const page = marketingSpec(brand(), { ...facts, features: undefined }, {
      objects: [{ id: 'a', label: 'Appointment' }],
      tasks: [
        { id: 'r', label: 'Rarely', object: 'a', verb: 'browse', frequency: 'rare', importance: 'secondary' },
        { id: 'b', label: 'Book', object: 'a', verb: 'create', frequency: 'daily', importance: 'critical' },
        { id: 's', label: 'Settings', object: 'a', verb: 'manage', frequency: 'daily', importance: 'core' },
      ],
    });
    expect(page.features.map((f) => f.title)).toEqual(['Book', 'Rarely']);
  });

  it('one primary action, repeated in hero, pricing and closing; the second way in is medium', () => {
    const page = marketingSpec(brand(), facts);
    const high = page.sections.flatMap((s) => s.actions.filter((a) => a.rank === 'high'));
    expect(high.length).toBe(3);
    expect(new Set(high.map((a) => a.id))).toEqual(new Set(['get-app']));
    expect(page.sections[0]!.actions.find((a) => a.id === 'see-doctors')?.rank).toBe('medium');
  });

  it('layouts follow the brand: a calm minimal brand centres its hero, an energetic dense one splits it', () => {
    expect(marketingSpec(brand(vec({ calm: 0.9, minimalism: 0.9 })), facts).sections[0]!.variant).toBe('centered');
    expect(marketingSpec(brand(vec({ energy: 0.7, density: 0.7, community: 0.6 })), facts).sections[0]!.variant).toBe('split');
  });

  it('display sizes for a wide screen, body never under 16, and a search snippet cut at a word', () => {
    const t = marketingType(1.25);
    expect(t.wide.display.size).toBeGreaterThanOrEqual(48);
    expect(t.narrow.body.size).toBe(16);
    expect(t.narrow.display.size).toBeLessThanOrEqual(44);
    const seo = marketingSpec(brand(), { ...facts, promise: 'A very long promise that goes on and on about what the clinic does for its patients every day' }).seo;
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title.endsWith('…')).toBe(true);
    expect(seo.title).not.toMatch(/\s…$/);
  });

  it('a page the engine made keeps its rules; the rules catch a broken one', () => {
    expect(checkMarketing(marketingSpec(brand(), facts)).filter((i) => i.level === 'error')).toEqual([]);
    const page = marketingSpec(brand(), facts);
    const broken = { ...page, sections: [...page.sections].reverse().map((s, i) => (i === 0 ? { ...s, actions: [{ id: 'other', label: 'Other', rank: 'high' as const }] } : s)) };
    expect(checkMarketing(broken).map((i) => i.rule)).toEqual(expect.arrayContaining(['story-order', 'one-primary-action']));
    expect(MARKETING_RULES.every((r) => r.source.startsWith('https://'))).toBe(true);
  });
});

describe('MarketingPage draws it', () => {
  it('one h1 (the promise), every section, the call to action under one id', async () => {
    const b = brand();
    const pressed: string[] = [];
    const { el, root } = await mount(
      <AppgenomeProvider brand={b}>
        <MarketingPage page={marketingSpec(b, facts)} facts={facts} onAction={(id) => pressed.push(id)} />
      </AppgenomeProvider>,
    );
    const h1 = el.querySelectorAll('[aria-level="1"]');
    expect(h1.length).toBe(1);
    expect(h1[0]!.textContent).toBe(facts.promise);
    const ctas = el.querySelectorAll<HTMLElement>('[data-action="get-app"]');
    expect(ctas.length).toBe(3);
    expect(new Set(Array.from(el.querySelectorAll<HTMLElement>('[data-emphasis="high"]')).map((x) => x.dataset.action))).toEqual(new Set(['get-app']));
    for (const text of ['Booked in a minute.', 'Book in two taps', 'Plus', 'Is my data safe?']) expect(el.textContent).toContain(text);
    ctas[0]!.click();
    expect(pressed).toEqual(['get-app']);
    root.unmount();
  });
});
