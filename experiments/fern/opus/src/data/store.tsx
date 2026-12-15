import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { createSeedState } from './seed';
import type { CareEvent, CareKind, Plant, PlantDraft, Settings, State } from './types';

type Action =
  | { type: 'addPlant'; plant: Plant }
  | { type: 'updatePlant'; id: string; draft: PlantDraft }
  | { type: 'deletePlant'; id: string }
  | { type: 'restorePlant'; plant: Plant; events: CareEvent[] }
  | { type: 'logCare'; event: CareEvent }
  | { type: 'removeEvent'; id: string }
  | { type: 'settings'; patch: Partial<Settings> };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'addPlant':
      return { ...state, plants: [...state.plants, action.plant] };
    case 'updatePlant':
      return { ...state, plants: state.plants.map((p) => (p.id === action.id ? { ...p, ...action.draft } : p)) };
    case 'deletePlant':
      return {
        ...state,
        plants: state.plants.filter((p) => p.id !== action.id),
        events: state.events.filter((e) => e.plantId !== action.id),
      };
    case 'restorePlant':
      return { ...state, plants: [...state.plants, action.plant], events: [...state.events, ...action.events] };
    case 'logCare':
      return { ...state, events: [...state.events, action.event] };
    case 'removeEvent':
      return { ...state, events: state.events.filter((e) => e.id !== action.id) };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
  }
}

let counter = 0;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

export type Actions = {
  addPlant: (draft: PlantDraft) => Plant;
  updatePlant: (id: string, draft: PlantDraft) => void;
  deletePlant: (id: string) => void;
  restorePlant: (plant: Plant, events: CareEvent[]) => void;
  logCare: (plant: Plant, kind: CareKind) => CareEvent;
  removeEvent: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
};

type Store = { state: State; actions: Actions };

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => createSeedState());

  const actions = useMemo<Actions>(
    () => ({
      addPlant: (draft) => {
        const plant: Plant = { ...draft, id: newId('p'), addedOn: state.today };
        dispatch({ type: 'addPlant', plant });
        return plant;
      },
      updatePlant: (id, draft) => dispatch({ type: 'updatePlant', id, draft }),
      deletePlant: (id) => dispatch({ type: 'deletePlant', id }),
      restorePlant: (plant, events) => dispatch({ type: 'restorePlant', plant, events }),
      logCare: (plant, kind) => {
        const event: CareEvent = {
          id: newId('e'),
          plantId: plant.id,
          kind,
          date: state.today,
          amountMl: kind === 'water' ? plant.waterAmountMl : undefined,
        };
        dispatch({ type: 'logCare', event });
        return event;
      },
      removeEvent: (id) => dispatch({ type: 'removeEvent', id }),
      updateSettings: (patch) => dispatch({ type: 'settings', patch }),
    }),
    [state.today],
  );

  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
