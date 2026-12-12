import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { auditDom, DESIGN_RULES, type DesignFinding, type DesignRuleId } from './design-audit';

/**
 * Development only, web only: runs the design rules (auditDom) on the live screen
 * whenever it settles and shows a pill in a corner when something breaks them.
 * The pill opens a panel: each finding with its rule, what is wrong, how to fix
 * it, and Show, which outlines the element on screen. AppgenomeProvider renders
 * it in development (prop `designCheck`); production bundles never load it.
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
  issue: '#cf222e',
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
  width: 420,
  height: '70vh',
  z: 2147483000,
  shadow: '0 8px 24px rgba(0,0,0,0.35)',
  /** Re-audit after the screen has been quiet this long (ms)… */
  settle: 400,
  /** …but at least this often while something keeps animating (a spinner). */
  maxWait: 2000,
} as const;

/** Lets a harness (npm run shots) switch the overlay off: `window.__APPGENOME_DESIGN_CHECK__ = false`. */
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

const titleOf = (rule: string) => DESIGN_RULES[rule as DesignRuleId]?.title ?? rule;

type Box = { x: number; y: number; w: number; h: number };

export const DesignCheck = ({
  ignore,
  minText,
  root,
  delay = DEV.settle,
}: {
  /** Rules to skip everywhere. */
  ignore?: readonly string[];
  /** The smallest text size allowed (px); default 12. */
  minText?: number;
  /** What to audit; default the whole document. */
  root?: ParentNode;
  /** Quiet time before a re-audit (ms). */
  delay?: number;
}) => {
  const [findings, setFindings] = useState<DesignFinding[]>([]);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const openRef = useRef(open);
  openRef.current = open;
  const ignoreKey = (ignore ?? []).join(' ');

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
        const found = auditDom(root ?? document, { rules: DESIGN_RULES, ignore: ignoreKey ? ignoreKey.split(' ') : [], minText });
        setFindings((was) => (JSON.stringify(was) === JSON.stringify(found) ? was : found));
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
  }, [root, ignoreKey, minText, delay]);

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

  const show = (f: DesignFinding) => {
    const el = f.selector ? document.querySelector(f.selector) : null;
    if (el) {
      el.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      const r = el.getBoundingClientRect();
      setBox({ x: r.left, y: r.top, w: r.width, h: r.height });
    } else if (f.rect) {
      setBox(f.rect);
    }
  };

  if (findings.length === 0) return null;
  const count = `${findings.length} design issue${findings.length === 1 ? '' : 's'}`;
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
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {findings.map((f, i) => (
              <li key={`${f.rule}-${i}`} style={{ padding: DEV.pad, borderBottom: `1px solid ${DEV.line}`, display: 'grid', gap: DEV.pad / 3 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: DEV.pad }}>
                  <span style={{ fontWeight: 600 }}>
                    {titleOf(f.rule)} <code style={{ fontFamily: DEV.mono, fontSize: DEV.small, color: DEV.muted }}>{f.rule}</code>
                  </span>
                  {f.selector || f.rect ? (
                    <button type="button" onClick={() => show(f)} style={buttonStyle} aria-label={`Show: ${f.message}`}>
                      Show
                    </button>
                  ) : null}
                </div>
                <div>{f.message}</div>
                <div style={{ color: DEV.muted }}>Fix: {f.fix || DESIGN_RULES[f.rule as DesignRuleId]?.fix}</div>
              </li>
            ))}
          </ul>
          <div style={{ padding: DEV.pad, color: DEV.muted, fontSize: DEV.small }}>
            Silence a rule for a part of the screen with data-design-ignore=&quot;rule&quot; on it, or everywhere with designCheck={'{{ ignore: [...] }}'}.
          </div>
        </div>
      ) : (
        <button
          ref={pill}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          title="appgenome design check (development only)"
          style={{ position: 'fixed', left: DEV.edge, bottom: DEV.edge, zIndex: DEV.z, display: 'flex', alignItems: 'center', gap: DEV.pad / 2, padding: `${DEV.pad / 2}px ${DEV.pad}px`, background: DEV.panel, color: DEV.ink, border: `1px solid ${DEV.line}`, borderRadius: DEV.pill, boxShadow: DEV.shadow, fontFamily: DEV.font, fontSize: DEV.text, cursor: 'pointer' }}
        >
          <span aria-hidden style={{ width: DEV.pad / 1.5, height: DEV.pad / 1.5, borderRadius: DEV.pill, background: DEV.issue }} />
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
