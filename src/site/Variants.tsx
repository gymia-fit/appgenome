import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { APPS } from '../apps';
import { Field } from '../archetypes/ui/field';
import { Staggered } from '../archetypes/ui/motion';
import { controlFor, MOTION_STYLES, type FieldAsk } from '../engine/behaviour';
import { completeGenome } from '../engine/components';
import type { AppSpec } from '../engine/spec';
import { Btn, T, useSite } from './chrome';
import { SHOWCASE } from './Showcase';
import { PREVIEW_WIDTH, Themed } from './Themed';

const LEVELS = [
  { value: 'new', label: 'New' },
  { value: 'regular', label: 'Regular' },
  { value: 'pro', label: 'Pro' },
];
const FOCUS = [
  { value: 'legs', label: 'Legs' },
  { value: 'back', label: 'Back' },
  { value: 'core', label: 'Core' },
];

/** The questions the booking form asks, for the captions under each preview. */
const ASKS: { name: string; ask: FieldAsk }[] = [
  { name: 'Reminder', ask: { kind: 'toggle', applies: 'now' } },
  { name: 'Level', ask: { kind: 'pick', options: LEVELS.map((o) => o.label) } },
  { name: 'Focus', ask: { kind: 'multi', options: FOCUS.map((o) => o.label) } },
  { name: 'Length', ask: { kind: 'amount', min: 20, max: 60, step: 5 } },
];

/** One business form, the same in every brand: only the controls and motion differ. */
const BookingForm = () => {
  const [remind, setRemind] = useState(true);
  const [level, setLevel] = useState('regular');
  const [focus, setFocus] = useState<string[]>(['core']);
  const [minutes, setMinutes] = useState(45);
  return (
    <Staggered>
      <Field ask="toggle" applies="now" label="Remind me an hour before" value={remind} onChange={setRemind} />
      <Field ask="pick" label="Level" options={LEVELS} value={level} onChange={setLevel} />
      <Field ask="multi" label="Focus" options={FOCUS} value={focus} onChange={setFocus} />
      <Field ask="amount" label="Length" min={20} max={60} step={5} unit="min" value={minutes} onChange={setMinutes} />
    </Staggered>
  );
};

const Column = ({ title, spec, run }: { title: string; spec: AppSpec; run: number }) => {
  const { theme } = useSite();
  const genome = useMemo(() => completeGenome(spec.components, spec.tokens), [spec]);
  const controls = ASKS.map(({ name, ask }) => `${name}: ${controlFor(genome, ask).control}`).join(' · ');
  const motion = (['enter', 'press', 'select'] as const).map((p) => `${p} ${genome.motion?.[p] ?? MOTION_STYLES[p][0]}`).join(' · ');
  return (
    <View style={{ width: PREVIEW_WIDTH, maxWidth: '100%', gap: theme.ui.space.inline }}>
      <T size={14} bold>{title}</T>
      <Themed spec={spec}>
        <BookingForm key={run} />
      </Themed>
      <T size={12} muted>{controls}</T>
      <T size={12} faint>{`Moves: ${motion}`}</T>
    </View>
  );
};

/**
 * Generated controls and motion: one booking form, asked by four brands. The
 * first column is this site's own design, so shuffling the site changes it too.
 */
export const Variants = ({ site, seed }: { site: AppSpec; seed: number }) => {
  const { theme } = useSite();
  const [run, setRun] = useState(0);
  const columns = [{ title: seed === 1 ? 'This site' : `This site, seed ${seed}`, spec: site }, ...SHOWCASE.map((id) => ({ title: APPS[id]!.spec.brand.name, spec: APPS[id]!.spec }))];
  return (
    <View style={{ gap: theme.ui.space.inset }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.ui.space.inset }}>
        {columns.map((c) => <Column key={c.title} title={c.title} spec={c.spec} run={run} />)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Btn label="Play the arrivals again" onPress={() => setRun((r) => r + 1)} />
      </View>
    </View>
  );
};
