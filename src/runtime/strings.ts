import { createContext, useContext } from 'react';

/**
 * Every word the library itself says (buttons it adds, names it reads out).
 * App copy (titles, labels you pass in) is yours; these are the library's own.
 * Override any of them with AppgenomeProvider's `strings` (another language,
 * another voice); the rest stay as below.
 */
export type LibraryStrings = {
  undo: string;
  cancel: string;
  close: string;
  back: string;
  clear: string;
  clearSearch: string;
  choose: string;
  loading: string;
  previousMonth: string;
  nextMonth: string;
  decrease: (label: string) => string;
  increase: (label: string) => string;
  step: (step: number, count: number) => string;
  /** How a tab's badge is read out after its label ("Bag, 2"). */
  badge: (label: string, badge: string) => string;
  /** How a struck-through price is read out ("$40, was $50"). */
  was: (price: string, compareAt: string) => string;
  /** The saving next to a deal ("Save 20%"). */
  save: (percent: number) => string;
};

export const LIBRARY_STRINGS: LibraryStrings = {
  undo: 'Undo',
  cancel: 'Cancel',
  close: 'Close',
  back: 'Back',
  clear: 'Clear',
  clearSearch: 'Clear search',
  choose: 'Choose',
  loading: 'Loading',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  decrease: (label) => `Decrease ${label}`,
  increase: (label) => `Increase ${label}`,
  step: (step, count) => `Step ${step} of ${count}`,
  badge: (label, badge) => `${label}, ${badge}`,
  was: (price, compareAt) => `${price}, was ${compareAt}`,
  save: (percent) => `Save ${percent}%`,
};

export const StringsContext = createContext<LibraryStrings>(LIBRARY_STRINGS);

/** The library's words, with the provider's overrides applied. Works outside a provider too (the defaults). */
export const useStrings = (): LibraryStrings => useContext(StringsContext);
