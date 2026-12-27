/**
 * Makes the back button return to the exact previous screen.
 *
 * The site adds a history entry only when the visitor opens something:
 * - a "place": another page, or a jump to another part of the shop. Its filters and scroll
 *   position are remembered, so back shows it as it was.
 * - a "screen" on top of a place: product, full photo, order form, menu, bag, admin tab.
 *
 * Nothing is added on arrival, so back from the first page leaves the site at once. Holding
 * visitors with extra entries breaks Google's "back button hijacking" rule.
 */
interface EntryState {
  place?: number;
  /** How many screens are open at this entry */
  depth?: number;
  /** Screens that were open when the visitor arrived (a shared product link) */
  floor?: number;
  /** This place is a jump inside the shop page */
  isJump?: boolean;
}

export type SavedView = { scrollY: number } & Record<string, unknown>;

const VIEWS_KEY = 'vaidehi_back_views';
const MAX_VIEWS = 30;

const screens: (() => void)[] = [];
let ignoreNextPop = false;
let tidyTimer: number | undefined;
let waiting: (() => void)[] = [];
let readDetails: () => Record<string, unknown> = () => ({});
let onPlaceChange: (view: SavedView | null) => void = () => {};

const entry = (): EntryState => window.history.state ?? {};
const entryDepth = (): number => entry().depth ?? 0;
const setEntry = (state: EntryState, url?: string) => window.history.replaceState(state, '', url);
const newPlaceId = (): number => Date.now() + Math.floor(Math.random() * 1000);

const readViews = (): [number, SavedView][] => {
  try {
    return JSON.parse(window.sessionStorage.getItem(VIEWS_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveView = (place: number): void => {
  const view: SavedView = { ...readDetails(), scrollY: window.scrollY };
  const others = readViews().filter(([id]) => id !== place);
  try {
    window.sessionStorage.setItem(VIEWS_KEY, JSON.stringify([...others, [place, view]].slice(-MAX_VIEWS)));
  } catch {
    // Storage blocked: back still works, but opens the page at the top
  }
};

let currentPlace = 0;

/** How the current place looked when the visitor left it. Null for a place that is new. */
export const savedView = (): SavedView | null => readViews().find(([id]) => id === currentPlace)?.[1] ?? null;

/** The page tells what to remember, and gets it back when the visitor returns. */
export const rememberView = (
  read: () => Record<string, unknown>,
  restore: (view: SavedView | null) => void
): (() => void) => {
  readDetails = read;
  onPlaceChange = restore;
  return () => {
    readDetails = () => ({});
    onPlaceChange = () => {};
  };
};

/** Change the address shown for the current screen without adding a history entry. */
export const replaceUrl = (url: string): void => setEntry(entry(), url);

const runWaiting = () => {
  const ready = waiting;
  waiting = [];
  ready.forEach((run) => run());
};

/** Remove entries left over from screens that were closed with their own button. */
const tidy = () => {
  const { depth = 0, floor = 0 } = entry();
  const extra = depth - Math.max(screens.length, floor);
  if (extra > 0) {
    ignoreNextPop = true;
    window.history.go(-extra);
    return;
  }
  // The product from a shared link was closed: this entry is now the plain shop page
  if (screens.length < floor) setEntry({ ...entry(), depth: screens.length, floor: screens.length });
  runWaiting();
};

const tidyLater = () => {
  window.clearTimeout(tidyTimer);
  // Wait a moment: one screen often closes because the next one is opening, and can reuse its entry
  tidyTimer = window.setTimeout(tidy, 0);
};

/** Register an open screen. Returns the function to call when it closes. */
export const openScreen = (close: () => void): (() => void) => {
  screens.push(close);
  if (entryDepth() < screens.length) {
    window.history.pushState({ ...entry(), depth: screens.length }, '');
  }
  return () => {
    const index = screens.indexOf(close);
    if (index === -1) return; // already closed by the back button
    screens.splice(index, 1);
    tidyLater();
  };
};

export const isTopScreen = (close: () => void): boolean => screens[screens.length - 1] === close;

export const hasOpenScreen = (): boolean => entryDepth() > 0;

/** The visitor arrived on an open screen (a shared product link), so it needs no entry of its own. */
export const arriveOnScreen = (): void => setEntry({ ...entry(), depth: 1, floor: 1 });

/** Close every open screen, as if the customer had pressed each close button. */
export const closeScreens = (): void => {
  while (screens.length > 0) screens.pop()?.();
  tidyLater();
};

/**
 * Leave for another site (WhatsApp) once closed screens have been tidied away. Going back in
 * history while the browser is leaving would cancel the trip.
 */
export const leaveTo = (url: string): void => {
  let hasLeft = false;
  const leave = () => {
    if (hasLeft) return;
    hasLeft = true;
    window.location.href = url;
  };
  waiting.push(leave);
  tidyLater();
  window.setTimeout(leave, 500);
};

const openPlace = (state: EntryState, url: string | undefined, replace: boolean): void => {
  saveView(currentPlace);
  // A menu or bag closes as the page opens, so its entry is reused. A product has its own
  // address and stays in history, so back shows it again.
  const isPassing = entryDepth() > (entry().floor ?? 0) && !window.location.search.includes('product=');
  screens.length = 0;
  currentPlace = newPlaceId();
  const next = { ...state, place: currentPlace };
  if (replace || isPassing) setEntry(next, url);
  else window.history.pushState(next, '', url);
};

/** Go to another page of the site. */
export const pushPage = (path: string, { replace = false } = {}): void => openPlace({}, path, replace);

/**
 * Call before moving to another part of the shop page, so back returns to where the visitor
 * was. Only the first jump counts, so back never takes many presses.
 */
export const startJump = (): void => {
  if (!entry().isJump) openPlace({ isJump: true }, undefined, false);
};

export const goToSection = (id: string): void => {
  startJump();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

if (typeof window !== 'undefined') {
  // Scroll positions are restored here, after the filters they belong to
  window.history.scrollRestoration = 'manual';
  if (!entry().place) setEntry({ ...entry(), place: newPlaceId() });
  currentPlace = entry().place!;

  window.addEventListener('popstate', () => {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      tidy();
      return;
    }
    const place = entry().place ?? 0;
    if (place === currentPlace) {
      while (screens.length > entryDepth()) screens.pop()?.();
      return;
    }
    saveView(currentPlace);
    currentPlace = place;
    while (screens.length > 0) screens.pop()?.();
    onPlaceChange(savedView());
  });

  window.addEventListener('pagehide', () => saveView(currentPlace));
}
