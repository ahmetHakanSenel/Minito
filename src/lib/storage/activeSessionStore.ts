import { accountKey, readAccountJson } from './accountStore';
import { writeJson, removeJson } from './jsonStore';
import { clearStepTimer } from '../focus/stepTimer';
import { clearPlanReminder, readPlanReminder } from '../reminders/planReminder';
import { normalizeSteps, type BreakdownStep } from '../breakdownSteps';

/**
 * Persists the in-progress focus session so that leaving the app to actually
 * DO a step (the core use case) never loses progress. Restored on relaunch, for the same account.
 */

const FILE = 'active-session';

/** Sessions older than this are considered stale and discarded */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface ActiveSession {
  input: string;
  steps: BreakdownStep[];
  empathyBridge: string;
  firstStepHook: string;
  stoppingPoint?: string;
  /** Tracing id of the breakdown request, so feedback still works after a relaunch. */
  requestId?: string;
  readyMadeReason?: 'unavailable' | 'noConsent';
  /** One of the app's own examples, not a task of theirs. */
  isExample?: boolean;
  currentStepIndex: number;
  completedSteps: number[];
  taskId?: string;
  updatedAt: number;
}

export async function saveActiveSession(session: Omit<ActiveSession, 'updatedAt'>): Promise<void> {
  const key = accountKey(FILE);
  if (!key) return;
  await writeJson(key, { ...session, updatedAt: Date.now() });
}

export async function loadActiveSession(): Promise<ActiveSession | null> {
  const key = accountKey(FILE);
  if (!key) return null;
  const session = await readAccountJson<ActiveSession>(FILE, key);
  if (!session) return null;
  // Sessions saved before structured steps hold plain strings; normalizing upgrades them in place.
  const steps = normalizeSteps(session.steps);
  if (steps.length === 0 || typeof session.currentStepIndex !== 'number') {
    await removeJson(key);
    return null;
  }
  // A plan someone asked to be reminded of has to be there when they are.
  const remindAt = await readPlanReminder(session);
  if (Date.now() - Math.max(session.updatedAt ?? 0, remindAt ?? 0) > MAX_AGE_MS) {
    await removeJson(key);
    return null;
  }
  return { ...session, steps };
}

export async function clearActiveSession(): Promise<void> {
  const key = accountKey(FILE);
  await Promise.all([clearStepTimer(), key ? removeJson(key) : undefined]);
}

/** A deleted task leaves nothing to resume and nothing to be reminded of. */
export async function forgetActiveSessionOf(taskId: string): Promise<void> {
  const key = accountKey(FILE);
  if (!key) return;
  const session = await readAccountJson<ActiveSession>(FILE, key);
  if (session?.taskId !== taskId) return;
  await Promise.all([removeJson(key), clearPlanReminder(), clearStepTimer()]);
}
