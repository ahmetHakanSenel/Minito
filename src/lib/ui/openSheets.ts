import { useSyncExternalStore } from 'react';

/** How many bottom sheets are up, for what floats over every screen and would float over them. */
let count = 0;
/** Those among them drawn over the whole app rather than inside one screen. */
let overAppCount = 0;
const listeners = new Set<() => void>();

function change(by: number, coversApp: boolean): void {
  count += by;
  if (coversApp) overAppCount += by;
  listeners.forEach((listener) => listener());
}

/** Called by a sheet as it opens; the function it gets back is for when it closes. */
export function sheetOpened(coversApp: boolean): () => void {
  change(1, coversApp);
  return () => change(-1, coversApp);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useIsSheetOpen(): boolean {
  return useSyncExternalStore(subscribe, () => count > 0);
}

export function useIsAppCovered(): boolean {
  return useSyncExternalStore(subscribe, () => overAppCount > 0);
}
