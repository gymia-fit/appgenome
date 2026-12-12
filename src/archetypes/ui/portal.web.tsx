import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/**
 * Web: overlays render into the provider's frame (a DOM node at its root)
 * through a React portal, so they stay inside the phone column and keep every
 * context of the screen that opened them.
 */
export const PORTALS = true;

export const Portal = ({ host, children }: { host: unknown; children: ReactNode }) => createPortal(children, host as Element);

/** Open overlays, newest last: only the top one answers Escape and keeps Tab. */
const open: HTMLElement[] = [];

const FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"]),[role="button"],[role="radio"],[role="checkbox"],[role="switch"],[role="tab"]';

/**
 * What Modal gives for free, by hand: focus moves into the panel when it opens
 * and back where it was when it closes; Escape closes it; Tab stays inside it.
 */
export const useOverlayFocus = (active: boolean, onClose: () => void, panel: RefObject<unknown>): void => {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!active || typeof document === 'undefined') return undefined;
    const node = panel.current as HTMLElement | null;
    if (!node) return undefined;
    const before = document.activeElement as HTMLElement | null;
    open.push(node);
    node.focus?.();
    const onKey = (e: KeyboardEvent) => {
      if (open[open.length - 1] !== node) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => !n.hasAttribute('disabled') && n.getAttribute('aria-disabled') !== 'true');
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
      const at = document.activeElement;
      if (e.shiftKey && (at === first || !node.contains(at))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (at === last || !node.contains(at))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const i = open.indexOf(node);
      if (i >= 0) open.splice(i, 1);
      if (before && document.contains(before)) before.focus?.();
    };
  }, [active, panel]);
};
