import type { PostgrestError } from '@supabase/supabase-js';
import { getSupabase } from '../data/supabase/client';
import type { Tables } from '../data/supabase/database.types';
import { breakTask, type BreakdownSource, type PlanLimit } from '../lib/api/breakTask';
import { normalizeSteps, type BreakdownStep } from '../lib/breakdownSteps';
import { getOfflineFallbackSteps } from '../lib/offlineFallback';
import { FallbackReason } from '../safety';

export type TaskBreakdown = {
  id: string;
  title: string;
  empathyBridge: string | null;
  firstStepHook: string | null;
  /** Permission to stop after the last step. Null for breakdowns saved before the v1 contract. */
  stoppingPoint: string | null;
  steps: BreakdownStep[];
  completedStepCount: number;
  completedAt: string | null;
  createdAt: string;
};

export type BreakdownContent = Pick<
  TaskBreakdown,
  'title' | 'empathyBridge' | 'firstStepHook' | 'stoppingPoint' | 'steps'
>;

/**
 * Why someone got ready-made steps: the model could not be reached or did not deliver, or they
 * have not allowed their text to be sent to it.
 */
export type ReadyMadeReason = 'unavailable' | 'noConsent';

export type BreakdownOutcome =
  | {
      status: 'ready';
      content: BreakdownContent;
      saved: TaskBreakdown | null;
      /** Set when these are general steps rather than a plan for this task. */
      readyMadeReason: ReadyMadeReason | null;
      /** Tracing id of the analytics row behind this breakdown, for the feedback loop. */
      requestId: string | null;
    }
  /**
   * Refused by moderation. `crisis` means the content suggests self-harm, and only then is the
   * person shown crisis support; any other refusal gets a plain explanation instead.
   */
  | { status: 'flagged'; crisis: boolean }
  /** `limit` comes with RATE_DOWN, when the person's own allowance has run out. */
  | { status: 'failed'; reason: FallbackReason; limit?: PlanLimit };

export type TaskRepositoryErrorCode = 'unavailable' | 'unknown';

export class TaskRepositoryError extends Error {
  constructor(
    readonly code: TaskRepositoryErrorCode,
    readonly original?: unknown
  ) {
    super(`Task repository failed: ${code}`);
    this.name = 'TaskRepositoryError';
  }
}

type TaskBreakdownRow = Pick<
  Tables<'task_breakdowns'>,
  | 'id'
  | 'title'
  | 'empathy_bridge'
  | 'first_step_hook'
  | 'stopping_point'
  | 'steps'
  | 'completed_step_count'
  | 'completed_at'
  | 'created_at'
>;

const TABLE = 'task_breakdowns';
const COLUMNS =
  'id, title, empathy_bridge, first_step_hook, stopping_point, steps, completed_step_count, completed_at, created_at';

// The table does not exist yet, i.e. the migration has not been applied.
const MISSING_TABLE_CODES = new Set(['PGRST205', '42P01']);

function toRepositoryError(error: PostgrestError): TaskRepositoryError {
  return new TaskRepositoryError(
    MISSING_TABLE_CODES.has(error.code) ? 'unavailable' : 'unknown',
    error
  );
}

// A missing backend configuration degrades to the same "no history" state as a missing table.
function table() {
  try {
    return getSupabase().from(TABLE);
  } catch (error) {
    throw new TaskRepositoryError('unavailable', error);
  }
}

// Rows use the edge function's snake_case step shape, so one reader handles rows and responses.
function toStepRows(steps: BreakdownStep[]) {
  return steps.map((step) => ({
    id: step.id,
    title: step.title,
    instruction: step.instruction,
    estimated_minutes: step.estimatedMinutes,
    difficulty: step.difficulty,
  }));
}

