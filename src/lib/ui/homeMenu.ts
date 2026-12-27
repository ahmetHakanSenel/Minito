import { useSyncExternalStore } from 'react';

/**
 * Whether the home menu is open. Kept outside the home screen's state, so opening it redraws the
 * menu alone and not the whole screen beneath it.
 */
let isOpen = false;
const listeners = new Set<() => void>();

function set(next: boolean): void {
  if (isOpen === next) return;
  isOpen = next;
  listeners.forEach((listener) => listener());
}

export const homeMenu = {
  open: () => set(true),
  close: () => set(false),
  isOpen: () => isOpen,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useHomeMenuOpen(): boolean {
  return useSyncExternalStore(homeMenu.subscribe, homeMenu.isOpen);
}
