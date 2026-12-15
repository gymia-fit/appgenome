import { createContext, useContext } from 'react';
import type { IconName } from '../ui/Icon';

export type Tab = 'today' | 'plants' | 'week' | 'settings';

export const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: 'today', label: 'Today', icon: 'droplet' },
  { key: 'plants', label: 'Plants', icon: 'leaf' },
  { key: 'week', label: 'Week', icon: 'calendar' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

export type Route = { name: 'plant'; plantId: string };

export type Overlay =
  | { kind: 'plantForm'; plantId?: string }
  | { kind: 'confirmDelete'; plantId: string }
  | { kind: 'timePicker' };

export type ToastMessage = { id: number; text: string; actionLabel?: string; onAction?: () => void };

export type Nav = {
  tab: Tab;
  stack: Route[];
  setTab: (tab: Tab) => void;
  push: (route: Route) => void;
  pop: () => void;
  /** Pops every pushed screen in every tab that shows this plant. */
  dropPlant: (plantId: string) => void;
  overlay: Overlay | null;
  open: (overlay: Overlay) => void;
  close: () => void;
  toast: (text: string, actionLabel?: string, onAction?: () => void) => void;
};

export const NavContext = createContext<Nav | null>(null);

export function useNav(): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav must be used inside the shell');
  return nav;
}

export function tabLabel(tab: Tab): string {
  return TABS.find((t) => t.key === tab)?.label ?? '';
}
