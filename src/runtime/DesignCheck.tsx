import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { RUNTIME_RULES } from '../rules/catalogue';
import { RULEBOOK } from '../rules/registry';
import { CATEGORY_LABEL, CATEGORY_ORDER, type ResolvedRules, type Severity } from '../rules/types';
import { auditDom, DESIGN_RULES, type DesignFinding } from './design-audit';
import type { TreeFinding } from './design-registry';

/**
 * Development only, web only: runs the design rules (auditDom) on the live screen
 * whenever it settles, adds what the React tree reported (tree rules), and shows a
 * pill in a corner when something breaks them: red with errors, amber with only
 * warnings, nothing for advice alone. The pill opens a panel: findings grouped by
 * category, errors first, each with what is wrong, why it matters, how to fix it,
 * the params it was checked with, and Show, which outlines the element on screen.
 * A collapsed Overridden section lists every rule the app or a scope loosened,
 * with its reason, so no suppression is invisible.
 *
 * Plain DOM with inline styles, marked `data-design-check` so the audit and its
 * own observer ignore it. It does not take the brand's look on purpose: it is a
 * developer tool, not part of the app.
 */

/** The dev tool's own look: neutral, clearly not the app's. Not design tokens; this never ships. */
const DEV = {
  ink: '#f6f8fa',
  muted: '#b1bac4',
  panel: '#1f2328',
  line: '#3d444d',
  error: '#cf222e',
  warn: '#d29922',
  info: '#58a6ff',
  outline: '#ff3b30',
  link: '#79c0ff',
  font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  text: 12,
  small: 11,
  title: 13,
  edge: 12,
  pad: 12,
  radius: 8,
  pill: 999,
  outlineWidth: 2,
  width: 440,
  height: '70vh',
  z: 2147483000,
  shadow: '0 8px 24px rgba(0,0,0,0.35)',
  /** Re-audit after the screen has been quiet this long (ms)… */
  settle: 400,
  /** …but at least this often while something keeps animating (a spinner). */
  maxWait: 2000,
} as const;

/** Where a rule's page is in the docs. */
const DOCS = 'https://gymia-fit.github.io/appgenome/?p=docs/rules';

/** Lets a harness (npm run design-check) switch the overlay off: `window.__APPGENOME_DESIGN_CHECK__ = false`. */
const switchedOff = () => typeof window !== 'undefined' && (window as { __APPGENOME_DESIGN_CHECK__?: boolean }).__APPGENOME_DESIGN_CHECK__ === false;

const idle = (run: () => void): (() => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback && w.cancelIdleCallback) {
    const id = w.requestIdleCallback(run, { timeout: DEV.settle });
    return () => w.cancelIdleCallback!(id);
  }
  const id = setTimeout(run, 0);
  return () => clearTimeout(id);
};

const inOverlay = (n: Node | null): boolean => {
  const el = n && n.nodeType === 1 ? (n as Element) : n?.parentElement ?? null;
  return !!el?.closest('[data-design-check]');
};

const RANK: Record<Severity, number> = { error: 0, warn: 1, info: 2 };
const SEVERITY_COLOUR: Record<Severity, string> = { error: DEV.error, warn: DEV.warn, info: DEV.info };

type Finding = (DesignFinding | TreeFinding) & { severity?: Severity };
type Box = { x: number; y: number; w: number; h: number };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const severityOf = (f: Finding): Severity => f.severity ?? RULEBOOK[f.rule]?.severity ?? 'warn';

/** "min 44 (ui.hit)": the params a rule was checked with. */
const paramsLine = (resolved: ResolvedRules, rule: string): string => {
  const meta = RULEBOOK[rule];
  const given = resolved.rules[rule]?.params ?? {};
  return Object.entries(given)
    .filter(([, v]) => !Array.isArray(v))
    .map(([k, v]) => `${k} ${String(v)}${meta?.params?.[k]?.token ? ` (${meta.params[k]!.token})` : ''}`)
    .join(', ');
};

