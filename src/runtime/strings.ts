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
  done: string;
  /** Read out when an action fails (the app shows why). */
  failed: string;
  hour: string;
  minute: string;
  previousPage: string;
  nextPage: string;
  /** Where a pager stands ("Page 2 of 9"). */
  page: (page: number, count: number) => string;
  noMatches: string;
  /** How many a multiple choice holds ("3 chosen"). */
  chosen: (count: number) => string;
  /** The words a swipe action is read out with when it has only a glyph. */
  actions: string;
  /** ZoomView's buttons, read out with what they zoom ("Zoom in, Design network"). */
  zoomIn: (label: string) => string;
  zoomOut: (label: string) => string;
  fullScreen: (label: string) => string;
  exitFullScreen: (label: string) => string;
  /** PageIndex: the list of this page's sections, the button that opens the menu, and the pager. */
  onThisPage: string;
  openMenu: (label: string) => string;
  previous: string;
  next: string;
  allPages: string;
  /** Meter: what is left under a limit, what went past it, and the amount against the limit. */
  left: (amount: string) => string;
  over: (amount: string) => string;
  of: (value: string, max: string) => string;
  /** FilterBar: the chip that opens the options that did not fit ("More (9)"). */
  more: (count: number) => string;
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
  done: 'Done',
  failed: 'Not done',
  hour: 'Hour',
  minute: 'Minute',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  page: (page, count) => `Page ${page} of ${count}`,
  noMatches: 'No matches',
  chosen: (count) => `${count} chosen`,
  actions: 'Actions',
  zoomIn: (label) => `Zoom in, ${label}`,
  zoomOut: (label) => `Zoom out, ${label}`,
  fullScreen: (label) => `Full screen, ${label}`,
  exitFullScreen: (label) => `Exit full screen, ${label}`,
  onThisPage: 'On this page',
  openMenu: (label) => `Open ${label} menu`,
  previous: 'Previous',
  next: 'Next',
  allPages: 'All pages',
  left: (amount) => `${amount} left`,
  over: (amount) => `${amount} over`,
  of: (value, max) => `${value} of ${max}`,
  more: (count) => `More (${count})`,
};

export const StringsContext = createContext<LibraryStrings>(LIBRARY_STRINGS);

/** The library's words, with the provider's overrides applied. Works outside a provider too (the defaults). */
export const useStrings = (): LibraryStrings => useContext(StringsContext);
