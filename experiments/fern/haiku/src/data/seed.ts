import { addDays, daysBetween } from './dates';
import type { AppData, CareEntry, CareKind, Plant } from './types';

type Spec = Omit<Plant, 'id'> & {
  id: string;
  /** Days since the last watering and the last feed (the history runs from these). */
  waterAgo: number;
  feedAgo: number;
};

const SPECS: Spec[] = [
  { id: 'monstera', name: 'Monstera', species: 'Monstera deliciosa', room: 'Living room', waterEvery: 7, feedEvery: 4, light: 'bright', waterMl: 300, waterAgo: 7, feedAgo: 20 },
  { id: 'snake', name: 'Snake plant', species: 'Dracaena trifasciata', room: 'Living room', waterEvery: 14, feedEvery: 8, light: 'low', waterMl: 150, waterAgo: 5, feedAgo: 12 },
  { id: 'pothos', name: 'Pothos', species: 'Epipremnum aureum', room: 'Office', waterEvery: 5, feedEvery: 4, light: 'medium', waterMl: 200, waterAgo: 9, feedAgo: 10 },
  { id: 'fig', name: 'Fiddle-leaf fig', species: 'Ficus lyrata', room: 'Living room', waterEvery: 7, feedEvery: 4, light: 'bright', waterMl: 400, waterAgo: 6, feedAgo: 14 },
  { id: 'lily', name: 'Peace lily', species: 'Spathiphyllum wallisii', room: 'Bedroom', waterEvery: 6, feedEvery: 6, light: 'medium', waterMl: 250, waterAgo: 6, feedAgo: 25 },
  { id: 'zz', name: 'ZZ plant', species: 'Zamioculcas zamiifolia', room: 'Office', waterEvery: 21, feedEvery: 8, light: 'low', waterMl: 150, waterAgo: 10, feedAgo: 28 },
  { id: 'basil', name: 'Basil', species: 'Ocimum basilicum', room: 'Kitchen', waterEvery: 2, feedEvery: 2, light: 'bright', waterMl: 100, waterAgo: 2, feedAgo: 15 },
  { id: 'cactus', name: 'Golden barrel', species: 'Echinocactus grusonii', room: 'Office', waterEvery: 21, feedEvery: 12, light: 'bright', waterMl: 60, waterAgo: 3, feedAgo: 27 },
  { id: 'fern', name: 'Boston fern', species: 'Nephrolepis exaltata', room: 'Bedroom', waterEvery: 2, feedEvery: 4, light: 'medium', waterMl: 300, waterAgo: 3, feedAgo: 9 },
  { id: 'spider', name: 'Spider plant', species: 'Chlorophytum comosum', room: 'Kitchen', waterEvery: 4, feedEvery: 4, light: 'medium', waterMl: 200, waterAgo: 4, feedAgo: 21 },
  { id: 'rosemary', name: 'Rosemary', species: 'Salvia rosmarinus', room: 'Kitchen', waterEvery: 6, feedEvery: 6, light: 'bright', waterMl: 120, waterAgo: 1, feedAgo: 12 },
  { id: 'orchid', name: 'Moth orchid', species: 'Phalaenopsis amabilis', room: 'Bedroom', waterEvery: 7, feedEvery: 2, light: 'medium', waterMl: 100, waterAgo: 9, feedAgo: 13 },
];

/** A month of care: every earlier watering or feed, stepping back from the last one. */
const history = (care: CareEntry[], plant: Plant, kind: CareKind, last: string, every: number, since: string): void => {
  for (let day = last; daysBetween(since, day) >= 0; day = addDays(day, -every))
    care.push({ id: `${plant.id}-${kind}-${day}`, plantId: plant.id, kind, date: day, ...(kind === 'water' ? { ml: plant.waterMl } : {}) });
};

/** Realistic data: 12 plants in 4 rooms, with care over the last month, relative to `today`. */
export const seedData = (today: string): AppData => {
  const since = addDays(today, -30);
  const plants: Plant[] = [];
  const care: CareEntry[] = [];
  for (const { waterAgo, feedAgo, ...plant } of SPECS) {
    plants.push(plant);
    history(care, plant, 'water', addDays(today, -waterAgo), plant.waterEvery, since);
    history(care, plant, 'feed', addDays(today, -feedAgo), plant.feedEvery * 7, since);
  }
  return { plants, care, settings: { reminder: '08:00', unit: 'ml' } };
};

export const REMINDER_SLOTS = ['06:00', '07:00', '08:00', '09:00', '12:00', '18:00', '20:00', '21:00'] as const;
