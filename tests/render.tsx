import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach } from 'vitest';

// Every mounted tree is unmounted after its test, so no timer (a measure fallback, an
// animation) fires after the test environment is gone.
const mounted = new Set<{ root: Root; el: HTMLElement }>();
afterEach(async () => {
  for (const m of mounted) {
    await act(async () => m.root.unmount());
    m.el.remove();
  }
  mounted.clear();
});

/** Mount into a fresh DOM node through react-native-web and let effects settle (fonts time out fast in tests). */
export const mount = async (ui: ReactElement): Promise<{ el: HTMLElement; root: Root }> => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  mounted.add({ root, el });
  await act(async () => root.render(ui));
  await settle();
  return { el, root };
};

export const settle = (ms = 30) => act(async () => new Promise<void>((r) => setTimeout(r, ms)));
