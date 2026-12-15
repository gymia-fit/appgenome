import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { componentDef } from '../engine/components';
import type { DesignPlatform } from '../engine/platform';
import type { TuneChange, TuneScope, Tuning } from '../engine/tuning';
import { applyTuneChanges, describeForAi, inspectComponent, reviewChanges, shuffleComponent, withoutChanges, type ComponentState } from '../library/tune';
import { tuneStore, type TuneSlot } from './tune-store';

/**
 * Dev mode (development, web only): hover any library component to see it
 * outlined, click it to open its panel, and improve it by eye:
 *
 *  - Shuffle: another look for this component that keeps every rule.
 *  - Genes: every option, with the rules an option would break; options that
 *    need a neighbour redrawn are marked, blocked ones say why.
 *  - Sizes: the lengths it reads, one grid step at a time; a step that would
 *    break a design rule is refused with the reason. A size shared with other
 *    components says so (moving it moves them too).
 *  - Scope: this app or the library default, all platforms or this one.
 *  - Save writes the tuning file through `npm run tune -- serve`; Copy puts
 *    the JSON on the clipboard; Undo steps back.
 *
 * Alt+T (or the Tune pill, or `?tune` in the URL) switches it on. While on, a
 * click selects instead of pressing; hold Alt to use the app normally.
 * `window.__APPGENOME_TUNE__` exposes the same actions to scripts and AI agents.
 *
 * Plain DOM with inline styles, marked `data-design-check` so the design audit
 * ignores it. It does not take the brand's look on purpose: a dev tool.
 */

/** The dev tool's own look. Not design tokens; this never ships. */
const DEV = {
  ink: '#f6f8fa',
  muted: '#b1bac4',
  panel: '#1f2328',
  raised: '#2d333b',
  line: '#3d444d',
  accent: '#58a6ff',
  ok: '#3fb950',
  warn: '#d29922',
  error: '#f85149',
  hover: '#58a6ff',
  selected: '#f778ba',
  font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  text: 12,
  small: 11,
  title: 14,
  edge: 12,
  pad: 12,
  radius: 8,
  pill: 999,
  outline: 2,
  width: 380,
  z: 2147483001,
  shadow: '0 8px 24px rgba(0,0,0,0.35)',
} as const;

/** Where `npm run tune -- serve` listens. */
export const TUNE_SERVER = 'http://127.0.0.1:4417';

/* ------------------------------ React tree ------------------------------ */

type Fiber = { type: unknown; elementType: unknown; return: Fiber | null; child: Fiber | null; sibling: Fiber | null; stateNode: unknown };

/** Inside every component: hovering them would always pick text or an icon instead of the part you point at. */
const PRIMITIVES = new Set(['Txt', 'Icon']);

/** Library export (function, memo or forwardRef object) -> component id. Built on first use, from the docs' export lists and the names. */
let exportsToId: Map<unknown, string> | null = null;
const idsOf = (): Map<unknown, string> => {
  if (exportsToId) return exportsToId;
  const map = new Map<unknown, string>();
  // Required here, not at the top: ui.ts imports the provider that loads this file.
  const ui = require('../ui') as Record<string, unknown>;
  const docs = (require('../docs/content') as typeof import('../docs/content')).COMPONENT_DOCS;
  // A doc page's first export is its component (Fab for `fab`); later ones are only used with it (AppNav), so they do not name it.
  const byName = new Map<string, string>();
  for (const [id, doc] of Object.entries(docs)) if (doc.exports[0]) byName.set(doc.exports[0], id);
  const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  for (const [name, value] of Object.entries(ui)) {
    if (!value || (typeof value !== 'function' && typeof value !== 'object') || PRIMITIVES.has(name)) continue;
    const id = (componentDef(kebab(name)) ? kebab(name) : undefined) ?? byName.get(name);
    if (!id) continue;
    map.set(value, id);
    const inner = value as { type?: unknown; render?: unknown };
    if (inner.type) map.set(inner.type, id);
    if (inner.render) map.set(inner.render, id);
  }
  exportsToId = map;
  return map;
};

const fiberOf = (el: Element): Fiber | null => {
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  return key ? ((el as unknown as Record<string, Fiber>)[key] ?? null) : null;
};

type Found = { id: string; fiber: Fiber };

