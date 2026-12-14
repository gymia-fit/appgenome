import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useWelcomeModel } from '../../domain/fitness/models';
import type { Settings, Workout } from '../../domain/fitness/types';
import { useApp, useActions } from '../../runtime/app-context';
import { useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Page, Row, Tap, Txt } from '../ui/primitives';
import { IconButton } from '../ui/kit';
import { Field } from '../ui/field';
import { StepIndicator, haptic } from '../ui/blocks';

/**
 * First run. Four answers personalise the app the way NTC, Peloton and Hevy do
 * in their first minute: weekly goal (home ring and streak), styles (what Home
 * suggests), reminder time, units. Skippable, and reachable again from Profile.
 */

type Answers = { goalPerWeek: number; styles: Workout['style'][]; reminderTime: Settings['reminderTime']; units: Settings['units'] };

const GOALS = [2, 3, 4, 5] as const;
const STYLE_LABELS: Record<Workout['style'], string> = { strength: 'Strength', conditioning: 'Conditioning', mobility: 'Mobility', flow: 'Flow and breath' };
const TIMES: { value: Settings['reminderTime']; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'midday', label: 'Midday' },
  { value: 'evening', label: 'Evening' },
];

const useAnswers = () => {
  const m = useWelcomeModel();
  const [a, setA] = useState<Answers>(() => ({
    goalPerWeek: m.member?.goalPerWeek ?? 3,
    styles: m.member?.styles ?? [],
    reminderTime: m.settings?.reminderTime ?? 'evening',
    units: m.settings?.units ?? 'kg',
  }));
  return { m, a, set: (patch: Partial<Answers>) => setA((x) => ({ ...x, ...patch })) };
};

const Question = ({ id, a, set }: { id: number; a: Answers; set: (p: Partial<Answers>) => void }) => {
  switch (id) {
    case 0:
      return (
        <Field
          ask="pick"
          labelHidden
          label="Sessions a week"
          value={String(a.goalPerWeek)}
          onChange={(v) => set({ goalPerWeek: Number(v) })}
          options={GOALS.map((g) => ({ value: String(g), label: String(g) }))}
        />
      );
    case 1:
      return (
        <Card>
          <Field
            ask="multi"
            labelHidden
            label="Styles you enjoy"
            options={(Object.keys(STYLE_LABELS) as Workout['style'][]).map((s) => ({ value: s, label: STYLE_LABELS[s] }))}
            value={a.styles}
            onChange={(styles) => set({ styles })}
          />
        </Card>
      );
    case 2:
      return (
        <Card>
          <Field ask="pick" labelHidden label="Reminder time" value={a.reminderTime} onChange={(v) => set({ reminderTime: v })} options={TIMES} />
        </Card>
      );
    default:
      return (
        <Field
          ask="pick"
          labelHidden
          label="Units"
          value={a.units}
          onChange={(v) => set({ units: v })}
          options={[
            { value: 'kg', label: 'Kilograms' },
            { value: 'lb', label: 'Pounds' },
          ]}
        />
      );
  }
};

const QUESTIONS = [
  { title: 'How often do you want to train?', hint: 'Sessions a week. Your home screen counts toward it.' },
  { title: 'What do you enjoy?', hint: 'We suggest these first. Pick any, or none.' },
  { title: 'When should we remind you?', hint: 'One nudge on days you usually train.' },
  { title: 'Kilograms or pounds?', hint: 'For every weight in the app.' },
];

const Close = ({ onPress }: { onPress: () => void }) => (
  <View style={{ alignSelf: 'flex-end' }}>
    <IconButton icon="close" label="Skip setup" tone="filled" onPress={onPress} />
  </View>
);

/* ---------- welcome.steps: one question per screen ---------- */

export const WelcomeSteps = () => {
  const { m, a, set } = useAnswers();
  const act = useActions('welcome');
  const nav = useNavActions();
  const theme = useTheme();
  const { spec } = useApp();
  const [step, setStep] = useState(0);
  const last = step === QUESTIONS.length - 1;
  const q = QUESTIONS[step]!;
  const done = () => {
    haptic(theme);
    void m.finish(a);
    nav.switchTo('home');
  };
  return (
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <StepIndicator step={step} count={QUESTIONS.length} />
        <Close onPress={() => nav.switchTo('home')} />
      </Row>
      <View style={{ gap: theme.ui.space.inline }}>
        {step === 0 ? <Txt variant="label">Welcome to {spec.brand.name}</Txt> : null}
        <Txt variant="display">{q.title}</Txt>
        <Txt muted>{q.hint}</Txt>
      </View>
      <Question id={step} a={a} set={set} />
      <View style={{ gap: theme.ui.space.inline }}>
        <Button label={last ? 'Start training' : 'Continue'} {...act('continue')} onPress={() => (last ? done() : setStep(step + 1))} />
        {step > 0 ? (
          <Tap label="Back" onPress={() => setStep(step - 1)} style={{ alignSelf: 'center' }}>
            <Txt variant="headline" color={theme.colors.accentText}>Back</Txt>
          </Tap>
        ) : null}
      </View>
    </Page>
  );
};

/* ---------- welcome.single: every question on one calm page ---------- */

export const WelcomeSingle = () => {
  const { m, a, set } = useAnswers();
  const act = useActions('welcome');
  const nav = useNavActions();
  const theme = useTheme();
  const { spec } = useApp();
  const section = (i: number, child: ReactNode) => (
    <View key={i} style={{ gap: theme.ui.space.inline }}>
      <Txt variant="headline">{QUESTIONS[i]!.title}</Txt>
      <Txt variant="caption">{QUESTIONS[i]!.hint}</Txt>
      {child}
    </View>
  );
  return (
    <Page>
      <Close onPress={() => nav.switchTo('home')} />
      <View style={{ gap: theme.ui.space.inline }}>
        <Txt variant="label">Welcome to {spec.brand.name}</Txt>
        <Txt variant="display">Make it yours</Txt>
        <Txt muted>Four answers, all changeable later in Profile.</Txt>
      </View>
      {QUESTIONS.map((_, i) => section(i, <Question id={i} a={a} set={set} />))}
      <Button
        label="Start training"
        {...act('start-training')}
        onPress={() => {
          haptic(theme);
          void m.finish(a);
          nav.switchTo('home');
        }}
      />
    </Page>
  );
};
