import { ListGroup, ListRow, Page, ScreenTitle, WeekStrip } from 'appgenome';
import { addDays, dayKey, dayTitle, formatDay } from '../data/dates';
import { dueWithin } from '../data/schedule';
import { useStore } from '../data/store';
import { amountText } from '../data/units';
import type { CareKind, Plant } from '../data/types';

type Item = { plant: Plant; kind: CareKind };

export const Week = () => {
  const { data } = useStore();
  const today = dayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const byDay = new Map<string, Item[]>(days.map((day) => [day, []]));
  for (const plant of data.plants)
    for (const kind of ['water', 'feed'] as const)
      for (const day of dueWithin(data, plant, kind, today, days.length)) byDay.get(day)?.push({ plant, kind });
  return (
    <Page>
      <ScreenTitle overline={`${formatDay(days[0] ?? today, { day: 'numeric', month: 'short' })} to ${formatDay(days[6] ?? today, { day: 'numeric', month: 'short' })}`} title="Week" />
      <WeekStrip
        days={days.map((key, i) => ({
          key,
          weekday: formatDay(key, { weekday: 'short' }),
          day: formatDay(key, { day: 'numeric' }),
          count: byDay.get(key)?.length ?? 0,
          today: i === 0,
        }))}
      />
      {days.map((day) => {
        const items = byDay.get(day) ?? [];
        return (
          <ListGroup key={day} title={`${dayTitle(day, today)} · ${items.length} due`}>
            {items.length === 0 ? (
              <ListRow title="Nothing due" subtitle="A quiet day" last />
            ) : (
              items.map((item, i) => (
                <ListRow
                  key={`${item.plant.id}-${item.kind}`}
                  title={item.plant.name}
                  subtitle={item.kind === 'water' ? `Water · ${amountText(item.plant.waterMl, data.settings.unit)}` : `Feed · every ${item.plant.feedEvery} ${item.plant.feedEvery === 1 ? 'week' : 'weeks'}`}
                  last={i === items.length - 1}
                />
              ))
            )}
          </ListGroup>
        );
      })}
    </Page>
  );
};
