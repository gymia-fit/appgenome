import { useMemo } from 'react';
import { AppgenomeProvider, createBrand, MarketingPage, marketingSpec, type DomainModel, type MarketingFacts } from '../../src/ui';

/**
 * The marketing surface from the public API: one brand, the business's words
 * (facts) and, optionally, the domain model; the engine picks the story's
 * sections, their layouts, the type sizes, the one primary action and the
 * search snippet.
 */

const model: DomainModel = {
  objects: [{ id: 'doctor', label: 'Doctor' }, { id: 'appointment', label: 'Appointment', belongsTo: 'doctor' }, { id: 'result', label: 'Test result' }],
  tasks: [
    { id: 'book', label: 'Book an appointment in two taps', object: 'appointment', verb: 'create', frequency: 'weekly', importance: 'critical' },
    { id: 'check-in', label: 'Check in from the car park', object: 'appointment', verb: 'run', frequency: 'daily', importance: 'critical' },
    { id: 'doctors', label: 'Find the right doctor', object: 'doctor', verb: 'browse', frequency: 'monthly', importance: 'core' },
    { id: 'results', label: 'See your test results', object: 'result', verb: 'browse', frequency: 'monthly', importance: 'secondary' },
  ],
};

const facts: MarketingFacts = {
  name: 'North Clinic',
  promise: 'See a doctor this week, not next month',
  lead: 'Book, check in and get your results in one app. No phone queue, no paper forms.',
  cta: { id: 'get-app', label: 'Get the app' },
  secondary: { id: 'see-doctors', label: 'See our doctors' },
  proof: { numbers: [{ value: '4.8', label: 'App Store rating' }, { value: '2 days', label: 'Average wait for a visit' }, { value: '12k', label: 'Patients this year' }] },
  plans: [
    { id: 'basic', name: 'Pay per visit', price: '€0', period: 'month', points: ['Book any doctor', 'Results in the app'] },
    { id: 'plus', name: 'Plus', price: '€9', period: 'month', points: ['Same-week visits', 'Video calls', 'Family members'] },
  ],
  faq: [
    { q: 'Is my data safe?', a: 'Your records stay with the clinic; the app only shows them to you.' },
    { q: 'Can I book for my children?', a: 'Yes, add family members in Plus.' },
  ],
};

export const MarketingApp = () => {
  const brand = useMemo(() => createBrand({ name: facts.name, primary: '#0f766e', motion: 'gentle' }), []);
  const page = useMemo(() => marketingSpec(brand, facts, model), [brand]);
  return (
    <AppgenomeProvider brand={brand}>
      <MarketingPage page={page} facts={facts} onAction={() => undefined} />
    </AppgenomeProvider>
  );
};
