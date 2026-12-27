import { accountKey, readAccountJson } from '../storage/accountStore';
import { writeJson } from '../storage/jsonStore';
import { daysBefore, localDateKey, splitByHour } from '../time/calendar';

/**
 * Local, file-backed log of completed focus sessions.
 *
 * This is the single source of truth for the Insights screen — analytics are
 * computed from what the user actually did, never from sample data. Each account has its own.
 */

const FILE = 'focus-sessions';
const MAX_RECORDS = 2000;

export interface FocusSessionRecord {
  id: string;
  /** Epoch ms when the session ended */
  endedAt: number;
  /** Actual focused duration in seconds */
  durationSec: number;
  /** Phone pickups detected during the session */
  pickupCount: number;
  /** Whether the session ran to completion (vs. abandoned early) */
  completed: boolean;
  /** 'timer' = timed focus session, 'steps' = AI step-flow completion */
  source: 'timer' | 'steps';
  projectId?: string;
  taskId?: string;
  stepsCompleted?: number;
}

// Appending is read, add, write. Two appends that overlapped would each read the same list, and
// the second write would erase the first record without a trace. They are chained instead: each
// starts once the previous one has written. A failed append is not allowed to break the chain.
// Reads wait their turn too, because the first read of an account may move its file into place.
let lastAppend: Promise<void> = Promise.resolve();

export function recordFocusSession(
  record: Omit<FocusSessionRecord, 'id' | 'endedAt'> & { endedAt?: number }
): Promise<void> {
  const endedAt = record.endedAt ?? Date.now();
  const key = accountKey(FILE);
  if (!key) return Promise.resolve();
  const append = lastAppend.then(async () => {
    const sessions = (await readAccountJson<FocusSessionRecord[]>(FILE, key)) ?? [];
    sessions.push({
      ...record,
      id: `${endedAt}-${Math.random().toString(36).slice(2, 9)}`,
      endedAt,
    });
    // Cap file size; oldest records rotate out
    if (!(await writeJson(key, sessions.slice(-MAX_RECORDS)))) {
      throw new Error('The focus session could not be written');
    }
  });
  lastAppend = append.catch(() => {});
  return append;
}

/**
 * Rewrites the whole history through the same queue as appends, so a rewrite and an append that
 * overlap cannot erase each other either. Records are kept in the order they ended.
 */
export function rewriteFocusSessions(
  change: (sessions: FocusSessionRecord[]) => FocusSessionRecord[]
): Promise<void> {
  const key = accountKey(FILE);
  if (!key) return Promise.resolve();
  const rewrite = lastAppend.then(async () => {
    const sessions = (await readAccountJson<FocusSessionRecord[]>(FILE, key)) ?? [];
    const next = change(sessions).sort((a, b) => a.endedAt - b.endedAt);
    await writeJson(key, next.slice(-MAX_RECORDS));
  });
  lastAppend = rewrite.catch(() => {});
  return rewrite;
}

