import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { Catalog } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { EMPTY_TUNING, parseTuning, type Tuning } from '../engine/tuning';
import LIBRARY_DEFAULTS from '../library/tuning.defaults.json';

/**
 * Dev mode's live tuning (development, web): the library defaults and each
 * app's tuning as they are being changed, before they are saved. Every
 * AppgenomeProvider registers its brand under a key (the app's name) and
 * draws with what is here, so a change in the inspector redraws every
 * provider it touches at once. Plain module state with a version counter for
 * useSyncExternalStore; nothing here runs in production.
 */

/** The library's own tuning, as shipped (src/library/tuning.defaults.json). Only reviewed changes are drawn outside dev mode. */
export const LIBRARY_TUNING: Tuning = parseTuning(LIBRARY_DEFAULTS);

export type TuneSlot = {
  key: string;
  /** The brand as the provider got it, for its platform, before tuning. */
  spec: AppSpec;
  catalog: Catalog;
  /** The app's tuning as last saved (or as the provider was given it). */
  saved: Tuning;
  /** The app's tuning now. */
  live: Tuning;
};

type Snapshot = { library: Tuning; librarySaved: Tuning; on: boolean; preview: boolean; version: number };

type Undo = { library: Tuning; apps: Record<string, Tuning> };

const slots = new Map<string, TuneSlot>();
const counts = new Map<string, number>();
let state: Snapshot = { library: LIBRARY_TUNING, librarySaved: LIBRARY_TUNING, on: false, preview: true, version: 0 };
const history: Undo[] = [];
const listeners = new Set<() => void>();
const HISTORY = 100;

const emit = () => {
  state = { ...state, version: state.version + 1 };
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const remember = () => {
  history.push({ library: state.library, apps: Object.fromEntries([...slots].map(([k, s]) => [k, s.live])) });
  if (history.length > HISTORY) history.shift();
};

export const tuneStore = {
  subscribe,
  get: (): Snapshot => state,
  slots: (): TuneSlot[] => [...slots.values()],
  slot: (key: string): TuneSlot | undefined => slots.get(key),
  /** A provider's brand: the first registration of a key keeps its tuning (a nested provider of the same app shares it). */
  register: (key: string, spec: AppSpec, catalog: Catalog, given: Tuning): (() => void) => {
    const was = slots.get(key);
    slots.set(key, was ? { ...was, spec, catalog } : { key, spec, catalog, saved: given, live: given });
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (!was) emit();
    return () => {
      const n = (counts.get(key) ?? 1) - 1;
      counts.set(key, n);
      // Keep unsaved work when the last provider of an app unmounts (a route change); drop a clean slot.
      const s = slots.get(key);
      if (n <= 0 && s && s.live === s.saved) {
        slots.delete(key);
        counts.delete(key);
      }
    };
  },
  setOn: (on: boolean) => {
    if (state.on === on) return;
    state = { ...state, on };
    emit();
  },
  setPreview: (preview: boolean) => {
    state = { ...state, preview };
    emit();
  },
  setLibrary: (library: Tuning) => {
    remember();
    state = { ...state, library };
    emit();
  },
  setApp: (key: string, live: Tuning) => {
    const s = slots.get(key);
    if (!s) return;
    remember();
    slots.set(key, { ...s, live });
    emit();
  },
  undo: (): boolean => {
    const last = history.pop();
    if (!last) return false;
    state = { ...state, library: last.library };
    for (const [k, live] of Object.entries(last.apps)) {
      const s = slots.get(k);
      if (s) slots.set(k, { ...s, live });
    }
    emit();
    return true;
  },
  markSaved: (scope: 'library' | 'app', key?: string) => {
    if (scope === 'library') state = { ...state, librarySaved: state.library };
    else if (key) {
      const s = slots.get(key);
      if (s) slots.set(key, { ...s, saved: s.live });
    }
    emit();
  },
  /** Unsaved changes: library and per app. */
  dirty: (): { library: boolean; apps: string[] } => ({
    library: state.library !== state.librarySaved,
    apps: [...slots.values()].filter((s) => s.live !== s.saved).map((s) => s.key),
  }),
};

/**
 * A provider's live tuning in dev mode: registers the brand and returns the
 * library and app tuning to draw with (re-rendering when either changes).
 * `enabled` false (production, native) returns null and does nothing.
 */
export const useLiveTuning = (enabled: boolean, key: string, spec: AppSpec, catalog: Catalog, given: Tuning | undefined): { library: Tuning; app: Tuning; preview: boolean } | null => {
  const snap = useSyncExternalStore(enabled ? subscribe : noopSubscribe, enabled ? tuneStore.get : nullSnapshot, enabled ? tuneStore.get : nullSnapshot);
  useEffect(() => (enabled ? tuneStore.register(key, spec, catalog, given ?? EMPTY_TUNING) : undefined), [enabled, key, spec, catalog, given]);
  const library = snap?.library;
  const app = (snap && slots.get(key)?.live) ?? given ?? EMPTY_TUNING;
  const preview = snap?.preview ?? false;
  // Stable while nothing changed, so the provider does not rebuild its theme every render.
  return useMemo(() => (enabled && library ? { library, app, preview } : null), [enabled, library, app, preview]);
};

const noopSubscribe = () => () => undefined;
const nullSnapshot = (): Snapshot | null => null;
