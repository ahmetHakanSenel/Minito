import { cancelStepEnd, scheduleStepEnd } from '../notifications/sessionEnd';
import { accountKey } from '../storage/accountStore';
import { readJson, removeJson, writeJson } from '../storage/jsonStore';

/**
 * The timer of the step someone is on, kept on disk and in the phone's diary.
 *
 * People start it and go: to do the step, or to another app. It has to ring there too, and to be
 * where it was when they come back. There is only ever one, for one step of one plan.
 */
export type StepClock = {
  /** What it counts down from, in seconds. */
  total: number;
  /** Epoch ms at which it runs out. Means nothing while paused. */
  endsAt: number;
  /** What was left when it was paused; null while it runs. */
  pausedLeftMs: number | null;
};

type Plan = { taskId?: string; input: string };
export type SavedStepTimer = StepClock & { plan: string; step: string; savedAt: number };

const FILE = 'step-timer';
const MINUTE_MS = 60_000;
// The phone has already rung for it. After this, ringing again on return would be about nothing.
const FRESH_END_MS = 5 * MINUTE_MS;
const FRESH_PAUSE_MS = 4 * 60 * MINUTE_MS;

const planKey = ({ taskId, input }: Plan) => taskId ?? input;

/** Where the timer of this step stands by now, or null when there is nothing to go on with. */
export function restoreStepTimer(
  saved: SavedStepTimer | null,
  plan: Plan,
  step: string,
  now: number
): StepClock | null {
  if (!saved || saved.plan !== planKey(plan) || saved.step !== step) return null;
  const { total, endsAt, pausedLeftMs, savedAt } = saved;
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(endsAt)) return null;
  const isFresh =
    pausedLeftMs === null
      ? now - endsAt <= FRESH_END_MS &&
        // More left than it was ever set to: the phone's clock was set back.
        endsAt - now <= total * 1000 + MINUTE_MS
      : Number.isFinite(pausedLeftMs) && now - savedAt <= FRESH_PAUSE_MS;
  return isFresh ? { total, endsAt, pausedLeftMs } : null;
}

export async function saveStepTimer(plan: Plan, step: string, clock: StepClock): Promise<void> {
  const key = accountKey(FILE);
  if (!key) return;
  const saved: SavedStepTimer = { ...clock, plan: planKey(plan), step, savedAt: Date.now() };
  await Promise.all([
    writeJson(key, saved),
    clock.pausedLeftMs === null ? scheduleStepEnd(clock.endsAt) : cancelStepEnd(),
  ]);
}

export async function clearStepTimer(): Promise<void> {
  const key = accountKey(FILE);
  await Promise.all([cancelStepEnd(), key ? removeJson(key) : undefined]);
}

/** Reads the timer for the step now on screen. One that belongs to another step ends here. */
export async function loadStepTimer(plan: Plan, step: string): Promise<StepClock | null> {
  const key = accountKey(FILE);
  if (!key) return null;
  const saved = await readJson<SavedStepTimer>(key);
  if (!saved) return null;
  const clock = restoreStepTimer(saved, plan, step, Date.now());
  if (!clock) await clearStepTimer();
  return clock;
}
