import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { AppContext } from '../../runtime/app-context';
import { useTheme } from '../../runtime/theme';
import { Fab } from '../ui/extended';
import { IconButton, type IconSource } from '../ui/kit';
import { Button } from '../ui/primitives';
import { SideNav } from '../ui/sidenav';
import { TabBar, useWideWeb, type TabBarItem } from './shared';

/**
 * The app's frame, shaped by the platform it is drawn for: where the
 * destinations live and where the one main action goes.
 *
 * - iOS: a tab bar at the bottom; the main action sits in the top bar (HIG: no
 *   floating buttons).
 * - Android: the M3 navigation bar at the bottom; the main action floats over
 *   the content at the end, above the bar (M3 FAB).
 * - Web: on a phone-sized window, like a phone; on a window two phones wide,
 *   a side menu instead of a tab bar, with the main action at its top (M3
 *   navigation drawer).
 *
 * The genome decides within each (fab.place, tab-bar genes); the screens never
 * do. Screens read the placed action with useMainAction: `inBar` goes in their
 * top bar, `floating` in Page's fab slot.
 */

export type AppNavTab = Omit<TabBarItem, 'active' | 'onPress'>;
export type MainAction = { icon: IconSource; label: string; onPress: () => void };
/** Where the main action is drawn: in the top bar, floating, or at the top of the side menu. */
export type ActionPlacement = 'bar' | 'float' | 'menu';

type Placed = { placement: ActionPlacement; inBar: ReactNode; floating: ReactNode };
const NONE: Placed = { placement: 'float', inBar: null, floating: null };
const MainActionContext = createContext<Placed>(NONE);

/** The main action as this platform places it: put `inBar` in the screen's top bar and `floating` in Page's fab slot. */
export const useMainAction = (): Placed => useContext(MainActionContext);

/** Where this theme puts a main action (a wide web window puts it in its side menu). */
export const actionPlacement = (genes: { fab?: { place?: string } }, wide: boolean): ActionPlacement =>
  wide ? 'menu' : genes.fab?.place === 'inline' ? 'bar' : 'float';

export const AppNav = ({
  tabs,
  current,
  onPick,
  action,
  showTabs = true,
  label = 'Sections',
  title,
  children,
}: {
  tabs: readonly AppNavTab[];
  /** The current destination's id; null on a detail screen (no tab lit). */
  current: string | null;
  onPick: (id: string) => void;
  /** The one main action of the current screen, if it has one. */
  action?: MainAction | null;
  /** False in a full-screen flow (checkout, onboarding): no tabs, no side menu. */
  showTabs?: boolean;
  /** The side menu's accessible name. */
  label?: string;
  /** The side menu's heading. Absent = the brand's name. */
  title?: string;
  children: ReactNode;
}) => {
  const theme = useTheme();
  const app = useContext(AppContext);
  const [wide, onLayout] = useWideWeb();
  const menu = wide && showTabs;
  const placement = actionPlacement(theme.genes, menu);
  const placed = useMemo<Placed>(() => {
    if (!action) return { ...NONE, placement };
    if (placement === 'bar') return { placement, inBar: <IconButton icon={action.icon} label={action.label} tone="accent" onPress={action.onPress} />, floating: null };
    if (placement === 'float') return { placement, inBar: null, floating: <Fab icon={action.icon} label={action.label} onPress={action.onPress} /> };
    return { placement, inBar: null, floating: null };
  }, [action, placement]);
  return (
    <MainActionContext.Provider value={placed}>
      <View onLayout={onLayout} style={{ flex: 1, flexDirection: menu ? 'row' : 'column', backgroundColor: theme.colors.bg }}>
        {menu ? (
          <View style={{ width: theme.ui.layout.phone / 2, paddingTop: theme.ui.space.gutter, paddingHorizontal: theme.ui.space.gutter, gap: theme.ui.space.stack }}>
            {action ? <Button label={action.label} onPress={action.onPress} /> : null}
            <SideNav label={label} value={current ?? ''} onChange={onPick} groups={[{ title: title ?? app?.spec.brand.name ?? '', items: tabs.map((t) => ({ id: t.id, label: t.label })) }]} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>{children}</View>
        {showTabs && !menu ? <TabBar items={tabs.map((t) => ({ ...t, active: t.id === current, onPress: () => onPick(t.id) }))} /> : null}
      </View>
    </MainActionContext.Provider>
  );
};
