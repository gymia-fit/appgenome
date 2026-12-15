import { useState } from 'react';
import { BackButton, Button, Dialog, EmptyState, ListGroup, ListRow, Page, Row, ScreenTitle, SectionHeader, StatTile, Txt } from 'appgenome';
import { dayKey, dueWords, formatDay, shortDate } from '../data/dates';
import { careEntry, isDone, nextDue } from '../data/schedule';
import { useStore } from '../data/store';
import { LIGHT_LABEL } from '../data/format';
import { amountText } from '../data/units';
import type { Plant } from '../data/types';

export const PlantDetail = ({ plant, onBack, onEdit, onDeleted }: { plant: Plant; onBack: () => void; onEdit: () => void; onDeleted: () => void }) => {
  const { data, dispatch } = useStore();
  const today = dayKey();
  const [asking, setAsking] = useState(false);
  const unit = data.settings.unit;
  const nextWater = nextDue(data, plant, 'water', today);
  const nextFeed = nextDue(data, plant, 'feed', today);
  const wateredToday = isDone(data, plant.id, 'water', today);
  const fedToday = isDone(data, plant.id, 'feed', today);
  const history = data.care
    .filter((c) => c.plantId === plant.id)
    .sort((a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind));
  const log = (kind: 'water' | 'feed') => dispatch({ type: 'log', entry: careEntry(plant, kind, today) });
  return (
    <Page>
      <BackButton label="Plants" onPress={onBack} />
      <ScreenTitle overline={plant.species} title={plant.name} />
      <Row gap="inline">
        <StatTile label="Next water" value={shortDate(nextWater)} caption={dueWords(nextWater, today)} tone={nextWater < today ? 'danger' : undefined} />
        <StatTile label="Next feed" value={shortDate(nextFeed)} caption={dueWords(nextFeed, today)} tone={nextFeed < today ? 'danger' : undefined} />
      </Row>
      <Row gap="inline" wrap>
        <Button label={wateredToday ? 'Watered today' : 'Log watering'} disabled={wateredToday} onPress={() => log('water')} style={{ flex: 1 }} />
        <Button label={fedToday ? 'Fed today' : 'Log feed'} kind="secondary" disabled={fedToday} onPress={() => log('feed')} style={{ flex: 1 }} />
      </Row>
      <ListGroup title="Schedule">
        <ListRow title="Watering" subtitle={`Every ${plant.waterEvery} days · ${amountText(plant.waterMl, unit)}`} />
        <ListRow title="Feeding" subtitle={`Every ${plant.feedEvery} weeks`} />
        <ListRow title="Light" subtitle={LIGHT_LABEL[plant.light]} />
        <ListRow title="Room" subtitle={plant.room} last />
      </ListGroup>
      <SectionHeader title="Care history" />
      {history.length === 0 ? (
        <EmptyState icon="nutrition" title="No care logged yet" body="Log a watering or a feed to start the history." />
      ) : (
        <ListGroup>
          {history.map((c, i) => (
            <ListRow
              key={c.id}
              title={c.kind === 'water' ? 'Watered' : 'Fed'}
              subtitle={`${formatDay(c.date, { weekday: 'short', day: 'numeric', month: 'short' })}${c.ml ? ` · ${amountText(c.ml, unit)}` : ''}`}
              last={i === history.length - 1}
            />
          ))}
        </ListGroup>
      )}
      <Button label="Edit plant" kind="ghost" onPress={onEdit} />
      <Button label="Delete plant" kind="danger" onPress={() => setAsking(true)} />
      <Dialog
        visible={asking}
        title={`Delete ${plant.name}?`}
        body="Its care history goes too."
        confirm="Delete plant"
        destructive
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          dispatch({ type: 'deletePlant', plantId: plant.id });
          onDeleted();
        }}
      />
    </Page>
  );
};
