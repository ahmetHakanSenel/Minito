import { readJson, writeJson } from './jsonStore';

/**
 * Device-local preferences. They describe how this phone should behave, not who the user is, so
 * they stay on the device rather than syncing with the account.
 */
export type Preferences = {
  /** Vibration on taps, wheels and timers. Some people find it distracting rather than helpful. */
  haptics: boolean;
  /** Two soft notes when a timer ends. */
  chime: boolean;
  /** A notification when a session ends while the app is away. null: not asked yet. */
  endAlert: boolean | null;
  /** Whether delivering it to the second has been brought up. That is done once. */
  onTimeOffered: boolean;
  /**
   * Who said "not now" to a name. The home screen keeps a way to add one, so it is asked once, but
   * the next person to use this phone has not answered yet.
   */
  nameDeclinedBy: string | null;
  /** The length of the last focus session, offered again: most people settle on one of their own. */
  sessionSeconds: number;
  /** Whether the moments in usageEvents.ts are reported. */
  usageReports: boolean;
};

const KEY = 'preferences';

export const DEFAULT_PREFERENCES: Preferences = {
  haptics: true,
  chime: true,
  endAlert: null,
  onTimeOffered: false,
  nameDeclinedBy: null,
  sessionSeconds: 25 * 60,
  usageReports: true,
};

let current = DEFAULT_PREFERENCES;

/** The preferences as last read or written, for a screen that cannot wait: read at launch. */
export function getPreferences(): Preferences {
  return current;
}

export async function loadPreferences(): Promise<Preferences> {
  const stored = await readJson<Partial<Preferences>>(KEY);
  // Merged over the defaults, so a preference added later has a value on existing installs.
  current = { ...DEFAULT_PREFERENCES, ...(stored ?? {}) };
  return current;
}

/** False when it could not be written: it holds until the app is closed, and no longer. */
export async function updatePreferences(changes: Partial<Preferences>): Promise<boolean> {
  const next = { ...(await loadPreferences()), ...changes };
  current = next;
  return writeJson(KEY, next);
}