function toTaskBreakdown(row: TaskBreakdownRow): TaskBreakdown {
  return {
    id: row.id,
    title: row.title,
    empathyBridge: row.empathy_bridge,
    firstStepHook: row.first_step_hook,
    stoppingPoint: row.stopping_point,
    // Rows saved before structured output hold plain strings; they are upgraded on read.
    steps: normalizeSteps(row.steps),
    completedStepCount: row.completed_step_count,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

/** Newest first. `id` breaks ties, so a page boundary never splits the order differently twice. */
async function listPage({
  offset,
  limit,
}: {
  offset: number;
  limit: number;
}): Promise<TaskBreakdown[]> {
  const { data, error } = await table()
    .select(COLUMNS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) {
    throw toRepositoryError(error);
  }
  return (data ?? []).map(toTaskBreakdown);
}

async function listRecent(limit: number): Promise<TaskBreakdown[]> {
  return listPage({ offset: 0, limit });
}

async function save(content: BreakdownContent): Promise<TaskBreakdown> {
  const { data, error } = await table()
    .insert({
      title: content.title,
      empathy_bridge: content.empathyBridge,
      first_step_hook: content.firstStepHook,
      stopping_point: content.stoppingPoint,
      steps: toStepRows(content.steps),
    })
    .select(COLUMNS)
    .single();
  if (error) {
    throw toRepositoryError(error);
  }
  return toTaskBreakdown(data);
}

function readyMadeReasonFor(source: BreakdownSource): ReadyMadeReason | null {
  if (source === 'withheld') return 'noConsent';
  return source === 'offline' || source === 'fallback' ? 'unavailable' : null;
}

async function breakDown(input: string): Promise<BreakdownOutcome> {
  const title = input.trim();
  const result = await breakTask(title);

  if (!result.success) {
    // A server too old to say counts as a crisis: offering support to someone who did not need
    // it is a far smaller mistake than withholding it from someone who did.
    return result.fallbackReason === FallbackReason.CONTENT_FLAGGED
      ? { status: 'flagged', crisis: result.crisis !== false }
      : {
          status: 'failed',
          reason: result.fallbackReason,
          ...(result.limit ? { limit: result.limit } : {}),
        };
  }

  const content: BreakdownContent = {
    title,
    empathyBridge: result.empathyBridge ?? null,
    firstStepHook: result.firstStepHook ?? null,
    stoppingPoint: result.stoppingPoint ?? null,
    steps: result.steps,
  };
  const readyMadeReason = readyMadeReasonFor(result.source);
  const requestId = result.requestId ?? null;

  // Offline steps and the server's deterministic fallback are generic, so they are not worth
  // keeping in history.
  if (readyMadeReason) {
    return { status: 'ready', content, saved: null, readyMadeReason, requestId };
  }

  // History is a convenience: a failed save must never stop the user from starting.
  try {
    return { status: 'ready', content, saved: await save(content), readyMadeReason, requestId };
  } catch (error) {
    console.warn('Failed to save task breakdown:', error);
    return { status: 'ready', content, saved: null, readyMadeReason, requestId };
  }
}

/** General-purpose steps made on the phone, for when a plan of one's own is not available. */
function readyMade(input: string): BreakdownContent {
  const title = input.trim();
  return {
    title,
    empathyBridge: null,
    firstStepHook: null,
    stoppingPoint: null,
    steps: getOfflineFallbackSteps(title),
  };
}

/**
 * Records progress, forward only.
 *
 * Two writes in flight can arrive in either order, and a second device resuming an earlier step
 * can write a smaller count after a larger one. An unconditional update let the later arrival win
 * whatever it said, so progress could go backwards — even below a finished task's step count.
 * The filter makes the larger count win, in whatever order the writes land.
 */
async function recordProgress(id: string, completedStepCount: number): Promise<void> {
  const { error } = await table()
    .update({ completed_step_count: completedStepCount })
    .eq('id', id)
    .lt('completed_step_count', completedStepCount);
  if (error) {
    throw toRepositoryError(error);
  }
}

/** Saves the plan as it now stands, after a step was replaced by smaller ones. */
async function updateSteps(id: string, steps: BreakdownStep[]): Promise<void> {
  const { error } = await table()
    .update({ steps: toStepRows(steps) })
    .eq('id', id);
  if (error) {
    throw toRepositoryError(error);
  }
}

/** Marks the task finished. The first completion is the one recorded; repeating it changes nothing. */
async function markCompleted(id: string, totalSteps: number): Promise<void> {
  const { error } = await table()
    .update({ completed_step_count: totalSteps, completed_at: new Date().toISOString() })
    .eq('id', id)
    .is('completed_at', null);
  if (error) {
    throw toRepositoryError(error);
  }
}

async function remove(id: string): Promise<void> {
  const { error } = await table().delete().eq('id', id);
  if (error) {
    throw toRepositoryError(error);
  }
}

export const taskRepository = {
  listRecent,
  listPage,
  breakDown,
  readyMade,
  recordProgress,
  updateSteps,
  markCompleted,
  remove,
};
