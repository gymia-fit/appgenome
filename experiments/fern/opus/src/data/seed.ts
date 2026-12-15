import { addDays, todayISO } from './dates';
import type { CareEvent, Light, Plant, State } from './types';

type SeedPlant = {
  name: string;
  species: string;
  room: string;
  water: number;
  feed: number;
  light: Light;
  ml: number;
  /** Days since the last watering; above `water` means overdue. */
  wateredAgo: number;
  /** Days since the last feed. */
  fedAgo: number;
};

const ROOM = { living: 'Living room', bedroom: 'Bedroom', kitchen: 'Kitchen', bathroom: 'Bathroom' };

const PLANTS: SeedPlant[] = [
  { name: 'Monty', species: 'Monstera deliciosa', room: ROOM.living, water: 7, feed: 4, light: 'medium', ml: 500, wateredAgo: 7, fedAgo: 12 },
  { name: 'Fig', species: 'Ficus lyrata', room: ROOM.living, water: 7, feed: 4, light: 'bright', ml: 600, wateredAgo: 4, fedAgo: 20 },
  { name: 'Pip', species: 'Pilea peperomioides', room: ROOM.living, water: 7, feed: 4, light: 'medium', ml: 200, wateredAgo: 2, fedAgo: 6 },
  { name: 'Sage', species: 'Dracaena trifasciata', room: ROOM.bedroom, water: 14, feed: 8, light: 'low', ml: 250, wateredAgo: 9, fedAgo: 30 },
  { name: 'Zed', species: 'Zamioculcas zamiifolia', room: ROOM.bedroom, water: 14, feed: 8, light: 'low', ml: 300, wateredAgo: 13, fedAgo: 40 },
  { name: 'Lily', species: 'Spathiphyllum wallisii', room: ROOM.bedroom, water: 5, feed: 6, light: 'low', ml: 350, wateredAgo: 7, fedAgo: 18 },
  { name: 'Goldie', species: 'Epipremnum aureum', room: ROOM.kitchen, water: 7, feed: 4, light: 'medium', ml: 300, wateredAgo: 3, fedAgo: 28 },
  { name: 'Basil', species: 'Ocimum basilicum', room: ROOM.kitchen, water: 2, feed: 2, light: 'bright', ml: 150, wateredAgo: 3, fedAgo: 5 },
  { name: 'Vera', species: 'Aloe vera', room: ROOM.kitchen, water: 14, feed: 8, light: 'bright', ml: 150, wateredAgo: 6, fedAgo: 25 },
  { name: 'Rosie', species: 'Goeppertia roseopicta', room: ROOM.bathroom, water: 5, feed: 4, light: 'medium', ml: 250, wateredAgo: 5, fedAgo: 9 },
  { name: 'Frond', species: 'Nephrolepis exaltata', room: ROOM.bathroom, water: 3, feed: 4, light: 'medium', ml: 200, wateredAgo: 4, fedAgo: 15 },
  { name: 'Moth', species: 'Phalaenopsis amabilis', room: ROOM.bathroom, water: 7, feed: 3, light: 'medium', ml: 100, wateredAgo: 1, fedAgo: 11 },
];

/** Small deterministic jitter so the history looks lived-in but is the same on every load. */
function jitter(i: number, step: number): number {
  const v = Math.sin(i * 12.9898 + step * 78.233) * 43758.5453;
  const r = v - Math.floor(v);
  return r < 0.2 ? -1 : r > 0.85 ? 1 : 0;
}

export function createSeedState(today = todayISO()): State {
  const plants: Plant[] = [];
  const events: CareEvent[] = [];
  const start = addDays(today, -30);

  PLANTS.forEach((s, i) => {
    const id = `p${i + 1}`;
    plants.push({
      id,
      name: s.name,
      species: s.species,
      room: s.room,
      waterEveryDays: s.water,
      feedEveryWeeks: s.feed,
      light: s.light,
      waterAmountMl: s.ml,
      addedOn: addDays(today, -120 - i * 9),
    });

    let date = addDays(today, -s.wateredAgo);
    let step = 0;
    while (date >= start) {
      const amount = s.ml + jitter(i, step) * Math.round(s.ml * 0.1);
      events.push({ id: `${id}-w${step}`, plantId: id, kind: 'water', date, amountMl: amount });
      step += 1;
      date = addDays(date, -(s.water + (step > 0 ? jitter(i, step + 7) : 0)));
    }

    let feedDate = addDays(today, -s.fedAgo);
    let feedStep = 0;
    // The latest feed is always kept, even when it is older than a month.
    while (feedStep === 0 || feedDate >= start) {
      events.push({ id: `${id}-f${feedStep}`, plantId: id, kind: 'feed', date: feedDate });
      feedStep += 1;
      feedDate = addDays(feedDate, -s.feed * 7);
    }
  });

  return {
    today,
    plants,
    events,
    settings: { remindersOn: true, reminderMinutes: 8 * 60, unit: 'ml' },
  };
}
