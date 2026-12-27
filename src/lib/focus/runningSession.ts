import { accountKey, readAccountJson } from '../storage/accountStore';
import { removeJson, writeJson } from '../storage/jsonStore';

/**
 * The timed session under way, kept on disk so that it outlives the app.
 *
 * People start a session and leave: to the step itself, to another app. Android may close Minito
 * meanwhile, and the forty minutes someone worked would have been gone. Only moments are stored,
 * never a ticking number, so nothing has to run for the record to stay true.
 */
export type RunningSession = {
  projectId: string;
  taskId: string;
  /** The whole session in seconds, added minutes included. */
  total: number;
  /** Epoch ms at which it runs out. Means nothing while paused. */
  endsAt: number;
  /** What was left when it was paused; null while it runs. */
  pausedLeftMs: number | null;
  savedAt: number;
};

export type Restoration =
  /** Open the timer again. It may have run out a moment ago, and then shows its ending. */
  | { kind: 'resume'; session: RunningSession }
  /** It is over and long past: count it, and do not bring it up. */
  | { kind: 'record'; durationSec: number; endedAt: number; completed: boolean }
  | { kind: 'none' };

const FILE = 'running-session';
const MINUTE_MS = 60_000;
// Someone who opens the app this soon after the end is coming back to it.
const FRESH_END_MS = 30 * MINUTE_MS;
// A pause that lasted the night was not a pause.
const FRESH_PAUSE_MS = 4 * 60 * MINUTE_MS;
// The timer offers up to four hours, plus whatever was added.
const LONGEST_SEC = 24 * 60 * 60;
/** Below this, a session that was left would only add noise to the history. */
export const MIN_RECORDED_SEC = 60;

function isUsable(session: RunningSession | null): session is RunningSession {
  return (
    session !== null &&
    typeof session.projectId === 'string' &&
    typeof session.taskId === 'string' &&
    Number.isFinite(session.total) &&
    session.total > 0 &&
    session.total <= LONGEST_SEC &&
    Number.isFinite(session.endsAt) &&
    Number.isFinite(session.savedAt) &&
    (session.pausedLeftMs === null || Number.isFinite(session.pausedLeftMs))
  );
}

/** What to do with a session found on disk when the app starts. */
export function planRestoration(session: RunningSession | null, now: number): Restoration {
  if (!isUsable(session)) return { kind: 'none' };

  if (session.pausedLeftMs !== null) {
    if (now - session.savedAt <= FRESH_PAUSE_MS) return { kind: 'resume', session };
    const durationSec = Math.round(session.total - session.pausedLeftMs / 1000);
    return durationSec >= MIN_RECORDED_SEC
      ? { kind: 'record', durationSec, endedAt: session.savedAt, completed: false }
      : { kind: 'none' };
  }

  // More left than the session was ever long: the phone's clock was set back.
  if (session.endsAt - now > session.total * 1000 + MINUTE_MS) return { kind: 'none' };
  if (now - session.endsAt <= FRESH_END_MS) return { kind: 'resume', session };
  return {
    kind: 'record',
    durationSec: session.total,
    endedAt: session.endsAt,
    completed: true,
  };
}

export async function saveRunningSession(session: RunningSession): Promise<void> {
  const key = accountKey(FILE);
  if (key) await writeJson(key, session);
}

export async function clearRunningSession(): Promise<void> {
  const key = accountKey(FILE);
  if (key) await removeJson(key);
}

/** Reads the session and takes it off the disk: whoever asks decides what becomes of it. */
export async function takeRunningSession(): Promise<RunningSession | null> {
  const key = accountKey(FILE);
  if (!key) return null;
  const session = await readAccountJson<RunningSession>(FILE, key);
  if (session !== null) await removeJson(key);
  return session;
}
