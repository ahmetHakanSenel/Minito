// Where a sound is worth reaching for: writing the task, doing the steps, working through a plan.
const WORK_ROUTES = ['/', '/focus', '/planner'];
// Screens that must stay free of distraction, and those with a sound control of their own.
const HIDDEN_ROUTES = ['/panic', '/login', '/sounds', '/timer'];

/**
 * Whether the floating sound button belongs on this screen. While something plays it goes
 * wherever the person goes, so a sound can always be silenced where they are.
 */
export function isSoundShortcutVisible(pathname: string, isPlaying: boolean): boolean {
  if (HIDDEN_ROUTES.includes(pathname)) return false;
  return isPlaying || WORK_ROUTES.includes(pathname);
}
