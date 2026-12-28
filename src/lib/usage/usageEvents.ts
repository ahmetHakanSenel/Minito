import * as Crypto from 'expo-crypto';
import { usageRepository } from '../../repositories/usageRepository';
import { accountKey, type AccountFile } from '../storage/accountStore';
import { readJson, removeJson, writeJson } from '../storage/jsonStore';
import { loadPreferences, updatePreferences } from '../storage/preferencesStore';

/**
 * Whether Minito helps people start, told in a few named moments.
 *
 * An event is a name, a time and where the steps came from. There is no field for anything a
 * person wrote, and the database would refuse one. Nothing here may slow a screen down or fail
 * loudly: events wait in a file and go out in small batches when there is a connection.
 */
export type UsageEventName =
  | 'app_opened'
  | 'first_step_seen'
  | 'first_step_done'
  | 'plan_finished'
  | 'session_finished'
  | 'reminder_set'
  | 'reminder_opened';

/** A plan made for the person, the general steps, or one of the app's own examples. */
export type StepSource = 'plan' | 'ready_made' | 'example';

// A type and not an interface, which TypeScript does not accept as JSON.
export type UsageEvent = {
  id: string;
  name: UsageEventName;
  source?: StepSource;
  occurred_at: string;
};

const FILE: AccountFile = 'usage-events';
/** What the database takes at once. */
const BATCH = 50;
/** A phone that never gets through keeps the latest of these, not an ever-growing file. */
const MOST_WAITING = 200;

// Every change is read, change, write, so they take turns; see sessionStore.
let lastChange: Promise<unknown> = Promise.resolve();
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const result = lastChange.then(work);
  lastChange = result.catch(() => {});
  return result;
}

const readWaiting = async (key: string) => {
  const events = await readJson<UsageEvent[]>(key);
  return Array.isArray(events) ? events : [];
};

export async function trackUsage(name: UsageEventName, source?: StepSource): Promise<void> {
  // Both belong to the moment of the call, not to when its turn comes.
  const key = accountKey(FILE);
  const occurredAt = new Date().toISOString();
  if (!key) return;
  try {
    await inTurn(async () => {
      if (!(await loadPreferences()).usageReports) return;
      const event = { id: Crypto.randomUUID(), name, source, occurred_at: occurredAt };
      await writeJson(key, [...(await readWaiting(key)), event].slice(-MOST_WAITING));
    });
  } catch {
    // Not worth troubling anyone over.
  }
}

let isSending = false;

/** Sends what is waiting. What does not get through stays for the next time. */
export async function sendUsage(): Promise<void> {
  const key = accountKey(FILE);
  if (!key || isSending) return;
  isSending = true;
  try {
    for (;;) {
      const batch = (await inTurn(() => readWaiting(key))).slice(0, BATCH);
      // The request is made as whoever is signed in when it leaves.
      if (batch.length === 0 || accountKey(FILE) !== key) return;
      await usageRepository.record(batch);
      const sent = new Set(batch.map(({ id }) => id));
      await inTurn(async () => {
        await writeJson(
          key,
          (await readWaiting(key)).filter(({ id }) => !sent.has(id))
        );
      });
    }
  } catch {
    // Offline, or the server does not know the function yet.
  } finally {
    isSending = false;
  }
}

/**
 * Switched off, nothing more is noted, and what was still waiting is thrown away. False when the
 * choice could not be saved, in which case the earlier one still stands.
 */
export async function setUsageReports(isOn: boolean): Promise<boolean> {
  const key = accountKey(FILE);
  return inTurn(async () => {
    if (!(await updatePreferences({ usageReports: isOn }))) return false;
    if (!isOn && key) await removeJson(key);
    return true;
  });
}
