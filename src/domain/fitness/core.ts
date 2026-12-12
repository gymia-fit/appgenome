import type { FitnessBackend, Snapshot } from './backend';
import { sessionReducer, startSession, toLog, type SessionEvent, type SessionState } from './session';
import type { CartLine, Macros, Member, Settings } from './types';

/**
 * The headless app core: state + actions, no UI. One instance per running
 * app. Every archetype reads it through the model hooks in models.ts.
 */

export type CoreState = {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  data: Snapshot | null;
  session: SessionState | null;
  cart: CartLine[];
  lastOrder: { orderId: string; total: number } | null;
  accountDeleted: boolean;
};

type Listener = () => void;

export type FitnessCore = ReturnType<typeof createFitnessCore>;

export const createFitnessCore = (backend: FitnessBackend, clock: () => number = Date.now) => {
  let state: CoreState = {
    status: 'loading',
    error: null,
    data: null,
    session: null,
    cart: [],
    lastOrder: null,
    accountDeleted: false,
  };
  const listeners = new Set<Listener>();

  const set = (patch: Partial<CoreState> | ((s: CoreState) => Partial<CoreState>)) => {
    const next = typeof patch === 'function' ? patch(state) : patch;
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  };

  const patchData = (fn: (d: Snapshot) => Partial<Snapshot>) =>
    set((s) => (s.data ? { data: { ...s.data, ...fn(s.data) } } : {}));

  const dispatchSession = (event: SessionEvent) =>
    set((s) => (s.session ? { session: sessionReducer(s.session, event) } : {}));

  const actions = {
    load: async () => {
      set({ status: 'loading', error: null });
      try {
        set({ status: 'ready', data: await backend.load() });
      } catch (error) {
        set({ status: 'error', error: error instanceof Error ? error.message : String(error) });
      }
    },
    startSession: (workoutId: string) => {
      const workout = state.data?.workouts.find((w) => w.id === workoutId);
      if (!workout) throw new Error(`unknown workout ${workoutId}`);
      set({ session: startSession(workout, clock()) });
    },
    completeSet: (value: number, load: number | null) => dispatchSession({ type: 'completeSet', value, load, now: clock() }),
    skipRest: () => dispatchSession({ type: 'skipRest' }),
    skipExercise: () => dispatchSession({ type: 'skipExercise' }),
    tick: () => dispatchSession({ type: 'tick', now: clock() }),
    finishSession: async (note = '', effort?: number) => {
      const session = state.session;
      if (!session || session.sets.length === 0) {
        set({ session: null });
        return null;
      }
      const log = toLog(session, clock(), note, effort);
      patchData((d) => ({ history: [log, ...d.history] }));
      set({ session: null });
      await backend.saveSession(log);
      return log;
    },
    abandonSession: () => set({ session: null }),
    toggleCheer: async (postId: string) => {
      const post = state.data?.posts.find((p) => p.id === postId);
      if (!post) return;
      const on = !post.cheeredByMe;
      patchData((d) => ({
        posts: d.posts.map((p) => (p.id === postId ? { ...p, cheeredByMe: on, cheers: p.cheers + (on ? 1 : -1) } : p)),
      }));
      await backend.setCheer(postId, on);
    },
    createPost: async (body: string) => {
      const text = body.trim();
      if (!text) return;
      const post = await backend.createPost(text);
      patchData((d) => ({ posts: [post, ...d.posts] }));
    },
    addToCart: (productId: string) =>
      set((s) => {
        const line = s.cart.find((l) => l.productId === productId);
        return {
          cart: line
            ? s.cart.map((l) => (l.productId === productId ? { ...l, qty: l.qty + 1 } : l))
            : [...s.cart, { productId, qty: 1 }],
        };
      }),
    removeFromCart: (productId: string) =>
      set((s) => ({
        cart: s.cart
          .map((l) => (l.productId === productId ? { ...l, qty: l.qty - 1 } : l))
          .filter((l) => l.qty > 0),
      })),
    checkout: async () => {
      if (state.cart.length === 0) return null;
      const order = await backend.checkout(state.cart);
      set({ cart: [], lastOrder: order });
      return order;
    },
    updateSettings: async (patch: Partial<Settings>) => {
      const current = state.data?.settings;
      if (!current) return;
      const settings = { ...current, ...patch };
      patchData(() => ({ settings }));
      await backend.updateSettings(settings);
    },
    updateMember: async (patch: Partial<Omit<Member, 'id'>>) => {
      const current = state.data?.member;
      if (!current) return;
      patchData(() => ({ member: { ...current, ...patch } }));
      await backend.updateMember(patch);
    },
    /** Follow a program from today; null leaves it. */
    enroll: async (programId: string | null) => {
      const patch = { programId, programStartedAt: programId ? new Date(clock()).toISOString() : null };
      patchData((d) => ({ member: { ...d.member, ...patch } }));
      await backend.updateMember(patch);
    },
    deleteAccount: async () => {
      await backend.deleteAccount();
      set({ accountDeleted: true });
    },
    toggleBooking: async (classId: string) => {
      const current = state.data?.classes.find((c) => c.id === classId);
      if (!current) return;
      const updated = await backend.setBooking(classId, !(current.bookedByMe || current.waitlistedByMe));
      patchData((d) => ({ classes: d.classes.map((c) => (c.id === classId ? updated : c)) }));
    },
    logMeal: async (name: string, macros: Macros) => {
      const meal = { id: `meal-${clock()}`, name, at: new Date(clock()).toISOString(), ...macros };
      patchData((d) => ({ nutrition: { ...d.nutrition, meals: [...d.nutrition.meals, meal] } }));
      await backend.logMeal(meal);
    },
    addWater: async (ml: number) => {
      const current = state.data?.nutrition.waterMl ?? 0;
      const next = Math.max(0, current + ml);
      patchData((d) => ({ nutrition: { ...d.nutrition, waterMl: next } }));
      await backend.setWater(next);
    },
    logWeight: async (weightKg: number) => {
      const last = state.data?.body[state.data.body.length - 1];
      if (!last) return;
      const entry = { ...last, date: new Date(clock()).toISOString(), weightKg };
      patchData((d) => ({ body: [...d.body, entry] }));
      await backend.logBody(entry);
    },
    sendMessage: async (body: string) => {
      const text = body.trim();
      if (!text) return;
      const added = await backend.sendMessage(text);
      patchData((d) => ({ messages: [...d.messages, ...added] }));
    },
  };

  return {
    getState: () => state,
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    now: clock,
    actions,
  };
};
