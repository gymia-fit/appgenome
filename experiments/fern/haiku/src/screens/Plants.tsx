import { useState } from 'react';
import { EmptyState, FilterBar, ListGroup, ListRow, Page, ScreenTitle, SearchField, Txt } from 'appgenome';
import { dayKey, shortDue } from '../data/dates';
import { nextDue } from '../data/schedule';
import { ROOMS, type Room } from '../data/types';
import { useStore } from '../data/store';

type RoomFilter = 'All' | Room;

const ROOM_FILTERS: { value: RoomFilter; label: string }[] = [{ value: 'All', label: 'All' }, ...ROOMS.map((room) => ({ value: room, label: room }))];

export const Plants = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const { data } = useStore();
  const today = dayKey();
  const [query, setQuery] = useState('');
  const [room, setRoom] = useState<RoomFilter>('All');
  const needle = query.trim().toLowerCase();
  const shown = data.plants
    .filter((p) => (room === 'All' || p.room === room) && (needle === '' || `${p.name} ${p.species}`.toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Page>
      <ScreenTitle overline={`${data.plants.length} plants in ${ROOMS.length} rooms`} title="Plants" />
      <SearchField label="Search plants" value={query} onChangeText={setQuery} />
      <FilterBar label="Room" options={ROOM_FILTERS} value={room} onChange={setRoom} />
      {shown.length === 0 ? (
        <EmptyState icon="search" title="No plants match" body="Try another name, or pick All rooms." />
      ) : (
        <ListGroup>
          {shown.map((plant, i) => {
            const water = nextDue(data, plant, 'water', today);
            return (
              <ListRow
                key={plant.id}
                title={plant.name}
                subtitle={`${plant.species} · ${plant.room}`}
                onPress={() => onOpen(plant.id)}
                last={i === shown.length - 1}
                trailing={
                  <Txt variant="caption" muted>
                    {`Water ${shortDue(water, today).toLowerCase()}`}
                  </Txt>
                }
              />
            );
          })}
        </ListGroup>
      )}
    </Page>
  );
};
