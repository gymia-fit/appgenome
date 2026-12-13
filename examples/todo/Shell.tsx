import { useMemo, useRef, useState, type ReactNode } from 'react';
import { AppNav, Brandmark, Enter, IconButton, Snackbar, TopBar, useMainAction, useSnackbar, type MainAction } from '../../src/ui';
import { dayFrom } from './model';
import { FloatingContext, TABS, UiContext, useNavState, type Tab, type Ui } from './nav';
import { BackBar } from './parts';
import { ListDetailScreen } from './screens/ListDetail';
import { ListsScreen } from './screens/Lists';
import { MakeItYours } from './screens/MakeItYours';
import { QuickAddSheet } from './screens/QuickAdd';
import { SettingsScreen } from './screens/Settings';
import { StatsScreen } from './screens/Stats';
import { TaskDetailScreen } from './screens/TaskDetail';
import { TodayScreen } from './screens/Today';
import { UpcomingScreen } from './screens/Upcoming';
import { useTodo } from './store';


/** The tabs' top bar: the brand's mark, search, and the new-task button where the platform puts it in the bar (iOS). */
const RootBar = ({ brandName, onSearch }: { brandName: string | null; onSearch: () => void }) => {
  const { inBar } = useMainAction();
  return (
    <TopBar
      // The app's name is its mark, not a screen title: each screen has its own (ScreenTitle), so the bar never adds a second one.
      leading={<Brandmark name={brandName ?? 'My tasks'} />}
      trailing={
        <>
          <IconButton icon="search" label="Search" onPress={onSearch} />
          {inBar}
        </>
      }
    />
  );
};

export const Shell = () => {
  const { onboarded, setOnboarded, brand } = useTodo();
  const nav = useNavState();
  const snack = useSnackbar();
  // useSnackbar hands out a new show() each render; the context keeps one stable function.
  const show = useRef(snack.show);
  show.current = snack.show;
  const [adding, setAdding] = useState<{ listId?: string; due?: string | null } | null>(null);
  const ui: Ui = useMemo(
    () => ({
      ...nav,
      toast: (message, undo) => show.current(message, undo),
      quickAdd: (preset) => setAdding(preset ?? {}),
    }),
    [nav],
  );

  const finish = (applied: unknown) => {
    setOnboarded(true);
    if (nav.top?.name === 'brand') nav.back();
    nav.go('today');
    if (applied) snack.show('Your look is on');
  };

  const top = nav.top;
  let body: ReactNode;
  let adds: { listId?: string; due?: string | null } | null = null;
  if (!onboarded) body = <MakeItYours firstRun onDone={finish} />;
  else if (top?.name === 'brand')
    body = (
      <>
        <BackBar />
        <MakeItYours firstRun={false} onDone={finish} />
      </>
    );
  else if (top?.name === 'task') body = <TaskDetailScreen id={top.id} />;
  else if (top?.name === 'list') {
    body = <ListDetailScreen id={top.id} />;
    adds = { listId: top.id };
  } else {
    const screens = { today: <TodayScreen />, upcoming: <UpcomingScreen />, lists: <ListsScreen />, stats: <StatsScreen />, settings: <SettingsScreen /> };
    body = (
      <>
        {/* The brand's mark once there is a brand (a monogram until a logo is dropped); plain words before. */}
        <RootBar brandName={brand?.name ?? null} onSearch={() => nav.go('lists')} />
        {screens[nav.tab]}
      </>
    );
    if (nav.tab === 'today' || nav.tab === 'upcoming' || nav.tab === 'lists') adds = nav.tab === 'upcoming' ? { due: dayFrom(1) } : {};
  }
  // The one main action: AppNav puts it in the top bar (iOS), floating (Android) or atop the side menu (wide web).
  const action: MainAction | null = adds ? { icon: 'plus', label: 'New task', onPress: () => ui.quickAdd(adds ?? {}) } : null;
  // Each screen's Page stacks the snackbar above the bottom (and a floating new-task button above it).
  const floating = { snackbar: <Snackbar {...snack.props} /> };
  // Each screen arrives with the brand's motion; the key replays it on every change of screen.
  const screenKey = !onboarded ? 'welcome' : top ? `${top.name}-${'id' in top ? top.id : ''}` : nav.tab;

  return (
    <UiContext.Provider value={ui}>
      <FloatingContext.Provider value={floating}>
        {/* Tabs and the main action, placed for the platform; quick add opens inside the app's frame. */}
        <AppNav tabs={TABS} current={nav.tab} onPick={(id) => nav.go(id as Tab)} action={onboarded ? action : null} showTabs={onboarded} title={brand?.name ?? 'My tasks'}>
          <Enter key={screenKey} role="push" style={{ flex: 1 }}>
            {body}
          </Enter>
        </AppNav>
        <QuickAddSheet
          visible={adding !== null}
          preset={adding ?? {}}
          onClose={() => setAdding(null)}
          onAdded={(list) => {
            setAdding(null);
            snack.show(`Added to ${list}`);
          }}
        />
      </FloatingContext.Provider>
    </UiContext.Provider>
  );
};
