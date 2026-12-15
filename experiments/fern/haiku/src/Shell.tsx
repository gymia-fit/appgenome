import { useState, type ReactNode } from 'react';
import { AppNav, type MainAction } from 'appgenome';
import { useStore } from './data/store';
import type { Plant } from './data/types';
import { Plants } from './screens/Plants';
import { PlantDetail } from './screens/PlantDetail';
import { PlantForm } from './screens/PlantForm';
import { Settings } from './screens/Settings';
import { Today } from './screens/Today';
import { Week } from './screens/Week';

export type Tab = 'today' | 'plants' | 'week' | 'settings';

const TABS = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'plants', label: 'Plants', icon: 'nutrition' },
  { id: 'week', label: 'Week', icon: 'calendar' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
] as const;

/**
 * The app's sections. Navigation is plain state: a tab, and a plant open on
 * top of the Plants tab. AppNav draws the tab bar, side menu or M3 bar per platform.
 */
export const Shell = ({ initialTab = 'today', initialPlantId = null }: { initialTab?: Tab; initialPlantId?: string | null }) => {
  const { data } = useStore();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [plantId, setPlantId] = useState<string | null>(initialPlantId);
  const [form, setForm] = useState<{ key: number; plant?: Plant } | null>(null);
  const plant = data.plants.find((p) => p.id === plantId);

  const openForm = (target?: Plant) => setForm((f) => ({ key: (f?.key ?? 0) + 1, plant: target }));
  const pick = (id: string) => {
    setTab(id as Tab);
    setPlantId(null);
  };

  let content: ReactNode;
  if (plant) {
    content = <PlantDetail plant={plant} onBack={() => setPlantId(null)} onEdit={() => openForm(plant)} onDeleted={() => setPlantId(null)} />;
  } else if (tab === 'plants') {
    content = <Plants onOpen={setPlantId} />;
  } else if (tab === 'week') {
    content = <Week />;
  } else if (tab === 'settings') {
    content = <Settings />;
  } else {
    content = <Today onOpen={setPlantId} />;
  }

  const action: MainAction | null = !plant && tab === 'plants' ? { icon: 'plus', label: 'Add plant', onPress: () => openForm() } : null;

  return (
    <>
      <AppNav tabs={TABS} current={plant ? null : tab} onPick={pick} action={action} title="Fern">
        {content}
      </AppNav>
      <PlantForm key={form?.key ?? 0} plant={form?.plant} visible={form !== null} onClose={() => setForm(null)} />
    </>
  );
};
