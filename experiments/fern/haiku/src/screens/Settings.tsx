import { Card, Field, Page, ScreenTitle, TimePicker, Txt } from 'appgenome';
import { REMINDER_SLOTS } from '../data/seed';
import { UNIT_OPTIONS } from '../data/options';
import { useStore } from '../data/store';
import type { Unit } from '../data/types';

export const Settings = () => {
  const { data, dispatch } = useStore();
  return (
    <Page>
      <ScreenTitle title="Settings" />
      <Card>
        <TimePicker
          label="Reminder time"
          value={data.settings.reminder}
          slots={REMINDER_SLOTS}
          onChange={(reminder) => dispatch({ type: 'settings', patch: { reminder } })}
        />
      </Card>
      <Card>
        <Field
          ask="pick"
          label="Watering unit"
          hint="Used for every amount Fern shows"
          options={UNIT_OPTIONS}
          value={data.settings.unit}
          onChange={(unit: Unit) => dispatch({ type: 'settings', patch: { unit } })}
        />
      </Card>
      <Txt variant="caption" muted>
        Fern shows the plants due each day from this time, and the Week tab lists the next seven days.
      </Txt>
    </Page>
  );
};
