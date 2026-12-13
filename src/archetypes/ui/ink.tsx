import { createContext, useContext } from 'react';

/**
 * The ink of a filled surface: the text and glyph colours that read on it.
 * A Card filled with the accent provides the accent's own text colour
 * (onAccent, checked at 4.5:1 by the palette), so a Txt or Icon inside
 * never keeps the page's colours on a fill they were not checked against.
 */
export type Ink = { text: string; muted: string };

export const InkContext = createContext<Ink | null>(null);
export const useInk = (): Ink | null => useContext(InkContext);
