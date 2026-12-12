import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Brandmark, Enter, Fab, IconButton, Snackbar, TabBar, TopBar, useSnackbar, useTheme } from '../../src/ui';
import { layoutOf } from './look';
import { dayFrom } from './model';
import { FloatingContext, TABS, UiContext, useNavState, type Ui } from './nav';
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


/** On a wide window the app sits in a phone-width column; on a phone it fills the screen. */
const PhoneColumn = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = layoutOf(theme).phoneWidth;
  const wide = width > phone;
  return (
    <View style={{ flex: 1, backgroundColor: wide ? theme.colors.surfaceAlt : theme.colors.bg, alignItems: 'center' }}>
      <View style={[{ flex: 1, width: '100%', maxWidth: phone, backgroundColor: theme.colors.bg, overflow: 'hidden' }, wide ? theme.lift(2) : null]}>{children}</View>
    </View>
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
        <TopBar
          leading={brand ? <Brandmark name={brand.name} /> : undefined}
          title={brand ? undefined : 'My tasks'}
          trailing={<IconButton icon="search" label="Search" onPress={() => nav.go('lists')} />}
        />
        {screens[nav.tab]}
      </>
    );
    if (nav.tab === 'today' || nav.tab === 'upcoming' || nav.tab === 'lists') adds = nav.tab === 'upcoming' ? { due: dayFrom(1) } : {};
  }
  // Each screen's Page stacks these: the snackbar above the bottom, the new-task button above the snackbar.
  const floating = {
    fab: adds ? <Fab icon="plus" label="New task" onPress={() => ui.quickAdd(adds ?? {})} /> : null,
    snackbar: <Snackbar {...snack.props} />,
  };
  // Each screen arrives with the brand's motion; the key replays it on every change of screen.
  const screenKey = !onboarded ? 'welcome' : top ? `${top.name}-${'id' in top ? top.id : ''}` : nav.tab;

  return (
    <UiContext.Provider value={ui}>
      <FloatingContext.Provider value={floating}>
        <PhoneColumn>
          <View style={{ flex: 1 }}>
            <Enter key={screenKey} role="push" style={{ flex: 1 }}>
              {body}
            </Enter>
          </View>
          {onboarded ? (
            <TabBar items={TABS.map((t) => ({ id: t.id, label: t.label, icon: t.icon, active: t.id === nav.tab, onPress: () => nav.go(t.id) }))} />
          ) : null}
        </PhoneColumn>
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