/** The library components around an element, innermost first (a Chip inside a PageIndex: chip, page-index). */
const chainAt = (el: Element): Found[] => {
  const map = idsOf();
  const out: Found[] = [];
  for (let f = fiberOf(el); f; f = f.return) {
    const id = map.get(f.type) ?? map.get(f.elementType);
    if (id && out[out.length - 1]?.id !== id) out.push({ id, fiber: f });
  }
  return out;
};

/** The outermost DOM nodes a component renders. */
const hostNodes = (fiber: Fiber): Element[] => {
  const out: Element[] = [];
  const visit = (f: Fiber | null) => {
    for (let c = f; c; c = c.sibling) {
      if (c.stateNode instanceof Element) out.push(c.stateNode);
      else visit(c.child);
    }
  };
  visit(fiber.child);
  return out;
};

type Box = { x: number; y: number; w: number; h: number };

const boxOf = (nodes: readonly Element[]): Box | null => {
  const rects = nodes.map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 || r.height > 0);
  if (rects.length === 0) return null;
  const x = Math.min(...rects.map((r) => r.left));
  const y = Math.min(...rects.map((r) => r.top));
  return { x, y, w: Math.max(...rects.map((r) => r.right)) - x, h: Math.max(...rects.map((r) => r.bottom)) - y };
};

const inTool = (el: Element | null) => !!el?.closest('[data-ag-tune-ui]');
const keyAt = (el: Element): string | null => el.closest('[data-ag-tune]')?.getAttribute('data-ag-tune') ?? null;

type Pick = { key: string; chain: Found[]; level: number; at: { x: number; y: number } };

const pickAt = (x: number, y: number): Pick | null => {
  const el = document.elementFromPoint(x, y);
  if (!el || inTool(el)) return null;
  const key = keyAt(el);
  const chain = chainAt(el);
  return key && chain.length ? { key, chain, level: 0, at: { x, y } } : null;
};

/* ------------------------------ Saving ------------------------------ */

type ServerStatus = { ok: boolean; apps: Record<string, string>; library?: string; message?: string };

const serverStatus = async (): Promise<ServerStatus> => {
  try {
    const r = await fetch(`${TUNE_SERVER}/status`);
    return { ok: r.ok, ...((await r.json()) as Omit<ServerStatus, 'ok'>) };
  } catch {
    return { ok: false, apps: {}, message: 'Not running. Start it with: npm run tune -- serve --app <key>=<path/to/tuning.json>' };
  }
};

