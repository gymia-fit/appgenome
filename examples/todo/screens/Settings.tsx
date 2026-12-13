import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Dialog, Divider, Field, Icon, Row, ScreenTitle, SectionHeader, Txt, useTheme } from '../../../src/ui';
import type { Settings } from '../model';
import { useUi } from '../nav';
import { Screen } from '../parts';
import { seedState } from '../seed';
import { useTodo } from '../store';
import { PlatformField } from '../../platform';

const WHEN: readonly { value: Settings['remindAt']; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'midday', label: 'Midday' },
  { value: 'evening', label: 'Evening' },
];

export const SettingsScreen = () => {
  const theme = useTheme();
  const { state, dispatch, brand, applyBrand, setLogo } = useTodo();
  const ui = useUi();
  const [confirmReset, setConfirmReset] = useState(false);
  const s = state.settings;
  const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });

  return (
    <Screen>
      <ScreenTitle title="You" overline="Settings" />

      <Card>
        <Row>
          <Icon name="image" size="md" color={theme.colors.accentText} />
          <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
            <Txt variant="headline">{brand ? brand.name : 'No look yet'}</Txt>
            <Txt variant="caption">{brand ? brand.tagline ?? 'Your own look is on.' : 'The app is still plain grey.'}</Txt>
          </View>
        </Row>
        <Button label={brand ? 'Change the look' : 'Make it yours'} onPress={() => ui.push({ name: 'brand' })} />
        {brand ? (
          <Button
            label="Back to plain grey"
            kind="ghost"
            onPress={() => {
              applyBrand(null);
              setLogo(null);
              ui.toast('Back to plain grey', () => applyBrand(brand));
            }}
          />
        ) : null}
      </Card>

      <SectionHeader title="Platform" />
      <Card>
        <PlatformField />
      </Card>

      <SectionHeader title="Reminders" />
      <Card>
        <Field ask="toggle" label="Daily reminder" hint="A nudge with what is due." value={s.reminders} onChange={(reminders) => set({ reminders })} />
        {s.reminders ? (
          <>
            <Divider />
            <Field ask="pick" label="Remind me in the" options={WHEN} value={s.remindAt} onChange={(remindAt) => set({ remindAt })} />
          </>
        ) : null}
      </Card>

      <SectionHeader title="Tasks" />
      <Card>
        <Field ask="pick" label="New tasks go to" options={state.lists.map((l) => ({ value: l.id, label: l.name }))} value={s.defaultList} onChange={(defaultList) => set({ defaultList })} />
        <Divider />
        <Field ask="amount" label="Daily goal" min={1} max={10} unit="tasks" value={s.dailyGoal} onChange={(dailyGoal) => set({ dailyGoal })} />
        <Divider />
        <Field ask="toggle" label="Show what I finished today" value={s.showDone} onChange={(showDone) => set({ showDone })} />
      </Card>

      <SectionHeader title="Demo" />
      <Button label="Reset demo data" kind="ghost" onPress={() => setConfirmReset(true)} />
      <Dialog
        visible={confirmReset}
        title="Start over?"
        body="Your tasks and lists go back to the sample ones. Your look stays."
        confirm="Reset"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          dispatch({ type: 'replace', state: seedState() });
          ui.toast('Sample tasks are back');
        }}
      />
    </Screen>
  );
};
