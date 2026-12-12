import type { ReactNode, RefObject } from 'react';

/**
 * Native: no in-tree overlay host. Overlays use React Native's Modal, which
 * already sits above the app, handles Android's back button and moves focus.
 * The web build (portal.web.tsx) portals into the provider's frame instead.
 */
export const PORTALS = false;

export const Portal = ({ children }: { host: unknown; children: ReactNode }) => <>{children}</>;

/** Focus, Escape and Tab are Modal's job on native. */
export const useOverlayFocus = (_active: boolean, _onClose: () => void, _panel: RefObject<unknown>): void => undefined;
