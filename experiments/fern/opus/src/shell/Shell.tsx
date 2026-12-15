import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, BackHandler, Platform, View } from 'react-native';
import { formatTime } from '../data/dates';
import { dueTasks, historyOf } from '../data/schedule';
import { StoreProvider, useStore } from '../data/store';
import { EnvProvider, useEnv, type Insets } from '../platform/variant';
import { PlantDetailScreen } from '../screens/PlantDetailScreen';
import { PlantFormScreen } from '../screens/PlantFormScreen';
import { PlantsScreen } from '../screens/PlantsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { TodayScreen } from '../screens/TodayScreen';
import { WeekScreen } from '../screens/WeekScreen';
import { colors, type Variant } from '../theme/theme';
import { AndroidNavBar, IOSTabBar, WebHeader } from './Chrome';
import { NavContext, tabLabel, type Nav, type Overlay, type Route, type Tab, type ToastMessage } from './nav';
import { ConfirmDialog, OptionPicker, Toast } from './overlays';

export type InitialRoute = { tab?: Tab; plantId?: string; overlay?: Overlay };

type Props = { variant: Variant; width: number; height: number; insets: Insets; initial?: InitialRoute };

/** One complete, independent instance of the app (own store, own navigation state). */
export function AppShell({ variant, width, height, insets, initial }: Props) {
  const env = useMemo(() => ({ variant, width, height, insets }), [variant, width, height, insets]);
  return (
    <EnvProvider value={env}>
      <StoreProvider>
        <ShellInner initial={initial} />
      </StoreProvider>
    </EnvProvider>
  );
}

const EMPTY_STACKS: Record<Tab, Route[]> = { today: [], plants: [], week: [], settings: [] };
const REMINDER_OPTIONS = Array.from({ length: 35 }, (_, i) => 5 * 60 + i * 30).map((m) => ({ value: m, label: formatTime(m) }));

function ShellInner({ initial }: { initial?: InitialRoute }) {
  const { variant, insets } = useEnv();
  const { state, actions } = useStore();
  const startTab = initial?.tab ?? 'today';
  const [tab, setTabState] = useState<Tab>(startTab);
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>(() =>
    initial?.plantId ? { ...EMPTY_STACKS, [startTab]: [{ name: 'plant', plantId: initial.plantId }] } : EMPTY_STACKS,
  );
  const [overlay, setOverlay] = useState<Overlay | null>(initial?.overlay ?? null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const animateNext = useRef<'push' | 'pop' | null>(null);
  const toastId = useRef(0);

  const stack = stacks[tab];

  const nav: Nav = useMemo(
    () => ({
      tab,
      stack,
      setTab: (next) => {
        animateNext.current = null;
        // Tapping the current tab again returns to its first screen, as on iOS and Android.
        if (next === tab) setStacks((s) => ({ ...s, [next]: [] }));
        setTabState(next);
      },
      push: (route) => {
        animateNext.current = 'push';
        setStacks((s) => ({ ...s, [tab]: [...s[tab], route] }));
      },
      pop: () => {
        animateNext.current = 'pop';
        setStacks((s) => ({ ...s, [tab]: s[tab].slice(0, -1) }));
      },
      dropPlant: (plantId) =>
        setStacks((s) => {
          const out = { ...s };
          for (const k of Object.keys(out) as Tab[]) out[k] = out[k].filter((r) => r.plantId !== plantId);
          return out;
        }),
      overlay,
      open: setOverlay,
      close: () => setOverlay(null),
      toast: (text, actionLabel, onAction) => setToast({ id: ++toastId.current, text, actionLabel, onAction }),
    }),
    [tab, stack, overlay],
  );

  // Android hardware back and the Escape key on the web close the top-most layer.
  const navRef = useRef(nav);
  navRef.current = nav;
  useEffect(() => {
    const back = () => {
      const n = navRef.current;
      if (n.overlay) return n.close(), true;
      if (n.stack.length) return n.pop(), true;
      if (n.tab !== 'today') return n.setTab('today'), true;
      return false;
    };
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && navRef.current.overlay) back();
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const top = stack[stack.length - 1];
  let screen: ReactNode;
  if (top) {
    screen = <PlantDetailScreen key={top.plantId} plantId={top.plantId} backLabel={tabLabel(tab)} />;
  } else if (tab === 'today') screen = <TodayScreen />;
  else if (tab === 'plants') screen = <PlantsScreen />;
  else if (tab === 'week') screen = <WeekScreen />;
  else screen = <SettingsScreen />;

  const dueCount = dueTasks(state).length;
  const badges = { today: dueCount || undefined };

  let overlayNode: ReactNode = null;
  if (overlay?.kind === 'plantForm') {
    overlayNode = <PlantFormScreen plantId={overlay.plantId} />;
  } else if (overlay?.kind === 'confirmDelete') {
    const plant = state.plants.find((p) => p.id === overlay.plantId);
    if (plant) {
      overlayNode = (
        <ConfirmDialog
          title={`Delete ${plant.name}?`}
          message={`${plant.name} and its care history will be removed from Fern.`}
          confirmLabel={variant === 'ios' ? 'Delete Plant' : 'Delete'}
          onCancel={nav.close}
          onConfirm={() => {
            const events = historyOf(plant.id, state.events);
            nav.close();
            nav.dropPlant(plant.id);
            actions.deletePlant(plant.id);
            nav.toast(`${plant.name} deleted`, 'Undo', () => actions.restorePlant(plant, events));
          }}
        />
      );
    }
  } else if (overlay?.kind === 'timePicker') {
    overlayNode = (
      <OptionPicker
        title="Reminder time"
        options={REMINDER_OPTIONS}
        value={state.settings.reminderMinutes}
        onSelect={(m) => {
          actions.updateSettings({ reminderMinutes: m });
          nav.close();
        }}
        onClose={nav.close}
      />
    );
  }

  const toastBottom = variant === 'ios' ? 49 + insets.bottom : variant === 'android' ? 80 + insets.bottom : 16;
  const transitionKey = top ? `plant-${top.plantId}` : `tab-${tab}`;

  return (
    <NavContext.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: colors.bg, overflow: 'hidden' }}>
        {variant === 'web' && <WebHeader tab={tab} onSelect={nav.setTab} badges={badges} />}
        <View style={{ flex: 1 }} importantForAccessibility={overlay ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={!!overlay}>
          <Transition key={transitionKey} mode={animateNext.current} variant={variant}>
            {screen}
          </Transition>
        </View>
        {variant === 'ios' && <IOSTabBar tab={tab} onSelect={nav.setTab} badges={badges} />}
        {variant === 'android' && <AndroidNavBar tab={tab} onSelect={nav.setTab} badges={badges} />}
        {toast && <Toast key={toast.id} message={toast} bottom={toastBottom} onDismiss={dismissToast} />}
        {overlayNode}
      </View>
    </NavContext.Provider>
  );
}

/** Push: iOS slides in from the right, Android fades up. Web swaps the page without motion. */
function Transition({ mode, variant, children }: { mode: 'push' | 'pop' | null; variant: Variant; children: ReactNode }) {
  const { width } = useEnv();
  const animate = mode !== null && variant !== 'web';
  const v = useRef(new Animated.Value(animate ? 0 : 1)).current;
  useEffect(() => {
    if (!animate) return;
    Animated.timing(v, { toValue: 1, duration: variant === 'ios' ? 300 : 220, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [animate, v, variant]);
  const style =
    variant === 'ios'
      ? { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [mode === 'pop' ? -width * 0.3 : width, 0] }) }] }
      : { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [mode === 'pop' ? 0 : 24, 0] }) }] };
  return <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>;
}