export const DesignCheck = ({
  resolved,
  tree = [],
  root,
  delay = DEV.settle,
}: {
  /** The app's resolved rules (resolveRules). */
  resolved: ResolvedRules;
  /** Findings the React tree reported (tree rules). */
  tree?: readonly TreeFinding[];
  /** What to audit; default the whole document. */
  root?: ParentNode;
  /** Quiet time before a re-audit (ms). */
  delay?: number;
}) => {
  const [dom, setDom] = useState<DesignFinding[]>([]);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (typeof document === 'undefined' || switchedOff()) return undefined;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let since = 0;
    let cancelIdle: (() => void) | null = null;
    const run = () => {
      timer = null;
      since = 0;
      // The open panel covers part of the screen: hold the findings until it closes.
      if (openRef.current) return;
      cancelIdle = idle(() => {
        cancelIdle = null;
        const found = auditDom(root ?? document, { rules: DESIGN_RULES, resolved });
        setDom((was) => (JSON.stringify(was) === JSON.stringify(found) ? was : found));
      });
    };
    const schedule = () => {
      const now = Date.now();
      if (!since) since = now;
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, Math.max(0, Math.min(delay, DEV.maxWait - (now - since))));
    };
    const observer = new MutationObserver((records) => {
      if (records.some((r) => !inOverlay(r.target))) schedule();
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    const onScroll = (e: Event) => {
      if (!inOverlay(e.target as Node | null)) schedule();
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', onScroll, true);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', onScroll, true);
      if (timer) clearTimeout(timer);
      cancelIdle?.();
    };
  }, [root, resolved, delay]);

  const hide = useCallback(() => {
    setOpen(false);
    setBox(null);
    pill.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    close.current?.focus();
    // Capture, so an app sheet under the panel does not also take the Escape.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      hide();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, hide]);

  const show = (f: Finding) => {
    const at = 'selector' in f ? f.selector : undefined;
    const el = at ? document.querySelector(at) : null;
    if (el) {
      el.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      const r = el.getBoundingClientRect();
      setBox({ x: r.left, y: r.top, w: r.width, h: r.height });
    } else if ('rect' in f && f.rect) {
      setBox(f.rect);
    }
  };

  const config: Finding[] = resolved.problems.map((p) => ({ rule: p.rule, message: p.message, fix: RUNTIME_RULES[p.rule as keyof typeof RUNTIME_RULES]?.fix ?? '', severity: RULEBOOK[p.rule]?.severity ?? 'warn' }));
  const all: Finding[] = [...config, ...dom, ...tree];
  const live = all.filter((f) => !f.suppressed);
  const suppressed = all.filter((f) => f.suppressed);
  const errors = live.filter((f) => severityOf(f) === 'error').length;
  const warnings = live.filter((f) => severityOf(f) === 'warn').length;
  const loosened = Object.entries(resolved.rules).filter(([id, r]) => r.by === 'app' && (r.level === 'off' || RANK[r.level] > RANK[RULEBOOK[id]?.severity ?? 'error']));

  if (errors + warnings === 0) return null;
  const count = [errors ? plural(errors, 'error') : '', warnings ? plural(warnings, 'warning') : ''].filter(Boolean).join(' · ');
  const groups = CATEGORY_ORDER.map((c) => ({ c, items: live.filter((f) => (RULEBOOK[f.rule]?.category ?? 'system') === c).sort((a, b) => RANK[severityOf(a)] - RANK[severityOf(b)]) })).filter((g) => g.items.length);
  return (
    <div data-design-check="" style={{ fontFamily: DEV.font, fontSize: DEV.text, color: DEV.ink }}>
      {box ? (
        <div
          data-design-check=""
          aria-hidden
          style={{ position: 'fixed', left: box.x - DEV.outlineWidth, top: box.y - DEV.outlineWidth, width: box.w + DEV.outlineWidth * 2, height: box.h + DEV.outlineWidth * 2, border: `${DEV.outlineWidth}px solid ${DEV.outline}`, borderRadius: DEV.outlineWidth, pointerEvents: 'none', zIndex: DEV.z }}
        />
      ) : null}
      {open ? (
        <div
          role="dialog"
          aria-label="Design check"
          style={{ position: 'fixed', left: DEV.edge, bottom: DEV.edge, width: `min(${DEV.width}px, calc(100vw - ${DEV.edge * 2}px))`, maxHeight: DEV.height, overflowY: 'auto', background: DEV.panel, border: `1px solid ${DEV.line}`, borderRadius: DEV.radius, boxShadow: DEV.shadow, zIndex: DEV.z, boxSizing: 'border-box' }}
        >
          <div style={{ position: 'sticky', top: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: DEV.pad, background: DEV.panel, borderBottom: `1px solid ${DEV.line}` }}>
            <strong style={{ fontSize: DEV.title }}>{count}</strong>
            <button ref={close} type="button" onClick={hide} style={buttonStyle}>
              Close
            </button>
          </div>
          {groups.map((g) => (
            <section key={g.c}>
              <div style={{ padding: `${DEV.pad / 2}px ${DEV.pad}px`, color: DEV.muted, fontSize: DEV.small, textTransform: 'uppercase', letterSpacing: 1, borderBottom: `1px solid ${DEV.line}` }}>{CATEGORY_LABEL[g.c]}</div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {g.items.map((f, i) => {
                  const meta = RULEBOOK[f.rule];
                  const sev = severityOf(f);
                  const params = paramsLine(resolved, f.rule);
                  return (
                    <li key={`${f.rule}-${i}`} style={{ padding: DEV.pad, borderBottom: `1px solid ${DEV.line}`, display: 'grid', gap: DEV.pad / 3 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: DEV.pad }}>
                        <span style={{ fontWeight: 600 }}>
                          <span style={{ color: SEVERITY_COLOUR[sev] }}>{sev}</span> {meta?.title ?? f.rule} <code style={{ fontFamily: DEV.mono, fontSize: DEV.small, color: DEV.muted }}>{f.rule}</code>
                        </span>
                        {('selector' in f && f.selector) || ('rect' in f && f.rect) ? (
                          <button type="button" onClick={() => show(f)} style={buttonStyle} aria-label={`Show: ${f.message}`}>
                            Show
                          </button>
                        ) : null}
                      </div>
                      <div>{f.message}</div>
                      {meta?.why ? <div style={{ color: DEV.muted }}>Why: {meta.why}</div> : null}
                      <div style={{ color: DEV.muted }}>Fix: {f.fix || meta?.fix}</div>
                      <div style={{ color: DEV.muted, fontSize: DEV.small }}>
                        {params ? `${params} · ` : ''}
                        <a href={`${DOCS}#${f.rule}`} target="_blank" rel="noreferrer" style={{ color: DEV.link }}>
                          About this rule
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {loosened.length || suppressed.length ? (
            <details style={{ padding: DEV.pad, borderBottom: `1px solid ${DEV.line}` }}>
              <summary style={{ cursor: 'pointer', color: DEV.muted }}>Overridden ({loosened.length + suppressed.length})</summary>
              <ul style={{ margin: 0, paddingLeft: DEV.pad * 1.5, display: 'grid', gap: DEV.pad / 3, marginTop: DEV.pad / 2 }}>
                {loosened.map(([id, r]) => (
                  <li key={id}>
                    <code style={{ fontFamily: DEV.mono }}>{id}</code> set to {r.level} in the app rules{r.reason ? `: ${r.reason}` : ''}
                  </li>
                ))}
                {suppressed.map((f, i) => (
                  <li key={`s-${i}`}>
                    <code style={{ fontFamily: DEV.mono }}>{f.rule}</code> silenced here: {f.suppressed} ({f.message})
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <div style={{ padding: DEV.pad, color: DEV.muted, fontSize: DEV.small }}>
            Change a rule for the whole app in appgenome.rules.ts (the rules prop); silence it for a part of the screen with {'<RuleScope rules={{ id: "off" }} reason="…">'}.
          </div>
        </div>
      ) : (
        <button
          ref={pill}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          title="appgenome design check (development only)"
          style={{ position: 'fixed', left: DEV.edge, bottom: DEV.edge, zIndex: DEV.z, display: 'flex', alignItems: 'center', gap: DEV.pad / 2, padding: `${DEV.pad / 2}px ${DEV.pad}px`, background: DEV.panel, color: DEV.ink, border: `1px solid ${errors ? DEV.error : DEV.warn}`, borderRadius: DEV.pill, boxShadow: DEV.shadow, fontFamily: DEV.font, fontSize: DEV.text, cursor: 'pointer' }}
        >
          <span aria-hidden style={{ width: DEV.pad / 1.5, height: DEV.pad / 1.5, borderRadius: DEV.pill, background: errors ? DEV.error : DEV.warn }} />
          {count}
        </button>
      )}
    </div>
  );
};

const buttonStyle: CSSProperties = {
  background: 'transparent',
  color: DEV.link,
  border: `1px solid ${DEV.line}`,
  borderRadius: DEV.radius / 2,
  padding: `${DEV.pad / 4}px ${DEV.pad / 1.5}px`,
  fontFamily: DEV.font,
  fontSize: DEV.text,
  cursor: 'pointer',
};
