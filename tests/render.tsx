import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/** Mount into a fresh DOM node through react-native-web and let effects settle (fonts time out fast in tests). */
export const mount = async (ui: ReactElement): Promise<{ el: HTMLElement; root: Root }> => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => root.render(ui));
  await settle();
  return { el, root };
};

export const settle = (ms = 30) => act(async () => new Promise<void>((r) => setTimeout(r, ms)));