const save = async (scope: 'app' | 'library', key: string | null, tuning: Tuning): Promise<string | null> => {
  try {
    const r = await fetch(`${TUNE_SERVER}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope, key, tuning }) });
    const body = (await r.json()) as { ok: boolean; message?: string; path?: string };
    return body.ok ? null : (body.message ?? `save failed (${r.status})`);
  } catch {
    return 'The tune server is not running: npm run tune -- serve';
  }
};

/* ------------------------------ Inspector ------------------------------ */

type Target = 'app' | 'library';

const useStore = () => useSyncExternalStore(tuneStore.subscribe, tuneStore.get, tuneStore.get);

const platformOf = (slot: TuneSlot): DesignPlatform => slot.spec.platform ?? 'web';

export const TuneInspector = () => {
  const store = useStore();
  const [hover, setHover] = useState<Pick | null>(null);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [target, setTarget] = useState<Target>('app');
  const [platformOnly, setPlatformOnly] = useState(false);
  const [note, setNote] = useState<{ text: string; tone: 'ok' | 'error' | 'muted' } | null>(null);
  const [server, setServer] = useState<ServerStatus | null>(null);
  const [tick, setTick] = useState(0);
  const seed = useRef(1);

  // Switch on from the URL once.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('tune')) tuneStore.setOn(true);
  }, []);

  // Alt+T toggles; Escape drops the selection, then dev mode; Ctrl/Cmd+Z undoes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 't' || e.key === 'T' || e.code === 'KeyT')) {
        e.preventDefault();
        tuneStore.setOn(!tuneStore.get().on);
        return;
      }
      if (!tuneStore.get().on) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (picked) setPicked(null);
        else tuneStore.setOn(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !inTool(document.activeElement)) {
        e.preventDefault();
        if (tuneStore.undo()) setNote({ text: 'Undone', tone: 'muted' });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [picked]);

  // While on: hover outlines, a click selects (Alt passes through to the app).
  useEffect(() => {
    if (!store.on) {
      setHover(null);
      return undefined;
    }
    const onMove = (e: MouseEvent) => setHover(e.altKey ? null : pickAt(e.clientX, e.clientY));
    const onClick = (e: MouseEvent) => {
      if (e.altKey || inTool(e.target as Element)) return;
      const p = pickAt(e.clientX, e.clientY);
      if (!p) return;
      e.preventDefault();
      e.stopPropagation();
      setPicked(p);
      setNote(null);
    };
    const swallow = (e: Event) => {
      const m = e as MouseEvent;
      if (!m.altKey && !inTool(e.target as Element) && pickAt(m.clientX, m.clientY)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('click', onClick, true);
    for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup']) window.addEventListener(t, swallow, true);
    return () => {
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('click', onClick, true);
      for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup']) window.removeEventListener(t, swallow, true);
    };
  }, [store.on]);

  // Keep the outline on the component while the page scrolls, resizes or redraws.
  useEffect(() => {
    if (!picked) return undefined;
    let frame = 0;
    const bump = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setTick((t) => t + 1));
    };
    window.addEventListener('scroll', bump, true);
    window.addEventListener('resize', bump);
    const observer = new MutationObserver((rs) => {
      if (rs.some((r) => !inTool(r.target as Element))) bump();
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', bump, true);
      window.removeEventListener('resize', bump);
      observer.disconnect();
    };
  }, [picked]);

  useEffect(() => {
    if (!picked) return;
    void serverStatus().then(setServer);
  }, [picked]);

  const slot = picked ? tuneStore.slot(picked.key) : undefined;
  const current = picked?.chain[picked.level];
  const platform = slot ? platformOf(slot) : 'web';
  const scope: TuneScope = platformOnly ? platform : 'all';
  const tuning = slot ? (target === 'app' ? slot.live : store.library) : null;

  // A redraw (a new gene) can replace the component's nodes: find it again where it was.
  useEffect(() => {
    if (!picked || !current) return;
    const nodes = hostNodes(current.fiber);
    if (nodes.length && nodes.every((n) => n.isConnected)) return;
    const again = pickAt(picked.at.x, picked.at.y);
    const same = again?.chain.findIndex((c) => c.id === current.id) ?? -1;
    if (again && same >= 0) setPicked({ ...again, level: same });
  }, [tick, picked, current]);

  // tick: recomputed on scroll, resize and redraws.
  const pickedBox = useMemo((): Box | null => (current ? boxOf(hostNodes(current.fiber)) : null), [current, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const state: ComponentState | null = useMemo(
    () => (slot && current && tuning ? inspectComponent(slot.spec, target === 'app' ? tuning : { ...tuning, changes: [...tuning.changes, ...slot.live.changes] }, current.id, platform) : null),
    [slot, current, tuning, target, platform, store.version], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const commit = useCallback(
    (changes: readonly unknown[]) => {
      if (!slot || !tuning) return;
      const result = applyTuneChanges(slot.spec, tuning, changes);
      if (result.applied.length) {
        if (target === 'app') tuneStore.setApp(slot.key, result.tuning);
        else tuneStore.setLibrary(result.tuning);
      }
      setNote(result.rejected.length ? { text: result.rejected.map((r) => r.reason).join('\n'), tone: 'error' } : { text: `${result.applied.length} change${result.applied.length === 1 ? '' : 's'} ${target === 'app' ? `to ${slot.key}` : 'to the library defaults'}`, tone: 'ok' });
    },
    [slot, tuning, target],
  );

  const replace = useCallback(
    (next: Tuning) => {
      if (!slot) return;
      if (target === 'app') tuneStore.setApp(slot.key, next);
      else tuneStore.setLibrary(next);
    },
    [slot, target],
  );

  // Scripts and AI agents: the same actions as the panel.
  useEffect(() => {
    const api = {
      on: (on = true) => tuneStore.setOn(on),
      apps: () => tuneStore.slots().map((s) => ({ key: s.key, platform: platformOf(s), unsaved: s.live !== s.saved })),
      describe: (key: string, components?: string[]) => {
        const s = tuneStore.slot(key);
        return s ? describeForAi(s.spec, s.live, platformOf(s), components) : null;
      },
      apply: (key: string, changes: unknown[], where: Target = 'app') => {
        const s = tuneStore.slot(key);
        if (!s) return { error: `no app "${key}" on this page` };
        const base = where === 'app' ? s.live : tuneStore.get().library;
        const result = applyTuneChanges(s.spec, base, changes.map((c) => ({ by: 'ai', ...(c as object) })));
        if (result.applied.length) (where === 'app' ? (t: Tuning) => tuneStore.setApp(key, t) : tuneStore.setLibrary)(result.tuning);
        return { applied: result.applied, rejected: result.rejected };
      },
      tuning: (key?: string) => (key ? tuneStore.slot(key)?.live : tuneStore.get().library),
      undo: () => tuneStore.undo(),
      save: async (where: Target = 'app', key?: string) => {
        const s = key ? tuneStore.slot(key) : undefined;
        const err = await save(where, key ?? null, where === 'app' ? (s?.live ?? { version: 1, changes: [] }) : tuneStore.get().library);
        if (!err) tuneStore.markSaved(where, key);
        return err ?? 'saved';
      },
    };
    (window as { __APPGENOME_TUNE__?: typeof api }).__APPGENOME_TUNE__ = api;
    return () => {
      delete (window as { __APPGENOME_TUNE__?: typeof api }).__APPGENOME_TUNE__;
    };
  }, []);

  const dirty = tuneStore.dirty();
  const unsaved = (dirty.library ? 1 : 0) + dirty.apps.length;

  const hoverBox = hover && (!picked || hover.chain[0]?.fiber !== current?.fiber) ? boxOf(hostNodes(hover.chain[0]!.fiber)) : null;

  return (
    <div data-design-check="" data-ag-tune-ui="" style={{ fontFamily: DEV.font, fontSize: DEV.text, color: DEV.ink }}>
      {store.on && hoverBox && hover ? (
        <>
          <Outline box={hoverBox} colour={DEV.hover} dashed />
          <Tag box={hoverBox} colour={DEV.hover}>
            {hover.chain.map((c) => componentDef(c.id)?.label ?? c.id).join(' ‹ ')}
          </Tag>
        </>
      ) : null}
      {store.on && pickedBox && current ? <Outline box={pickedBox} colour={DEV.selected} /> : null}

      {store.on && picked && slot && current && state && tuning ? (
        <aside
          role="dialog"
          aria-label={`Tune ${state.label}`}
          style={{ position: 'fixed', right: DEV.edge, top: DEV.edge, bottom: DEV.edge, width: `min(${DEV.width}px, calc(100vw - ${DEV.edge * 2}px))`, overflowY: 'auto', display: 'flex', flexDirection: 'column', background: DEV.panel, border: `1px solid ${DEV.line}`, borderRadius: DEV.radius, boxShadow: DEV.shadow, zIndex: DEV.z, boxSizing: 'border-box' }}
        >
          <header style={{ position: 'sticky', top: 0, background: DEV.panel, padding: DEV.pad, borderBottom: `1px solid ${DEV.line}`, display: 'grid', gap: DEV.pad / 2, zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: DEV.pad }}>
              <strong style={{ fontSize: DEV.title }}>{state.label}</strong>
              <button type="button" onClick={() => setPicked(null)} style={button}>
                Close
              </button>
            </div>
            <div style={{ color: DEV.muted }}>
              <code style={mono}>{state.id}</code> · {slot.key} · {platform}
            </div>
            {picked.chain.length > 1 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: DEV.pad / 3 }}>
                {picked.chain.map((c, i) => (
                  <button key={`${c.id}-${i}`} type="button" onClick={() => setPicked({ ...picked, level: i })} style={i === picked.level ? chipOn : chip}>
                    {componentDef(c.id)?.label ?? c.id}
                  </button>
                ))}
              </div>
            ) : null}
            <div style={{ display: 'flex', gap: DEV.pad / 2, flexWrap: 'wrap' }}>
              <Segment value={target} options={[['app', 'This app'], ['library', 'Library default']]} onChange={(v) => setTarget(v as Target)} />
              <Segment value={platformOnly ? 'one' : 'all'} options={[['all', 'All platforms'], ['one', `${platform} only`]]} onChange={(v) => setPlatformOnly(v === 'one')} />
            </div>
            <div style={{ display: 'flex', gap: DEV.pad / 2 }}>
              <button
                type="button"
                style={primary}
                onClick={() => {
                  seed.current += 1;
                  const changes = shuffleComponent(slot.spec, tuning, current.id, scope, platform, seed.current * 7919 + Date.now() % 997);
                  if (changes) commit(changes);
                  else if (scope === 'all' && shuffleComponent(slot.spec, tuning, current.id, platform, platform, seed.current))
                    setNote({ text: `No other look for ${state.label} holds on every platform. Switch to "${platform} only" and Shuffle again.`, tone: 'muted' });
                  else setNote({ text: `${state.label} has no other look that keeps every rule on this brand`, tone: 'muted' });
                }}
              >
                Shuffle
              </button>
              <button type="button" style={button} onClick={() => replace(withoutChanges(tuning, (c) => c.scope === scope && ((c.op === 'setGene' && c.component === current.id) || (c.op === 'tuneToken' && state.tokens.some((t) => t.path === c.path)))))}
                title={`Drop this component's changes in ${scope === 'all' ? 'all platforms' : scope} (${target === 'app' ? 'this app' : 'library'})`}>
                Reset
              </button>
              <button type="button" style={button} onClick={() => tuneStore.undo()}>
                Undo
              </button>
            </div>
          </header>

          {state.genes.length ? (
            <Section title="Look">
              {state.genes.map((g) => (
                <div key={g.gene} style={{ display: 'grid', gap: DEV.pad / 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: DEV.muted }}>
                    <span>{g.gene}</span>
                    {g.pinned ? <span title={`pinned in ${g.pinned.scope}`}>{g.pinned.by === 'ai' && !g.pinned.reviewed ? 'AI, not reviewed' : `pinned · ${g.pinned.scope}`}</span> : null}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: DEV.pad / 3 }}>
                    {g.options.map((o) => {
                      // Under "All platforms" an option must hold on every platform the brand ships on.
                      const elsewhere = scope === 'all' ? o.blockedOn : [];
                      const blocked = (!o.ok && !o.regrows) || elsewhere.length > 0;
                      const title = o.current
                        ? 'Drawn now'
                        : !o.ok && !o.regrows
                          ? `Breaks ${o.breaks.join(', ')}`
                          : elsewhere.length
                            ? `Cannot hold on ${elsewhere.join(', ')}: switch to "${platform} only" to pin it here`
                            : o.ok
                              ? 'Fits'
                              : `Redraws a neighbour to fit (breaks ${o.breaks.join(', ')} as is)`;
                      return (
                        <button
                          key={o.option}
                          type="button"
                          disabled={blocked || o.current}
                          title={title}
                          onClick={() => commit([{ op: 'setGene', scope, component: current.id, gene: g.gene, option: o.option }])}
                          style={{ ...(o.current ? chipOn : chip), ...(o.regrows ? { borderStyle: 'dashed' } : {}), ...(blocked && !o.current ? { opacity: 0.4, cursor: 'not-allowed' } : {}) }}
                        >
                          {o.option}
                          {o.trend !== undefined ? <span style={{ color: DEV.muted }}> {Math.round(o.trend * 100)}%</span> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {state.offTrend.length ? (
                <p style={{ margin: 0, color: DEV.warn }}>
                  Off trend: {state.offTrend.map((t) => `${t.gene} → ${t.option} (${Math.round(t.share * 100)}% of apps)`).join(', ')}
                </p>
              ) : null}
              {state.skipped.length ? <p style={{ margin: 0, color: DEV.warn }}>Not drawn here (another rule wins): {state.skipped.map(changeLabel).join(', ')}</p> : null}
            </Section>
          ) : null}

          {state.tokens.length ? (
            <Section title="Sizes">
              {state.tokens.map((t) => (
                <div key={t.path} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', alignItems: 'center', gap: DEV.pad / 2 }}>
                  <span title={t.sharedBy.length ? `Also read by ${t.sharedBy.join(', ')}` : 'Only this component reads it'}>
                    <code style={mono}>{t.path}</code>
                    {t.sharedBy.length ? <span style={{ color: DEV.muted }}> · {t.sharedBy.length} more</span> : null}
                  </span>
                  <button type="button" style={stepButton} disabled={!!t.down} title={t.down ?? `-${t.step}`} onClick={() => commit([{ op: 'tuneToken', scope, path: t.path, steps: t.steps - 1 }])}>
                    −
                  </button>
                  <span style={{ ...mono, minWidth: DEV.pad * 4, textAlign: 'center', color: t.steps ? DEV.selected : DEV.ink }}>
                    {Math.round(t.value)}
                    {t.steps ? <span style={{ color: DEV.muted }}> ({t.steps > 0 ? '+' : ''}{t.steps})</span> : null}
                  </span>
                  <button type="button" style={stepButton} disabled={!!t.up} title={t.up ?? `+${t.step}`} onClick={() => commit([{ op: 'tuneToken', scope, path: t.path, steps: t.steps + 1 }])}>
                    +
                  </button>
                </div>
              ))}
            </Section>
          ) : null}

          <Pending tuning={tuning} onApprove={(c) => replace(reviewChanges(tuning, (x) => x === c))} onDrop={(c) => replace(withoutChanges(tuning, (x) => x === c))} />

          <footer style={{ position: 'sticky', bottom: 0, marginTop: 'auto', background: DEV.panel, padding: DEV.pad, borderTop: `1px solid ${DEV.line}`, display: 'grid', gap: DEV.pad / 2 }}>
            <div style={{ display: 'flex', gap: DEV.pad / 2 }}>
              <button
                type="button"
                style={primary}
                onClick={async () => {
                  const err = await save(target, target === 'app' ? slot.key : null, tuning);
                  if (err) setNote({ text: err, tone: 'error' });
                  else {
                    tuneStore.markSaved(target, slot.key);
                    setNote({ text: target === 'app' ? `Saved ${server?.apps[slot.key] ?? 'the app tuning'}` : 'Saved the library defaults', tone: 'ok' });
                  }
                }}
              >
                Save {target === 'app' ? slot.key : 'library'}
              </button>
              <button
                type="button"
                style={button}
                onClick={() => {
                  void navigator.clipboard?.writeText(JSON.stringify(tuning, null, 2));
                  setNote({ text: 'Tuning JSON copied', tone: 'muted' });
                }}
              >
                Copy JSON
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: DEV.pad / 3, color: DEV.muted }}>
                <input type="checkbox" checked={store.preview} onChange={(e) => tuneStore.setPreview(e.target.checked)} />
                AI changes
              </label>
            </div>
            {/* Under every button, so a message never moves one under the cursor. */}
            {note ? (
              <p role="status" style={{ margin: 0, whiteSpace: 'pre-wrap', color: note.tone === 'error' ? DEV.error : note.tone === 'ok' ? DEV.ok : DEV.muted }}>
                {note.text}
              </p>
            ) : null}
            <div style={{ color: server?.ok ? DEV.muted : DEV.warn, fontSize: DEV.small }}>
              {server?.ok ? `Saves to ${target === 'app' ? (server.apps[slot.key] ?? `nothing yet for "${slot.key}" (start the server with --app ${slot.key}=<path>)`) : server.library}` : (server?.message ?? 'Checking the tune server…')}
            </div>
          </footer>
        </aside>
      ) : null}

      <button
        type="button"
        onClick={() => tuneStore.setOn(!store.on)}
        title="appgenome dev mode: hover a component and click to tune it (Alt+T)"
        style={{ position: 'fixed', right: DEV.edge, bottom: DEV.edge, zIndex: DEV.z, display: store.on && picked ? 'none' : 'flex', alignItems: 'center', gap: DEV.pad / 2, padding: `${DEV.pad / 2}px ${DEV.pad}px`, background: DEV.panel, color: DEV.ink, border: `1px solid ${store.on ? DEV.selected : DEV.line}`, borderRadius: DEV.pill, boxShadow: DEV.shadow, fontFamily: DEV.font, fontSize: DEV.text, cursor: 'pointer' }}
      >
        <span aria-hidden style={{ width: DEV.pad / 1.5, height: DEV.pad / 1.5, borderRadius: DEV.pill, background: store.on ? DEV.selected : DEV.muted }} />
        {store.on ? `Tuning: click a component${unsaved ? ` · ${unsaved} unsaved` : ''}` : `Tune${unsaved ? ` · ${unsaved} unsaved` : ''}`}
      </button>
    </div>
  );
};

const changeLabel = (c: TuneChange) => (c.op === 'setGene' ? `${c.component}.${c.gene} = ${c.option}` : `${c.path} ${c.steps > 0 ? '+' : ''}${c.steps}`);

/** AI changes waiting for a person: approve or drop each. */
const Pending = ({ tuning, onApprove, onDrop }: { tuning: Tuning; onApprove: (c: TuneChange) => void; onDrop: (c: TuneChange) => void }) => {
  const waiting = tuning.changes.filter((c) => c.by === 'ai' && c.reviewed !== true);
  if (!waiting.length) return null;
  return (
    <Section title={`AI changes to review (${waiting.length})`}>
      {waiting.map((c, i) => (
        <div key={`${changeLabel(c)}-${i}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: DEV.pad / 2 }}>
          <span>
            <code style={mono}>{changeLabel(c)}</code>
            <span style={{ color: DEV.muted }}> · {c.scope}</span>
            {c.note ? <div style={{ color: DEV.muted }}>{c.note}</div> : null}
          </span>
          <span style={{ display: 'flex', gap: DEV.pad / 3 }}>
            <button type="button" style={button} onClick={() => onApprove(c)}>
              Approve
            </button>
            <button type="button" style={button} onClick={() => onDrop(c)}>
              Drop
            </button>
          </span>
        </div>
      ))}
    </Section>
  );
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section style={{ padding: DEV.pad, borderBottom: `1px solid ${DEV.line}`, display: 'grid', gap: DEV.pad * 0.75 }}>
    <div style={{ color: DEV.muted, fontSize: DEV.small, textTransform: 'uppercase', letterSpacing: 1 }}>{title}</div>
    {children}
  </section>
);

const Segment = ({ value, options, onChange }: { value: string; options: readonly (readonly [string, string])[]; onChange: (v: string) => void }) => (
  <span role="radiogroup" style={{ display: 'inline-flex', border: `1px solid ${DEV.line}`, borderRadius: DEV.radius / 2, overflow: 'hidden' }}>
    {options.map(([v, label]) => (
      <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)} style={{ ...button, border: 'none', borderRadius: 0, background: v === value ? DEV.raised : 'transparent', color: v === value ? DEV.ink : DEV.muted }}>
        {label}
      </button>
    ))}
  </span>
);

const Outline = ({ box, colour, dashed = false }: { box: Box; colour: string; dashed?: boolean }) => (
  <div
    aria-hidden
    style={{ position: 'fixed', left: box.x - DEV.outline, top: box.y - DEV.outline, width: box.w + DEV.outline * 2, height: box.h + DEV.outline * 2, border: `${DEV.outline}px ${dashed ? 'dashed' : 'solid'} ${colour}`, borderRadius: DEV.outline * 2, pointerEvents: 'none', zIndex: DEV.z - 1, boxSizing: 'border-box' }}
  />
);

const Tag = ({ box, colour, children }: { box: Box; colour: string; children: ReactNode }) => (
  <div
    aria-hidden
    style={{ position: 'fixed', left: Math.max(DEV.edge / 2, box.x), top: box.y > DEV.pad * 2.5 ? box.y - DEV.pad * 2.2 : box.y + box.h + DEV.outline * 2, background: colour, color: DEV.panel, padding: `${DEV.pad / 6}px ${DEV.pad / 2}px`, borderRadius: DEV.radius / 2, fontWeight: 600, fontSize: DEV.small, pointerEvents: 'none', zIndex: DEV.z, whiteSpace: 'nowrap' }}
  >
    {children}
  </div>
);

const mono: CSSProperties = { fontFamily: DEV.mono, fontSize: DEV.small };

const button: CSSProperties = {
  background: 'transparent',
  color: DEV.accent,
  border: `1px solid ${DEV.line}`,
  borderRadius: DEV.radius / 2,
  padding: `${DEV.pad / 4}px ${DEV.pad / 1.5}px`,
  fontFamily: DEV.font,
  fontSize: DEV.text,
  cursor: 'pointer',
};

const primary: CSSProperties = { ...button, background: DEV.accent, color: DEV.panel, border: `1px solid ${DEV.accent}`, fontWeight: 600 };
const chip: CSSProperties = { ...button, color: DEV.ink, borderRadius: DEV.pill };
const chipOn: CSSProperties = { ...chip, background: DEV.selected, color: DEV.panel, border: `1px solid ${DEV.selected}`, fontWeight: 600 };
const stepButton: CSSProperties = { ...button, width: DEV.pad * 2.25, padding: 0, textAlign: 'center' };