export async function getFocusSessions(): Promise<FocusSessionRecord[]> {
  const key = accountKey(FILE);
  if (!key) return [];
  const read = lastAppend.then(() => readAccountJson<FocusSessionRecord[]>(FILE, key));
  lastAppend = read.then(
    () => {},
    () => {}
  );
  const sessions = (await read) ?? [];
  return sessions.filter(
    (s) => s && typeof s.endedAt === 'number' && typeof s.durationSec === 'number'
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AGGREGATIONS FOR THE INSIGHTS SCREEN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const DAY_MS = 24 * 60 * 60 * 1000;
// A corrupt record must not turn one loop into millions; no session runs longer than a day.
const MAX_SESSION_MS = DAY_MS;

/**
 * Focus minutes per local hour of day over the last `windowDays` days. A session counts in every
 * hour it covered, in proportion, rather than all at once in the hour it ended.
 */
export function aggregateHourly(
  sessions: FocusSessionRecord[],
  windowDays = 14,
  now: number = Date.now()
): { hour: number; focusMinutes: number }[] {
  const cutoff = now - windowDays * DAY_MS;
  const byHour = new Array<number>(24).fill(0);
  for (const s of sessions) {
    if (s.endedAt < cutoff) continue;
    const length = Math.min(Math.max(0, s.durationSec * 1000), MAX_SESSION_MS);
    for (const [hour, ms] of splitByHour(s.endedAt - length, s.endedAt)) {
      byHour[hour] += ms / 60_000;
    }
  }
  return byHour.map((minutes, hour) => ({
    hour,
    focusMinutes: Math.round(minutes),
  }));
}

/**
 * Focus minutes per local calendar day for the last `days` days, today first (heatmap). A session
 * belongs to the day it ended on, where the person was.
 */
export function aggregateDaily(
  sessions: FocusSessionRecord[],
  days = 84,
  now: number = Date.now()
): { date: string; focusMinutes: number }[] {
  const byDate = new Map<string, number>();
  for (const s of sessions) {
    const date = localDateKey(s.endedAt);
    byDate.set(date, (byDate.get(date) ?? 0) + s.durationSec / 60);
  }
  const result: { date: string; focusMinutes: number }[] = [];
  for (let i = 0; i < days; i++) {
    const date = localDateKey(daysBefore(now, i));
    result.push({ date, focusMinutes: Math.round(byDate.get(date) ?? 0) });
  }
  return result;
}

export interface WeekProgress {
  /** The last seven local days, oldest first. */
  days: { date: string; isActive: boolean }[];
  activeDays: number;
  steps: number;
  plans: number;
}

/**
 * What got done in the last seven days, counted in steps. A finished plan has no minutes to show,
 * so the time-based charts say nothing about someone who only uses Minito for its main purpose.
 */
export function summarizeWeek(
  sessions: FocusSessionRecord[],
  now: number = Date.now()
): WeekProgress {
  const dates = Array.from({ length: 7 }, (_, i) => localDateKey(daysBefore(now, 6 - i)));
  const active = new Set<string>();
  let steps = 0;
  let plans = 0;
  for (const s of sessions) {
    const date = localDateKey(s.endedAt);
    if (!dates.includes(date)) continue;
    active.add(date);
    if (s.source === 'steps' && s.completed) {
      plans += 1;
      steps += s.stepsCompleted ?? 0;
    }
  }
  return {
    days: dates.map((date) => ({ date, isActive: active.has(date) })),
    activeDays: active.size,
    steps,
    plans,
  };
}

/** Focus minutes per project over the last `windowDays` days */
export function aggregateByProject(
  sessions: FocusSessionRecord[],
  windowDays = 30
): Map<string, number> {
  const cutoff = Date.now() - windowDays * DAY_MS;
  const byProject = new Map<string, number>();
  for (const s of sessions) {
    if (s.endedAt < cutoff || !s.projectId) continue;
    byProject.set(s.projectId, (byProject.get(s.projectId) ?? 0) + s.durationSec / 60);
  }
  return byProject;
}

/**
 * Seconds of timed focus over the last seven local days. Only what was done: how often someone
 * stopped or picked the phone up is theirs to know, and no sum of it is a measure of a person.
 */
export function focusedThisWeek(sessions: FocusSessionRecord[], now: number = Date.now()): number {
  const from = localDateKey(daysBefore(now, 6));
  return sessions
    .filter((s) => s.source === 'timer' && localDateKey(s.endedAt) >= from)
    .reduce((sum, s) => sum + Math.max(0, s.durationSec), 0);
}

// Fewer than this, and the "usual" hours are only the hours of one afternoon.
const RHYTHM_MIN_SESSIONS = 5;
const RHYTHM_MIN_DAYS = 3;

/** Whether there is enough behind the last two weeks to speak of a rhythm at all. */
export function hasRhythm(
  sessions: FocusSessionRecord[],
  windowDays = 14,
  now: number = Date.now()
): boolean {
  const recent = sessions.filter(
    (s) => s.source === 'timer' && s.durationSec > 0 && s.endedAt >= now - windowDays * DAY_MS
  );
  const days = new Set(recent.map((s) => localDateKey(s.endedAt)));
  return recent.length >= RHYTHM_MIN_SESSIONS && days.size >= RHYTHM_MIN_DAYS;
}

/**
 * How many weeks the calendar shows: back to the first active day and no further, so someone new
 * is not met by eleven empty weeks. Zero in the first week, which the week card already shows.
 * `daily` starts with today, as aggregateDaily returns it.
 */
export function weeksToShow(daily: { focusMinutes: number }[], most = 12): number {
  const oldest = daily.reduce((last, day, index) => (day.focusMinutes > 0 ? index : last), 0);
  return oldest < 7 ? 0 : Math.min(most, Math.ceil((oldest + 1) / 7));
}
