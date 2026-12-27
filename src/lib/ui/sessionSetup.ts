import { useSyncExternalStore } from 'react';

export type SetupTask = { projectId: string; taskId: string; title: string };

/**
 * Which task a session is being set up for. Kept outside the planner's state, so opening the
 * sheet redraws the sheet alone and not every project card beneath it.
 *
 * The task outlives the closing, so the title does not blink out before the sheet does.
 */
type State = { isOpen: boolean; task: SetupTask | null };

let state: State = { isOpen: false, task: null };
const listeners = new Set<() => void>();

function set(next: State): void {
  state = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const sessionSetup = {
  isOpen: () => state.isOpen,
  open: (task: SetupTask) => set({ isOpen: true, task }),
  close: () => {
    if (state.isOpen) set({ ...state, isOpen: false });
  },
};

export function useSessionSetup(): State {
  return useSyncExternalStore(subscribe, () => state);
}
